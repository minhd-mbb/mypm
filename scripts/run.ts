/** Chạy một công cụ Node của dự án và chờ xong; lỗi thì ném. */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));

export const WRANGLER = 'node_modules/wrangler/bin/wrangler.js';

export function run(args: string[], env: NodeJS.ProcessEnv = process.env): void {
  const { status } = spawnSync(process.execPath, args, { cwd: ROOT, env, stdio: 'inherit' });
  if (status !== 0) throw new Error(`Lệnh dừng với mã ${status ?? 'không rõ'}.`);
}

/** Cùng các bước với `npm run build`. */
export function build(env: NodeJS.ProcessEnv = process.env): void {
  run(['node_modules/typescript/bin/tsc', '-b'], env);
  run(['node_modules/typescript/bin/tsc', '-p', 'server/tsconfig.json'], env);
  run(['node_modules/vite/bin/vite.js', 'build'], env);
}
