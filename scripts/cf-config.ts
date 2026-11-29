/** `npm run cf:config -- <ID Hyperdrive>`: tạo wrangler.jsonc từ file mẫu. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG_FILE, EXAMPLE_FILE, withHyperdriveId } from './cloudflare';
import { ROOT } from './run';

try {
  const [id, ...rest] = process.argv.slice(2);
  if (!id || rest.length > 0) throw new Error('Cách dùng: npm run cf:config -- <ID Hyperdrive>');
  const target = join(ROOT, CONFIG_FILE);
  const content = withHyperdriveId(readFileSync(join(ROOT, EXAMPLE_FILE), 'utf8'), id);
  const replaced = existsSync(target);
  writeFileSync(target, content);
  console.log(`${replaced ? 'Đã ghi lại' : 'Đã tạo'} ${CONFIG_FILE}. File này không được commit.`);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
