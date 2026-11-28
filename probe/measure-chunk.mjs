// MÃ THỬ, SẼ BỎ. So sánh đọc theo Project và đọc toàn bộ, kiểu thường và kiểu database đóng gói JSON.
// Chạy từ gốc repo: node probe/measure-chunk.mjs https://<địa-chỉ-worker>
// Thời gian CPU lấy từ log của Cloudflare; gọi giãn cách để log giữ được nhiều lượt.
import { readFileSync } from 'node:fs';

const CALLS = 60;
const PAUSE_MS = 400;
/** Số dòng của từng Project trong bảng thử 318 dòng. */
const CHUNK_COUNTS = [80, 80, 80, 78];
const ALL_ROWS = 318;

const base = process.argv[2]?.replace(/\/$/, '');
if (!base?.startsWith('https://')) throw new Error('Cần địa chỉ https của Worker thử.');
const token = readFileSync(new URL('./.dev.vars', import.meta.url), 'utf8').match(/^PROBE_TOKEN=(.+)$/m)?.[1].trim();
if (!token) throw new Error('Thiếu PROBE_TOKEN trong probe/.dev.vars');

const failures = {};
const fail = (reason) => (failures[reason] = (failures[reason] ?? 0) + 1);
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function series(label, path, expected) {
  const durations = [];
  for (let i = 0; i < CALLS; i++) {
    const project = i % CHUNK_COUNTS.length;
    const url = `${base}${path}${path.includes('chunk') ? `?project=${project}` : ''}`;
    const started = performance.now();
    const response = await fetch(url, {
      headers: { 'x-probe-token': token },
      signal: AbortSignal.timeout(20000),
    }).catch((error) => ({ ok: false, status: error.name }));
    durations.push(performance.now() - started);
    if (!response.ok) fail(`${label}: ${response.status}`);
    else {
      const json = await response.json();
      const rows = expected ?? CHUNK_COUNTS[project];
      if (json.count !== rows || json.items.length !== rows) fail(`${label}: sai số dòng`);
    }
    await pause(PAUSE_MS);
  }
  durations.sort((a, b) => a - b);
  console.log(`${label}: ${CALLS} lượt, thời gian chờ trung vị ${Math.round(durations[CALLS >> 1])} ms`);
}

await series('Toàn bộ, thường', '/read', ALL_ROWS);
await series('Toàn bộ, database đóng gói', '/read-json', ALL_ROWS);
await series('Một Project, thường', '/read-chunk');
await series('Một Project, database đóng gói', '/read-chunk-json');
console.log('Lỗi:', Object.keys(failures).length ? failures : 'không có');
