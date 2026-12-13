import { Dices } from '../../../shared/ui/icons';
import { useEffect, useState, type FormEvent } from 'react';
import { floatMessage, type FloatHighlight } from '../../../shared/lib/floatMessage';
import { useNotice } from '../../../shared/lib/notice';
import { Button } from '../../../shared/ui/Button';
import { PasswordInput } from '../../../shared/ui/PasswordInput';
import { randomPassword } from '../domain/password';
import { setPassword, type ManagedUser } from '../store/users';

/** Khớp với server (`server/auth/credentials.ts`); server mới là chỗ quyết định. */
const MIN_CHARS = 8;
const TOO_SHORT = `Mật khẩu cần ít nhất ${MIN_CHARS} ký tự.`;

const tell = (content: string, highlight: FloatHighlight) =>
  floatMessage.show({ content, highlight, timeout: 5, category: 'clipboard' });

export interface UserPasswordFormProps {
  user: ManagedUser;
  self: boolean;
  onDirty: (dirty: boolean) => void;
}

export function UserPasswordForm({ user, self, onDirty }: UserPasswordFormProps) {
  const [password, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dirty = password !== '';
  useEffect(() => onDirty(dirty), [dirty, onDirty]);

  if (self) {
    return <p className="text-sm text-secondary">Với tài khoản của chính bạn, dùng Đổi mật khẩu ở menu tài khoản.</p>;
  }

  const change = (value: string) => {
    setValue(value);
    setError(null);
  };

  const generate = async () => {
    const made = randomPassword();
    change(made);
    try {
      await navigator.clipboard.writeText(made);
      tell('Đã chép mật khẩu vào clipboard.', 'success');
    } catch {
      tell('Không chép được, hãy chép tay.', 'warning');
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if ([...password].length < MIN_CHARS) return setError(TOO_SHORT);
    setBusy(true);
    const result = await setPassword(user.id, password);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    useNotice.getState().show('Đã lưu mật khẩu mới');
    change('');
  };

  return (
    <form onSubmit={save} className="space-y-3">
      <p className="text-sm text-secondary">
        Đổi mật khẩu thì {user.username} phải đăng nhập lại. Mật khẩu không xem lại được sau khi lưu.
      </p>
      <div className="space-y-1 text-sm">
        <span className="block font-semibold">Mật khẩu mới</span>
        <PasswordInput
          aria-label="Mật khẩu mới"
          autoComplete="new-password"
          disabled={busy}
          value={password}
          onChange={(event) => change(event.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-between gap-2">
        <Button icon={<Dices className="size-4" />} disabled={busy} onClick={() => void generate()}>
          Tạo ngẫu nhiên
        </Button>
        <Button type="submit" variant="primary" loading={busy} disabled={!password}>
          Đổi mật khẩu
        </Button>
      </div>
    </form>
  );
}
