// MÃ THỬ, SẼ BỎ. Gọi Worker thử nhiều lượt; thời gian CPU lấy từ log của Cloudflare.
// Chạy từ gốc repo: node probe/measure.mjs https://<địa-chỉ-worker>
import { readFileSync } from 'node:fs';

const ROWS = 318;
const base = process.argv[2]?.replace(/\/$/, '');
if (!base?.startsWith('https://')) throw new Error('Cần địa chỉ https của Worker thử.');
const token = readFileSync(new URL('./.dev.vars', import.meta.url), 'utf8').match(/^PROBE_TOKEN=(.+)$/m)?.[1].trim();
if (!token) throw new Error('Thiếu PROBE_TOKEN trong probe/.dev.vars');

const failures = {};
const fail = (reason) => (failures[reason] = (failures[reason] ?? 0) + 1);

async function call(label, path, body, check) {
  const started = performance.now();
  const response = await fetch(`${base}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'x-probe-token': token, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  }).catch((error) => ({ ok: false, status: error.name }));
  const ms = performance.now() - started;
  if (!response.ok) fail(`${label}: ${response.status}`);
  else if (!check(await response.json())) fail(`${label}: sai số dòng`);
  return ms;
}

const batch = (size, round) => ({
  changes: Array.from({ length: size }, (_, i) => ({ id: ((round * size + i) % ROWS) + 1, name: `Sửa lượt ${round}` })),
});

async function series(label, times, run) {
  const durations = [];
  for (let i = 0; i < times; i++) durations.push(await run(i));
  durations.sort((a, b) => a - b);
  const at = (share) => Math.round(durations[Math.min(durations.length - 1, Math.floor(durations.length * share))]);
  console.log(`${label}: ${times} lượt, thời gian chờ trung vị ${at(0.5)} ms, p99 ${at(0.99)} ms`);
}

const read = () => call('read', '/read', null, (json) => json.count === ROWS);
const write = (size) => (round) => call(`write ${size}`, '/write', batch(size, round), (json) => json.updated === size);

await series('Lượt đầu (đọc)', 1, read);
await series('Đọc toàn bộ', 100, read);
await series('Ghi gói 50', 100, write(50));
await series('Ghi gói 200', 20, write(200));
console.log('Lỗi:', Object.keys(failures).length ? failures : 'không có');
