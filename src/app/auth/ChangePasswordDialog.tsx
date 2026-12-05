import { useState, type KeyboardEvent } from 'react';
import { logoutGuard } from '../../shared/auth/logout';
import { useSession } from '../../shared/auth/session';
import { Dialog } from '../../shared/ui/Dialog';
import { PasswordInput } from '../../shared/ui/PasswordInput';
import { leaveToLogin } from './leave';

const LABEL = 'mb-1 block text-xs font-medium text-secondary';
const TITLE = 'Đổi mật khẩu';
const MISMATCH = 'Hai lần nhập không giống nhau.';
const UNSENT = 'Chưa lưu được thay đổi. Kiểm tra kết nối rồi thử lại.';
const OFFLINE = 'Chưa đăng xuất được. Kiểm tra kết nối rồi thử lại.';

interface FieldProps {
  id: string;
  label: string;
  autoComplete: 'current-password' | 'new-password';
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
}

function Field({ id, label, onChange, ...input }: FieldProps) {
  return (
    <div>
      <label className={LABEL} htmlFor={id}>
        {label}
      </label>
      <PasswordInput id={id} {...input} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

const Problem = ({ text }: { text: string | null }) =>
  text && (
    <p role="alert" className="text-sm font-semibold text-danger">
      {text}
    </p>
  );

/** Hai bước: mật khẩu hiện tại, rồi mật khẩu mới hai lần. Xong thì chỉ còn đường đăng nhập lại. */
export function ChangePasswordDialog({ onClose }: { onClose: () => void }) {
  const checkPassword = useSession((s) => s.checkPassword);
  const changePassword = useSession((s) => s.changePassword);
  const [step, setStep] = useState<'current' | 'new' | 'done'>('current');
  const [current, setCurrent] = useState('');
  const [first, setFirst] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (work: () => Promise<string | null>, next: 'new' | 'done') => {
    setBusy(true);
    setError(null);
    const problem = await work();
    setBusy(false);
    if (problem) setError(problem);
    else setStep(next);
  };
  const verify = () => {
    if (current && !busy) void run(() => checkPassword(current), 'new');
  };
  const save = () => {
    if (!first || !again || busy) return;
    if (first !== again) return setError(MISMATCH);
    // Gửi hết thay đổi đang chờ trước: đổi xong thì phiên này không lưu được nữa.
    void run(async () => ((await logoutGuard.flush()) ? changePassword(current, first) : UNSENT), 'done');
  };
  const leave = async () => {
    setBusy(true);
    setError(null);
    if (await leaveToLogin()) return;
    setBusy(false);
    setError(OFFLINE);
  };

  if (step === 'done') {
    return (
      <Dialog
        open
        dismissible={false}
        onClose={() => {}}
        title="Đổi mật khẩu thành công"
        actions={[
          { label: 'Đăng nhập lại', variant: 'primary', autoFocus: true, loading: busy, closeOnClick: false, onClick: () => void leave() },
        ]}
      >
        <Problem text={error} />
      </Dialog>
    );
  }

  const asking = step === 'current';
  const submit = asking ? verify : save;
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    submit();
  };
  return (
    <Dialog
      open
      // Đang gửi thì không đóng được: đóng giữa chừng sẽ không thấy kết quả.
      dismissible={!busy}
      onClose={onClose}
      title={TITLE}
      description={asking ? 'Bước 1/2: nhập mật khẩu hiện tại.' : 'Bước 2/2: nhập mật khẩu mới hai lần.'}
      actions={[
        { label: 'Hủy', disabled: busy },
        {
          label: asking ? 'Tiếp tục' : TITLE,
          variant: 'primary',
          loading: busy,
          disabled: asking ? !current : !first || !again,
          closeOnClick: false,
          onClick: submit,
        },
      ]}
    >
      <div className="space-y-3 p-0.5" onKeyDown={onKeyDown}>
        {asking ? (
          <Field
            key="current"
            id="password-current"
            label="Mật khẩu hiện tại"
            autoComplete="current-password"
            autoFocus
            value={current}
            onChange={setCurrent}
          />
        ) : (
          <>
            <Field
              key="new"
              id="password-new"
              label="Mật khẩu mới"
              autoComplete="new-password"
              autoFocus
              value={first}
              onChange={setFirst}
            />
            <Field
              key="again"
              id="password-again"
              label="Nhập lại mật khẩu mới"
              autoComplete="new-password"
              value={again}
              onChange={setAgain}
            />
            {logoutGuard.hasUnsaved() && <p className="text-sm text-secondary">Nội dung đang nhập chưa lưu sẽ bị bỏ.</p>}
          </>
        )}
        <Problem text={error} />
      </div>
    </Dialog>
  );
}
