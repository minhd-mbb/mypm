import { useLocation, useNavigate } from 'react-router';
import { useData } from './store/data';
import { buildSearch, isViewKey, parseQuery, type ViewKey } from './url';

export type { ViewKey };

interface DetailState {
  /** Bảng chi tiết được mở từ trong ứng dụng, nên đóng bằng cách quay lại một bước. */
  detailPushed?: boolean;
}

/** Trạng thái điều hướng của module Dự án; URL là nguồn duy nhất. */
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
    setScope: (id: string | null) => navigate({ search: buildSearch({ scopeId: id, itemId: null, tab }) }),
    /** Chuyển phạm vi thay cho địa chỉ hiện tại, để Back không mở lại bảng vừa đóng. */
    showScope: (id: string) => navigate({ search: buildSearch({ scopeId: id, itemId: null, tab }) }, { replace: true }),
    openCreate: (parentId: string | null) => {
      if (parentId === null && state?.detailPushed) {
        navigate(-1);
        return;
      }
      navigate(
        { search: buildSearch({ scopeId, itemId: null, newParentId: parentId ?? undefined, tab }) },
        { replace: parentId === null, state: parentId === null ? null : { detailPushed: true } },
      );
    },
    openDetail: (id: string | null) => {
      if (id === null && state?.detailPushed) {
        navigate(-1);
        return;
      }
      // Mở lần đầu thì thêm vào lịch sử (nút Back đóng được); đổi mục hoặc đóng thì thay thế.
      const opening = id !== null && itemId === null;
      navigate(
        { search: buildSearch({ scopeId, itemId: id, tab }) },
        { replace: !opening, state: opening ? { detailPushed: true } : id === null ? null : state },
      );
    },
  };
}
