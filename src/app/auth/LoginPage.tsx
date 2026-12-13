import { ClipboardCheck, RefreshCw } from '../../shared/ui/icons';
import { useRef, useState, type FormEvent } from 'react';
import { useSession, type Captcha } from '../../shared/auth/session';
import { Button } from '../../shared/ui/Button';
import { PasswordInput } from '../../shared/ui/PasswordInput';

const LABEL = 'mb-1 block text-sm font-medium text-secondary';
const INPUT = 'field h-12 w-full text-base!';
const NO_CAPTCHA = 'Không lấy được mã xác nhận. Kiểm tra kết nối rồi thử lại.';

interface Problem {
  message: string;
  times: number;
}

export function LoginPage() {
  const login = useSession((s) => s.login);
  const newCaptcha = useSession((s) => s.newCaptcha);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState<Captcha | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Problem | null>(null);
  const last = useRef<Problem | null>(null);
  const ready = username.trim() !== '' && password !== '' && (!captcha || answer.trim() !== '');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    const failure = await login(username, password, captcha ? { id: captcha.id, answer } : undefined);
    setBusy(false);
    if (!failure) return;
    // Cùng một thông báo lặp liên tiếp thì thêm số lượt.
    const times = last.current?.message === failure.message ? last.current.times + 1 : 1;
    last.current = { message: failure.message, times };
    setError(last.current);
    if (failure.captcha) setCaptcha(failure.captcha);
    setAnswer('');
  };

  const change = async () => {
    const next = await newCaptcha();
    setAnswer('');
    if (next) setCaptcha(next);
    else setError({ message: NO_CAPTCHA, times: 1 });
  };

  return (
    <main className="flex min-w-0 flex-1 overflow-y-auto p-4">
      {/* Căn giữa bằng m-auto: màn hình thấp thì vẫn cuộn tới được đầu khung. */}
      <form
        className="m-auto w-full max-w-[420px] space-y-4 rounded-xl border border-line bg-surface p-6"
        onSubmit={(event) => void submit(event)}
      >
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-inverse" aria-hidden>
            <ClipboardCheck className="size-6" />
          </span>
          <h1 className="text-lg font-semibold">Đăng nhập MyPM</h1>
        </div>
        <label className="block">
          <span className={LABEL}>Tên đăng nhập</span>
          <input
            className={INPUT}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            autoFocus
            maxLength={64}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <div>
          <label className={LABEL} htmlFor="login-password">
            Mật khẩu
          </label>
          <PasswordInput
            id="login-password"
            size="lg"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        {captcha && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <img
                src={captcha.image}
                alt="Ảnh mã xác nhận"
                width={200}
                height={64}
                className="rounded-md border border-line"
              />
              <Button variant="ghost" icon={<RefreshCw className="size-4" />} onClick={() => void change()}>
                Đổi mã
              </Button>
            </div>
            <label className="block">
              <span className={LABEL}>Mã xác nhận</span>
              <input
                className={`${INPUT} uppercase`}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={5}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
              />
            </label>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {error.times > 1 ? `${error.message} (${error.times})` : error.message}
          </p>
        )}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={!ready} loading={busy}>
          Đăng nhập
        </Button>
      </form>
    </main>
  );
}
