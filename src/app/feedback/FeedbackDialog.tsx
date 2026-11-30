import { useEffect, useRef, useState } from 'react';
import { useNotice } from '../../shared/lib/notice';
import { Button } from '../../shared/ui/Button';
import { Dialog } from '../../shared/ui/Dialog';
import { fetchFeedback, MAX_FEEDBACK_CHARS, saveFeedback, type Feedback } from './api';

const LOAD_FAILED = 'Không tải được feedback đã lưu.';
const SAVE_FAILED = 'Không lưu được. Kiểm tra kết nối rồi thử lại.';

const two = (value: number) => String(value).padStart(2, '0');
/** `dd/mm/yyyy hh:mm` theo giờ của máy. */
const formatTime = (iso: string) => {
  const at = new Date(iso);
  return `${two(at.getDate())}/${two(at.getMonth() + 1)}/${at.getFullYear()} ${two(at.getHours())}:${two(at.getMinutes())}`;
};

/** Mỗi lần mở là một lần dựng mới nên luôn nạp lại bản đã lưu. */
export function FeedbackDialog({ onClose }: { onClose: () => void }) {
  /** Bản đã lưu; `null` khi chưa nạp được, lúc đó không cho lưu để khỏi ghi đè mất. */
  const [saved, setSaved] = useState<Feedback | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let current = true;
    fetchFeedback().then(
      (feedback) => {
        if (!current) return;
        setSaved(feedback);
        setText(feedback.content);
      },
      (reason: unknown) => {
        console.warn(LOAD_FAILED, reason);
        if (current) setError(LOAD_FAILED);
      },
    );
    return () => {
      current = false;
    };
  }, [attempt]);

  // Nạp xong thì đặt con trỏ ở cuối để viết thêm được ngay.
  const loaded = saved !== null;
  useEffect(() => {
    const element = box.current;
    if (!loaded || !element) return;
    element.focus();
    element.setSelectionRange(element.value.length, element.value.length);
  }, [loaded]);

  const retry = () => {
    setError(null);
    setAttempt((n) => n + 1);
  };

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await saveFeedback(text);
      useNotice.getState().show('Đã lưu feedback');
      onClose();
    } catch (reason) {
      console.warn(SAVE_FAILED, reason);
      setError(SAVE_FAILED);
      setSaving(false);
    }
  };

  const dirty = saved !== null && text !== saved.content;

  return (
    <Dialog
      open
      onClose={onClose}
      title="Feedback"
      size="lg"
      dismissible={!dirty && !saving}
      actions={[
        { label: 'Đóng', disabled: saving },
        {
          label: 'Save',
          variant: 'primary',
          disabled: !loaded,
          loading: saving,
          closeOnClick: false,
          onClick: () => void save(),
        },
      ]}
    >
      {/* Đệm 1 để viền focus không bị vùng cuộn cắt. */}
      <div className="flex flex-col gap-2 p-1">
        <textarea
          ref={box}
          className="field h-[50dvh] min-h-40 w-full"
          aria-label="Nội dung feedback"
          placeholder={loaded ? 'Nhận xét của bạn về ứng dụng…' : 'Đang tải…'}
          value={text}
          maxLength={MAX_FEEDBACK_CHARS}
          disabled={!loaded}
          readOnly={saving}
          onChange={(e) => setText(e.target.value)}
        />
        {saved?.updatedAt && <p className="text-xs text-secondary">Lưu lần cuối: {formatTime(saved.updatedAt)}</p>}
        {error && (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
            {!loaded && (
              <Button size="sm" onClick={retry}>
                Thử lại
              </Button>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
