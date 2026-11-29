/** `npm run deploy`: kiểm cấu hình, build, đưa lên Cloudflare. Không chạy migration. */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CONFIG_FILE, deployArgs, deployProblem } from './cloudflare';
import { build, ROOT, run, WRANGLER } from './run';

try {
  const path = join(ROOT, CONFIG_FILE);
  const problem = deployProblem(existsSync(path) ? readFileSync(path, 'utf8') : null);
  if (problem) throw new Error(problem);
  build();
  run([WRANGLER, ...deployArgs()]);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
