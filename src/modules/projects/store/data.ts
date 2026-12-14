import { floatMessage } from '../../../shared/lib/floatMessage';
import { applyRules, createProblem, linkProblem, schedule } from '../domain/dependency';
import { create } from 'zustand';
import { logoutGuard, registerLogoutGuard } from '../../../shared/auth/logout';
import { Unauthorized, useSession } from '../../../shared/auth/session';
import { dayCount, formatShort } from '../../../shared/lib/dates';
import type { Change, NewBatch, NewItem, SaveResult } from '../domain/changes';
import { setLeafProgress, storeProgress, withStatus } from '../domain/progress';
import { rankItems } from '../domain/order';
import { addItem, childTypeOf, isLastSpace, removeSubtree } from '../domain/remove';
import { quickChild } from '../domain/quick';
import { newId } from './newId';
import { applyEdits, type Edit } from '../domain/edits';
import { restoreStatuses, setSubtreeStatus, setUrgent, type StatusSnapshot } from '../domain/status';
import {
  buildTree,
  changeDuration,
  changeStart,
  moveItem,
  ranksOf,
  restoreDates,
  setRange,
  shiftSubtree,
} from '../domain/tree';
import type { Item, Items, ParentStatus } from '../domain/types';
import { createItem, createItems, fetchItems, Rejected, sendChanges, Unreachable } from '../sync/api';
import { applyToItems } from '../sync/apply';
import { diffItems } from '../sync/diff';
import { createQueue, type PushOptions } from '../sync/queue';
import { discardUnsaved, guardPage, hasUnsaved } from './lifecycle';

/** Thao tác đổi trạng thái cả nhánh gần nhất còn hoàn tác được. */
export interface StatusUndo {
  kind: 'status';
  id: number;
  status: ParentStatus;
  changed: number;
  previous: StatusSnapshot;
}

/** Lần co giãn ngày cấp dưới gần nhất còn hoàn tác được. */
export interface DatesUndo {
  kind: 'dates';
  id: number;
  /** Câu báo riêng khi không phải co giãn cấp dưới. */
  message?: string;
  /** Số mục cấp dưới bị đổi ngày. */
  changed: number;
  previous: Record<string, Pick<Item, 'start' | 'end'>>;
}

/** Mục vừa xóa trên màn hình, chưa xóa trong database. */
export interface DeleteUndo {
  kind: 'delete';
  id: number;
  name: string;
  /** Số mục bị xóa. */
  changed: number;
  /** Dữ liệu trước khi xóa, để trả lại đúng thứ tự. */
  before: Items;
  /** Thay đổi sẽ gửi khi hết cơ hội hoàn tác. */
  changes: Change[];
}

export type Undo = StatusUndo | DatesUndo | DeleteUndo;

export type CreateResult = { ok: true } | { ok: false; error: string };

const CREATE_FAILED = 'Chưa lưu được. Kiểm tra kết nối rồi thử lại.';

type TextPatch = Partial<Pick<Item, 'name' | 'description' | 'assignee'>>;

/**
 * Lớp dữ liệu duy nhất mà giao diện được dùng để đọc và ghi. Màn hình đổi ngay; thay đổi được đưa
 * vào hàng đợi để lưu vào database qua API.
 */
interface DataState {
  items: Items;
  loadState: 'loading' | 'ready' | 'error';
  /** Mọi thao tác ghi khác đều xóa, để hoàn tác không đè thay đổi mới hơn. */
  undo: Undo | null;
  /** Tải dữ liệu từ API; đã có dữ liệu thì làm mới, lỗi vẫn giữ dữ liệu đang có. */
  load: () => Promise<void>;
  update: (id: string, patch: Partial<Pick<Item, 'name' | 'description' | 'status'>>) => void;
  /** Lưu tên, mô tả, Assignee ngay. Kết quả `true` khi database đã nhận. */
  updateText: (id: string, patch: TextPatch, options?: PushOptions) => Promise<boolean>;
  /** Thêm nhanh cấp dưới: hiện ngay, lưu sau. Trả mã mục mới; `null` khi không tạo được (đã báo lý do). */
  createQuick: (parentId: string) => string | null;
  /** Gửi ngay mọi thay đổi đang chờ. */
  flushNow: () => void;
  /** Đặt % hoàn thành của mục không có con; trạng thái đổi theo. */
  setProgress: (id: string, progress: number) => void;
  /** Đặt khoảng ngày; mục cha thì co giãn cấp dưới. */
  setDates: (id: string, start: string | undefined, end: string | undefined) => void;
  /** Đổi ngày bắt đầu, giữ ngày kết thúc. */
  setStart: (id: string, start: string) => void;
  /** Đổi số ngày, giữ ngày bắt đầu. */
  setDuration: (id: string, days: number) => void;
  shift: (id: string, days: number) => void;
  /** Đổi ngày kết thúc khi kéo trên Calendar: luôn có Hoàn tác. */
  moveEnd: (id: string, end: string) => void;
  move: (id: string, newParentId: string, options?: PushOptions) => void;
  /** Đổi Rank: đặt các mục cùng cha theo thứ tự `ids`. */
  reorder: (ids: readonly string[], options?: PushOptions) => void;
  /** Ghi bản nháp của view Excel và gửi ngay. Kết quả `true` khi database đã nhận. */
  applyEdits: (edits: readonly Edit[]) => Promise<boolean>;
  setSubtreeStatus: (id: string, status: ParentStatus) => void;
  setUrgent: (id: string, urgent: boolean) => void;
  /** Nối `fromId` (trước) → `toId` (sau); trả lý do khi không nối được. */
  link: (fromId: string, toId: string) => string | null;
  /** Bỏ kết nối của mục sau với mục trước; ngày giữ nguyên. */
  unlink: (id: string) => void;
  /** Xóa trên màn hình, chờ hết cơ hội hoàn tác mới xóa trong database. */
  removeLater: (id: string) => void;
  /** Xóa hẳn ngay, không hoàn tác (đã xác nhận). */
  remove: (id: string) => void;
  /** Tạo mục; chỉ hiện sau khi database nhận. */
  create: (input: NewItem) => Promise<CreateResult>;
  /** Tạo nhiều mục một lần: tất cả hoặc không gì. */
  createMany: (batch: NewBatch) => Promise<CreateResult>;
  undoLast: () => void;
  /** Bỏ cơ hội hoàn tác; mục đang chờ xóa thì xóa thật. */
  dismissUndo: () => void;
}

let undoSequence = 0;
/** Dữ liệu database đã xác nhận gần nhất, dùng khi lưu lỗi mà không tải lại được. */
let confirmed: Items = {};

/** Ghi số API vừa cấp cho các mục đã chuyển cha, và `uid`, số của mục vừa tạo. */
function withNumbers(items: Items, { moved, created = [] }: SaveResult): Items {
  const next = { ...items };
  const given: { id: string; no: number | null; uid?: number }[] = [...moved, ...created];
  for (const { id, no, uid } of given) {
    let item = next[id];
    if (!item) continue;
    if (uid !== undefined) item = next[id] = { ...item, uid };
    if (no === null) continue;
    next[id] = { ...item, no };
    const parent = item.parentId ? next[item.parentId] : undefined;
    if (parent) next[parent.id] = { ...parent, lastChildNo: Math.max(parent.lastChildNo ?? 0, no) };
  }
  return next;
}

export const queue = createQueue({
  send: sendChanges,
  // Hết phiên: giữ thay đổi, đăng nhập lại thì gửi tiếp. Mất mạng khi có node mới: giữ để không mất node đã gõ.
  shouldPause: (error, changes) =>
    error instanceof Unauthorized
      ? 'auth'
      : error instanceof Unreachable && changes.some((change) => change.op === 'create') && 'offline',
  onSaved: (result: SaveResult, changes: Change[]) => {
    confirmed = withNumbers(applyToItems(confirmed, changes), result);
    useData.setState((s) => ({ items: withNumbers(s.items, result) }));
  },
  onFailed: (error) => {
    console.warn('Không lưu được thay đổi.', error);
    // API từ chối kèm lý do (ví dụ luật của mục người dùng không thấy): nói lý do đó.
    if (error instanceof Rejected) floatMessage.show({ content: error.message, highlight: 'error', timeout: 5 });
    useData.setState({ items: confirmed, undo: null });
    void useData.getState().load();
  },
});

export const useData = create<DataState>()((set, get) => {
  /** Đưa lượt xóa đang chờ vào hàng đợi: hết cơ hội hoàn tác. */
  const commitPending = () => {
    const { undo } = get();
    if (undo?.kind !== 'delete') return;
    set({ undo: null });
    void queue.push(undo.changes);
    // Đã chờ đủ thời gian hoàn tác nên gửi ngay.
    void queue.flush();
  };

  /** Kiểm Dependency rồi dời các mục sau theo mục trước; `null` khi thao tác bị chặn (đã báo lý do). */
  const resolve = (before: Items, wanted: Items): Items | null => {
    if (wanted === before) return before;
    const outcome = applyRules(before, wanted);
    if ('items' in outcome) return outcome.items;
    floatMessage.show({ content: outcome.problem, highlight: 'error', timeout: 5 });
    return null;
  };

  /** Đổi dữ liệu trên màn hình rồi đưa phần khác biệt vào hàng đợi. */
  const commit = (
    change: (items: Items) => Items,
    undo: Undo | null = null,
    options?: PushOptions,
  ): Promise<boolean> => {
    commitPending();
    const before = get().items;
    // Lần ghi đầu sau khi tải: dữ liệu trước thao tác là bản đã xác nhận.
    if (queue.status().state === 'saved') confirmed = before;
    const after = resolve(before, change(before));
    if (!after) return Promise.resolve(false);
    set({ items: after, undo });
    return queue.push(diffItems(before, after), options);
  };

  /** Đổi ngày. Chỉ co giãn cấp dưới mới đặt Hoàn tác; dời cả nhánh thì đảo lại được bằng cách dời về. */
  const changeDates = (id: string, change: (items: Items) => Items, undoLeaf?: string) => {
    const before = get().items;
    const wanted = change(before);
    if (wanted === before) return;
    const after = resolve(before, wanted);
    if (!after) return;
    /** Có mục sau được dời theo: cần Hoàn tác để trả lại cả chuỗi. */
    const cascaded = after !== wanted;
    const changed = Object.keys(after).filter((key) => after[key] !== before[key]);
    const isParent = Object.values(before).some((c) => c.parentId === id);
    const span = (items: Items) => {
      const { start, end } = buildTree(items).byId[id];
      return dayCount(start, end);
    };
    const resized = isParent && span(before) !== span(after);
    const previous = Object.fromEntries(
      changed.map((key) => [key, { start: before[key].start, end: before[key].end }]),
    );
    let message = isParent ? undefined : undoLeaf;
    if (cascaded && !resized) {
      message ??= `Đã dời ${changed.filter((key) => after[key] !== wanted[key]).length} mục theo kết nối.`;
    }
    void commit(
      () => after,
      resized || message ? { kind: 'dates', id: ++undoSequence, changed: changed.length, previous, message } : null,
    );
  };

  /** Tạo ở database trước, thêm vào màn hình sau. `ids`: mã của các mục xin tạo. */
  const add = async (ids: string[], request: () => Promise<Item[]>): Promise<CreateResult> => {
    commitPending();
    // Mục mới phụ thuộc dữ liệu trước đó nên gửi hết phần đang chờ rồi mới tạo.
    if (!(await queue.flush())) return { ok: false, error: CREATE_FAILED };
    try {
      const made = await request();
      confirmed = made.reduce(addItem, confirmed);
      set((s) => ({ items: made.reduce(addItem, s.items), undo: null }));
      // Mục mới có thể đẩy ngày kết thúc của mục trước, hoặc làm lệch ngày của mục sau: dời lại theo kết nối.
      const added = get().items;
      const scheduled = schedule(added);
      if (scheduled !== added) {
        set({ items: scheduled });
        void queue.push(diffItems(added, scheduled));
      }
      return { ok: true };
    } catch (error) {
      console.warn('Không tạo được mục.', error);
      // Database có thể đã nhận dù phản hồi bị mất: tải lại, thấy đủ mục thì coi như xong.
      await get().load();
      if (ids.every((id) => Object.hasOwn(get().items, id))) {
        set({ undo: null });
        return { ok: true };
      }
      return { ok: false, error: error instanceof Rejected ? error.message : CREATE_FAILED };
    }
  };

  return {
    items: {},
    loadState: 'loading',
    undo: null,
    load: async () => {
      if (get().loadState === 'error') set({ loadState: 'loading' });
      try {
        const fetched = await fetchItems();
        confirmed = fetched;
        // Thay đổi chưa tới database (đang chờ gửi, đang chờ hết hạn hoàn tác) được áp lại lên bản vừa tải.
        const { undo } = get();
        const unsent = [...queue.changes(), ...(undo?.kind === 'delete' ? undo.changes : [])];
        set({ items: applyToItems(fetched, unsent), loadState: 'ready' });
      } catch (error) {
        console.warn('Không tải được dữ liệu.', error);
        if (get().loadState !== 'ready') set({ loadState: 'error' });
      }
    },
    update: (id, patch) => {
      void commit((items) => {
        const { status, ...rest } = patch;
        // Trạng thái mục cha tính từ cấp con, không đặt trực tiếp.
        const isParent = Object.values(items).some((c) => c.parentId === id);
        const item = { ...items[id], ...rest };
        return { ...items, [id]: status && !isParent ? withStatus(item, status) : item };
      });
    },
    updateText: (id, patch, options) => commit((items) => ({ ...items, [id]: { ...items[id], ...patch } }), null, options),
    createQuick: (parentId) => {
      commitPending();
      const before = get().items;
      const input = before[parentId] && quickChild(before[parentId], newId());
      if (!input) return null;
      const problem = createProblem(before, parentId, input);
      if (problem) {
        floatMessage.show({ content: problem, highlight: 'error', timeout: 5 });
        return null;
      }
      if (queue.status().state === 'saved') confirmed = before;
      const { id, name } = input;
      // Đứng sau mọi anh em; API giữ đúng giá trị này.
      const rank = Math.max(0, ...ranksOf(before).values()) + 1;
      const type = childTypeOf(before[parentId].type)!;
      set({ items: addItem(before, { id, type, parentId, name, rank, description: '', status: 'todo' }), undo: null });
      void queue.push([{ op: 'create', id, parentId, name, rank }], { slow: true });
      return id;
    },
    flushNow: () => void queue.flush(),
    setProgress: (id, progress) => {
      // Không đổi gì thì không đụng tới cơ hội hoàn tác.
      const after = setLeafProgress(get().items, id, progress);
      if (after !== get().items) void commit(() => after);
    },
    setDates: (id, start, end) => changeDates(id, (items) => setRange(items, id, start, end)),
    setStart: (id, start) => changeDates(id, (items) => changeStart(items, id, start)),
    setDuration: (id, days) => changeDates(id, (items) => changeDuration(items, id, days)),
    shift: (id, days) => changeDates(id, (items) => shiftSubtree(items, id, days)),
    moveEnd: (id, end) => {
      const node = buildTree(get().items).byId[id];
      if (!node) return;
      changeDates(id, (items) => setRange(items, id, node.start, end), `Đã dời hạn “${node.name}” sang ${formatShort(end)}.`);
    },
    move: (id, newParentId, options) => void commit((items) => moveItem(items, id, newParentId), null, options),
    reorder: (ids, options) => void commit((items) => rankItems(items, ids), null, options),
    applyEdits: (edits) => {
      const saved = commit((items) => applyEdits(items, edits));
      void queue.flush();
      return saved;
    },
    setSubtreeStatus: (id, status) => {
      const { items, previous, changed } = setSubtreeStatus(get().items, id, status);
      if (changed === 0) return;
      void commit(() => items, { kind: 'status', id: ++undoSequence, status, changed, previous });
    },
    setUrgent: (id, urgent) => void commit((items) => setUrgent(items, id, urgent)),
    link: (fromId, toId) => {
      const problem = linkProblem(get().items, fromId, toId);
      if (problem) return problem;
      void commit((items) => ({ ...items, [toId]: { ...items[toId], predecessorId: fromId } }));
      return null;
    },
    unlink: (id) =>
      void commit((items) => {
        if (!items[id]?.predecessorId) return items;
        const { predecessorId: _gone, ...rest } = items[id];
        return { ...items, [id]: rest };
      }),
    removeLater: (id) => {
      commitPending();
      const before = get().items;
      const removed = removeSubtree(before, id);
      if (removed === before || isLastSpace(before, id)) return;
      const after = schedule(removed);
      if (queue.status().state === 'saved') confirmed = before;
      set({
        items: after,
        undo: {
          kind: 'delete',
          id: ++undoSequence,
          name: before[id].name,
          changed: Object.keys(before).length - Object.keys(after).length,
          before,
          changes: diffItems(before, after),
        },
      });
    },
    remove: (id) => {
      commitPending();
      if (!get().items[id] || isLastSpace(get().items, id)) return;
      void commit((items) => removeSubtree(items, id));
      void queue.flush();
    },
    create: async (input) => {
      const problem = input.parentId ? createProblem(get().items, input.parentId, input) : null;
      return problem ? { ok: false, error: problem } : add([input.id], async () => [await createItem(input)]);
    },
    createMany: async (batch) => {
      const tree = buildTree(get().items);
      const problem = batch.items.map((entry) => createProblem(get().items, batch.parentId, entry, tree)).find(Boolean);
      return problem
        ? { ok: false, error: problem }
        : add(batch.items.map((item) => item.id), () => createItems(batch));
    },
    undoLast: () => {
      const { undo } = get();
      if (!undo) return;
      if (undo.kind === 'delete') {
        // Chưa gửi gì: dựng lại theo thứ tự cũ, giữ giá trị mới hơn của các mục còn lại.
        const current = get().items;
        const parents = new Set(undo.changes.map((c) => undo.before[c.id]?.parentId));
        const restored = Object.fromEntries(
          Object.entries(undo.before).map(([key, old]) => {
            const now = current[key];
            if (!now) return [key, old];
            // Kết nối bị gỡ khỏi màn hình vì mục trước bị xóa: trả lại cùng mục đó.
            if (old.predecessorId && !now.predecessorId && !current[old.predecessorId]) {
              const linked = { ...now, predecessorId: old.predecessorId };
              if (!parents.has(key)) return [key, linked];
            }
            if (!parents.has(key)) return [key, now];
            const { start, end, status, progress = 0, lastChildNo } = old;
            return [key, storeProgress({ ...now, start, end, status, lastChildNo }, progress)];
          }),
        );
        set({ items: restored, undo: null });
        return;
      }
      void commit((items) =>
        undo.kind === 'status' ? restoreStatuses(items, undo.previous) : restoreDates(items, undo.previous),
      );
    },
    dismissUndo: () => {
      commitPending();
      set({ undo: null });
    },
  };
});

/** Người đăng nhập gần nhất trên trang này. */
let owner = useSession.getState().user?.id;
useSession.subscribe((session, previous) => {
  if (session.status !== 'in') return;
  const id = session.user?.id;
  const other = id !== undefined && owner !== undefined && owner !== id;
  owner = id ?? owner;
  if (previous.status === 'in') return;
  // Người khác đăng nhập: thay đổi chưa gửi là của người trước, không được gửi bằng phiên mới.
  if (other) logoutGuard.discard();
  else queue.resume();
});

registerLogoutGuard({
  flush: () => {
    // Mục đang chờ xóa được xóa thật trước khi đăng xuất.
    useData.getState().dismissUndo();
    return queue.flush();
  },
  hasUnsaved,
  // Chỉ gọi khi rời phiên: bỏ cả thay đổi chưa gửi được và mục đang chờ xóa.
  discard: () => {
    useData.setState({ undo: null });
    queue.clear();
    discardUnsaved();
  },
});

guardPage(
  queue,
  () => {
    if (useData.getState().loadState === 'ready') void useData.getState().load();
  },
  () => {
    if (useData.getState().undo?.kind === 'delete') useData.getState().dismissUndo();
  },
);
