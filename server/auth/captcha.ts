/** Mã xác nhận khi đăng nhập: dùng một lần, hết hạn sau 5 phút, database chỉ lưu bản băm. */
import { sql } from 'drizzle-orm';
import type { Database } from '../db/client';
import { captchaSvg, randomAnswer } from './captchaImage';
import { hashToken, isToken, newToken } from './token';

const LIVE_PER_IP = 20;
/** Số mã mới tối đa một IP lấy được trong một phút: mỗi lần lấy tốn lượt ghi database. */
const NEW_PER_MINUTE = 10;

export interface Captcha {
  id: string;
  /** Ảnh dạng `data:`, dùng thẳng cho `<img>`. */
  image: string;
}

const answerHash = (id: string, answer: string) => hashToken(`${id}:${answer.trim().toUpperCase()}`);

/** Lưu một mã; trả mã định danh. Mỗi IP chỉ giữ một số mã còn hạn. */
export async function storeCaptcha(db: Database, ip: string, answer: string): Promise<string> {
  const id = newToken();
  await db.execute(sql`
    delete from auth_app.captchas
    where expires_at <= now() or id in (
      select id from auth_app.captchas where ip = ${ip} order by created_at desc offset ${LIVE_PER_IP - 1})`);
  await db.execute(sql`
    insert into auth_app.captchas (id, answer_hash, ip, expires_at)
    values (${id}, ${await answerHash(id, answer)}, ${ip}, now() + interval '5 minutes')`);
  return id;
}

/** `null` khi IP này đã lấy quá nhiều mã trong một phút. */
export async function newCaptcha(db: Database, ip: string): Promise<Captcha | null> {
  const [{ recent }] = await db.execute(sql`
    select count(*)::int as recent from auth_app.captchas
    where ip = ${ip} and created_at > now() - interval '1 minute'`);
  if ((recent as number) >= NEW_PER_MINUTE) return null;
  const answer = randomAnswer();
  const id = await storeCaptcha(db, ip, answer);
  return { id, image: `data:image/svg+xml;base64,${btoa(captchaSvg(answer))}` };
}

/** Xóa mã ngay khi dùng, đúng hay sai; câu lệnh xóa cũng là câu kiểm nên hai request không cùng qua được. */
export async function useCaptcha(db: Database, id: string, answer: string): Promise<boolean> {
  if (!isToken(id)) return false;
  const [row] = await db.execute(sql`
    delete from auth_app.captchas where id = ${id}
    returning answer_hash = ${await answerHash(id, answer)} and expires_at > now() as ok`);
  return row?.ok === true;
}
