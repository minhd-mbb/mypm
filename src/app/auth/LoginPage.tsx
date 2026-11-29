import { ClipboardCheck, Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useSession } from '../../shared/auth/session';
import { Button } from '../../shared/ui/Button';
import { Tooltip } from '../../shared/ui/Tooltip';

const LABEL = 'mb-1 block text-xs font-medium text-secondary';

export function LoginPage() {
  const login = useSession((s) => s.login);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = username.trim() !== '' && password !== '';
  const toggle = shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    setError(await login(username, password));
    setBusy(false);
  };

  return (
    <main className="flex min-w-0 flex-1 overflow-y-auto p-4">
      {/* Căn giữa bằng m-auto: màn hình thấp thì vẫn cuộn tới được đầu khung. */}
      <form
        className="m-auto w-full max-w-sm space-y-4 rounded-xl border border-line bg-surface p-6"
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
            className="field w-full"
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
          <div className="flex items-center gap-1">
            <input
              id="login-password"
              className="field min-w-0 flex-1"
              type={shown ? 'text' : 'password'}
              autoComplete="current-password"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={200}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Tooltip content={toggle}>
              <Button variant="icon" size="sm" aria-label={toggle} onClick={() => setShown(!shown)}>
                {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </Button>
            </Tooltip>
          </div>
        </div>
        {error && (
          <p role="alert" className="text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" className="w-full" disabled={!ready} loading={busy}>
          Đăng nhập
        </Button>
      </form>
    </main>
  );
}
