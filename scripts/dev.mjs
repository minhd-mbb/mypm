// `npm run dev`: chạy API và web cùng lúc; một bên dừng thì dừng cả hai.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const processes = [
  ['--env-file=.env.local', '--import', './scripts/ts-resolve.mjs', '--watch', 'server/node.ts'],
  ['node_modules/vite/bin/vite.js'],
].map((args) => spawn(process.execPath, args, { cwd: root, stdio: 'inherit' }));

let stopping = false;
const stop = (code) => {
  if (stopping) return;
  stopping = true;
  processes.forEach((child) => child.kill());
  process.exitCode = code;
};
processes.forEach((child) => child.on('exit', (code) => stop(code ?? 1)));
['SIGINT', 'SIGTERM'].forEach((signal) => process.on(signal, () => stop(0)));
