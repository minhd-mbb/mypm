import { useNavigate } from 'react-router';
import { floatMessage } from '../../../shared/lib/floatMessage';
import { leave } from '../../../shared/lib/leaveGuard';
import { clampScope } from '../domain/lock';
import { pathTo } from '../domain/tree';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';
import { useLock } from '../store/useLock';
import { buildSearch } from '../url';

/** Trạng thái điều hướng báo cho Danh sách biết dòng cần đưa tới. */
export interface LocateState {
  locate?: string;
}

/** Mở Danh sách tại vị trí của một mục: mở các nhánh cha, bỏ những gì có thể làm dòng bị ẩn. */
export function useShowInList() {
  const navigate = useNavigate();
  const items = useData((s) => s.items);
  const lockId = useLock();

  return (id: string) => {
    if (lockId && clampScope(items, lockId, id) !== id) {
      floatMessage.show({ content: 'Mục nằm ngoài vùng đang khóa nên không mở được ở Danh sách.', highlight: 'warning', timeout: 5 });
      return;
    }
    leave(() => open(id));
  };

  function open(id: string) {
    const ui = useProjectsUi.getState();
    // Folder mode chỉ hiện cấp ngay dưới phạm vi: đứng ở thư mục cha. Chính node khóa thì không có cha trong vùng.
    if (ui.folder && id === lockId) ui.setFolder(false);
    const folder = useProjectsUi.getState().folder;
    const scopeId = folder ? items[id].parentId : lockId;
    ui.clearFilter();
    ui.setFocus(scopeId ?? '', null);
    ui.setExpanded(Object.fromEntries(pathTo(items, id).slice(0, -1).map((p) => [`list:${p.id}`, true])));
    navigate(
      { pathname: '/projects/list', search: buildSearch({ scopeId, itemId: null }) },
      { state: { locate: id } satisfies LocateState },
    );
  }
}
