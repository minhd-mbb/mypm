import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useSession } from '../../../shared/auth/session';
import { Dialog } from '../../../shared/ui/Dialog';
import { SHEET_AUTOSAVE_MS } from '../sync/policy';
import { useDraftItems, useSheetDraft } from '../store/sheetDraft';

const SHEET_PATH = '/projects/excel';

/**
 * Canh bản nháp của view Excel, đặt một chỗ ở khung ứng dụng: tự lưu khi hết giờ, và hỏi khi người dùng đã sang
 * view hay module khác (mọi đường đi, kể cả nút Back) mà còn thay đổi.
 */
export function SheetDraftGuard() {
  const location = useLocation();
  const navigate = useNavigate();
  const signedIn = useSession((s) => s.status === 'in');
  const since = useSheetDraft((s) => s.since);
  const { save, clear } = useSheetDraft.getState();
  const { unsaved } = useDraftItems();
  const onSheet = location.pathname === SHEET_PATH;
  const lastSheet = useRef(SHEET_PATH);
  if (onSheet) lastSheet.current = location.pathname + location.search;

  // Đang hỏi thì dừng giờ: không tự lưu thứ người dùng sắp chọn bỏ.
  useEffect(() => {
    if (since === null || !onSheet) return;
    const timer = setTimeout(save, Math.max(0, since + SHEET_AUTOSAVE_MS - Date.now()));
    return () => clearTimeout(timer);
  }, [since, onSheet, save]);

  // `/projects` là trang chuyển tiếp sang view mở gần nhất.
  if (onSheet || location.pathname === '/projects' || !signedIn || unsaved === 0) return null;
  return (
    <Dialog
      open
      onClose={() => navigate(lastSheet.current)}
      title="Lưu thay đổi ở bảng Excel?"
      description={`${unsaved} ô chưa lưu.`}
      actions={[
        { label: 'Ở lại', autoFocus: true },
        { label: 'Không lưu', variant: 'danger', onClick: clear, closeOnClick: false },
        { label: 'Lưu', variant: 'primary', onClick: save, closeOnClick: false },
      ]}
    />
  );
}
