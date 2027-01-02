import { useLocation, useNavigate } from 'react-router';
import { leave } from '../../shared/lib/leaveGuard';
import { useData } from './store/data';
import { buildSearch, isViewKey, parseQuery, type TodayTab, type ViewKey } from './url';

export type { ViewKey };

interface DetailState {
  /** Bảng chi tiết được mở từ trong ứng dụng, nên đóng bằng cách quay lại một bước. */
  detailPushed?: boolean;
}

/**
 * Trạng thái điều hướng của module Dự án; URL là nguồn duy nhất. Đổi phạm vi, đổi mục đang xem đi qua `leave` để nơi
 * còn chữ chưa lưu hỏi trước.
 */
export function useProjectRoute() {
  const location = useLocation();
  const navigate = useNavigate();
  const items = useData((s) => s.items);
  const segment = location.pathname.split('/')[2];
  const view: ViewKey = isViewKey(segment) ? segment : 'list';
  const { scopeId, itemId, newParentId, tab } = parseQuery(location.search, items);
  const state = location.state as DetailState | null;

  return {
    view,
    scopeId,
    itemId,
    newParentId,
    tab,
    viewPath: (next: ViewKey) => `/projects/${next}${buildSearch({ scopeId, itemId: null })}`,
    setScope: (id: string | null) => leave(() => void navigate({ search: buildSearch({ scopeId: id, itemId: null, tab }) })),
    /** Chuyển phạm vi thay cho địa chỉ hiện tại, để Back không mở lại bảng vừa đóng. */
    showScope: (id: string) => navigate({ search: buildSearch({ scopeId: id, itemId: null, tab }) }, { replace: true }),
    /** Đổi bộ lọc của view Hôm nay. */
    setTab: (next?: TodayTab) => leave(() => void navigate({ search: buildSearch({ scopeId, itemId: null, tab: next }) })),
    openCreate: (parentId: string | null) => {
      // Đóng bảng thêm là việc của chính bảng đó (nó tự hỏi), nên không đi qua `leave`.
      if (parentId === null) {
        if (state?.detailPushed) void navigate(-1);
        else void navigate({ search: buildSearch({ scopeId, itemId: null, tab }) }, { replace: true });
        return;
      }
      // Đang mở đúng bảng này rồi thì không làm gì.
      if (parentId === newParentId) return;
      leave(
        () =>
          void navigate(
            { search: buildSearch({ scopeId, itemId: null, newParentId: parentId, tab }) },
            { state: { detailPushed: true } },
          ),
      );
    },
    openDetail: (id: string | null) => {
      const go = () => {
        if (id === null && state?.detailPushed) {
          void navigate(-1);
          return;
        }
        // Mở lần đầu thì thêm vào lịch sử (nút Back đóng được); đổi mục hoặc đóng thì thay thế.
        const opening = id !== null && itemId === null;
        void navigate(
          { search: buildSearch({ scopeId, itemId: id, tab }) },
          { replace: !opening, state: opening ? { detailPushed: true } : id === null ? null : state },
        );
      };
      // Bấm lại đúng mục đang xem thì không mất gì.
      if (id !== null && id === itemId) go();
      else leave(go);
    },
  };
}
