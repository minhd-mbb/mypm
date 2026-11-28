// Ghi build stamp mới (giờ máy) vào version.json, dạng "yymmdd.hhmm".
import { writeFileSync } from 'node:fs';

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const build = `${pad(now.getFullYear() % 100)}${pad(now.getMonth() + 1)}${pad(now.getDate())}.${pad(now.getHours())}${pad(now.getMinutes())}`;

writeFileSync(new URL('../version.json', import.meta.url), `${JSON.stringify({ build }, null, 2)}\n`);
console.log(`version.json: build ${build}`);
