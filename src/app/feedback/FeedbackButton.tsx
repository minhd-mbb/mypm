import { useState } from 'react';
import { FeedbackDialog } from './FeedbackDialog';

/** Link Feedback trên thanh trạng thái. Tính năng tạm của giai đoạn beta. */
export function FeedbackButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="cursor-pointer rounded-sm font-semibold text-link underline underline-offset-2 focus-visible:ring-3 focus-visible:ring-focus/40 focus-visible:outline-none"
      >
        Feedback
      </button>
      {open && <FeedbackDialog onClose={() => setOpen(false)} />}
    </>
  );
}
