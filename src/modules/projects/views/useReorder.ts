import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { floatMessage } from '../../../shared/lib/floatMessage';
import type { ReorderDragProps } from '../components/ReorderHandle';
import { dropSlot, placeAmong, sameList, stepAmong } from '../domain/order';
import { rowGroup } from '../domain/outline';
import type { Tree } from '../domain/tree';
import type { Computed } from '../domain/types';
import { useData } from '../store/data';
import { useRightsOf } from '../store/rights';

/** Thuộc tính đánh dấu dòng của một mục, để đo vị trí khi kéo. */
export const REORDER_ROW = 'data-reorder-row';
/** Thuộc tính đánh dấu khung chứa các dòng; thả con trỏ ngoài khung này thì hủy việc kéo. */
export const REORDER_AREA = 'data-reorder-area';

interface DragState {
  id: string;
  /** Mục đứng ngay sau chỗ thả; `null` là sau tất cả. */
  beforeId: string | null;
  /** Con trỏ đang nằm trong khung chứa các dòng; ngoài khung thì thả không có tác dụng. */
  inside: boolean;
}

/** Con trỏ có nằm trong khung chứa các dòng (không có khung thì coi như có). */
function insideArea(handle: HTMLElement, x: number, y: number): boolean {
  const area = handle.closest(`[${REORDER_AREA}]`);
  if (!area) return true;
  const { left, right, top, bottom } = area.getBoundingClientRect();
  return x >= left && x <= right && y >= top && y <= bottom;
}

export type DropEdge = 'top' | 'bottom';

/** Chỗ giữa chiều cao của dòng một mục trên màn hình, `null` khi dòng không có mặt. Mã mục chỉ gồm a-z, 0-9, dấu gạch nên đưa thẳng vào bộ chọn. */
function centerOf(id: string): number | null {
  const el = document.querySelector(`[${REORDER_ROW}="${id}"]`);
  if (!el) return null;
  const { top, height } = el.getBoundingClientRect();
  return top + height / 2;
}

/**
 * Đổi thứ tự các mục cùng cha ở Danh sách và Gantt: bằng phím và bằng kéo tay nắm. `rows` là các dòng đang hiện
 * theo thứ tự; thứ tự mới là Rank, lưu vào database.
 */
export function useReorder(tree: Tree, rows: readonly { node: Computed; depth: number }[]) {
  const reorder = useData((s) => s.reorder);
  const rights = useRightsOf();
  const [drag, setDrag] = useState<DragState | null>(null);
  /** Mục đang được kéo bằng con trỏ; `null` sau Esc hoặc khi thả. */
  const active = useRef<string | null>(null);

  const fullOf = (id: string) => {
    const parentId = tree.byId[id].parentId;
    return parentId ? (tree.byId[parentId]?.childIds ?? []) : tree.rootIds;
  };
  /** Các mục cùng cha đang hiện (kể cả chính nó), theo thứ tự. */
  const siblingsOf = (id: string) =>
    rows.filter((row) => row.node.parentId === tree.byId[id].parentId).map((row) => row.node.id);

  const save = (id: string, next: readonly string[]) => {
    if (sameList(next, fullOf(id))) return false;
    reorder(next);
    return true;
  };

  const move = (id: string, delta: -1 | 1) => {
    if (!save(id, stepAmong(fullOf(id), siblingsOf(id), id, delta))) return;
    floatMessage.show({ content: `Đã dời “${tree.byId[id].name}” ${delta < 0 ? 'lên trên' : 'xuống dưới'}`, highlight: 'success', timeout: 5 });
  };

  const dropAt = (id: string, beforeId: string | null) =>
    void save(id, placeAmong(fullOf(id), siblingsOf(id), id, beforeId));

  const slotAt = (id: string, pointerY: number) => {
    const centers = siblingsOf(id)
      .filter((sibling) => sibling !== id)
      .flatMap((sibling) => {
        const y = centerOf(sibling);
        return y === null ? [] : [{ id: sibling, y }];
      });
    return dropSlot(centers, pointerY);
  };

  const stop = () => {
    active.current = null;
    setDrag(null);
  };

  useEffect(() => {
    if (!drag) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && stop();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drag]);

  const dragProps = (id: string): ReorderDragProps => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      // Cảm ứng để trình duyệt cuộn bình thường.
      if (e.pointerType === 'touch' || e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      active.current = id;
      setDrag({ id, beforeId: slotAt(id, e.clientY), inside: true });
    },
    onPointerMove: (e) => {
      if (active.current !== id) return;
      const beforeId = slotAt(id, e.clientY);
      const inside = insideArea(e.currentTarget, e.clientX, e.clientY);
      setDrag((current) =>
        current && (current.beforeId !== beforeId || current.inside !== inside) ? { id, beforeId, inside } : current,
      );
    },
    onPointerUp: (e) => {
      if (active.current !== id) return;
      const beforeId = slotAt(id, e.clientY);
      const inside = insideArea(e.currentTarget, e.clientX, e.clientY);
      stop();
      // Thả ngoài khung (thanh công cụ, ngoài cửa sổ) là bỏ việc kéo, không đưa mục lên đầu danh sách.
      if (inside) dropAt(id, beforeId);
    },
    onPointerCancel: () => {
      if (active.current === id) stop();
    },
  });

  /** Chỉ số dòng và cạnh để vẽ vạch thả; `null` khi không kéo. */
  const dropLine = (): { index: number; edge: DropEdge } | null => {
    if (!drag?.inside) return null;
    if (drag.beforeId !== null) {
      const index = rows.findIndex((row) => row.node.id === drag.beforeId);
      return index < 0 ? null : { index, edge: 'top' };
    }
    const last = siblingsOf(drag.id).filter((id) => id !== drag.id).at(-1);
    const group = last === undefined ? null : rowGroup(rows.map((row) => ({ id: row.node.id, depth: row.depth })), last);
    return group ? { index: group.to, edge: 'bottom' } : null;
  };

  /** Các dòng của mục đang kéo cùng cấp dưới. */
  const draggedRows = (): { from: number; to: number } | null =>
    drag ? rowGroup(rows.map((row) => ({ id: row.node.id, depth: row.depth })), drag.id) : null;

  /** Có tay nắm: được sửa mục và đang thấy mục khác cùng cha. */
  const canMove = (id: string) => rights(id).edit && siblingsOf(id).length > 1;

  return { drag, canMove, move, dragProps, dropLine: dropLine(), draggedRows: draggedRows() };
}
