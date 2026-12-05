/**
 * Ảnh mã xác nhận: chữ được vẽ bằng nét (không dùng chữ SVG, nên đáp án không nằm trong mã ảnh), xô lệch
 * và thêm nét nhiễu. Chỉ chặn bot đơn giản.
 */
type Point = [number, number];

/** Nét của từng ký tự trên lưới rộng 4, cao 6. Đã bỏ các ký tự dễ nhầm. */
const GLYPHS: Record<string, string[]> = {
  A: ['06 20 46', '13 33'],
  C: ['41 30 10 01 05 16 36 45'],
  D: ['00 06 26 44 42 20 00'],
  E: ['40 00 06 46', '03 33'],
  F: ['40 00 06', '03 33'],
  H: ['00 06', '40 46', '03 43'],
  J: ['20 40', '30 35 26 16 05'],
  K: ['00 06', '40 04', '13 46'],
  M: ['06 00 23 40 46'],
  N: ['06 00 46 40'],
  P: ['06 00 30 41 42 33 03'],
  R: ['06 00 30 41 42 33 03', '23 46'],
  T: ['00 40', '20 26'],
  U: ['00 05 16 36 45 40'],
  V: ['00 26 40'],
  W: ['00 16 22 36 40'],
  X: ['00 46', '40 06'],
  Y: ['00 23 40', '23 26'],
  '3': ['01 10 30 41 42 33 13', '33 44 45 36 16 05'],
  '4': ['36 30 04 44'],
  '6': ['40 10 01 05 16 36 45 44 33 03'],
  '7': ['00 40 16'],
  '9': ['43 13 02 01 10 30 41 45 36 06'],
};

export const CAPTCHA_CHARS = Object.keys(GLYPHS).join('');
export const CAPTCHA_LENGTH = 5;

const WIDTH = 200;
const HEIGHT = 64;
const SCALE = 6.5;

export function randomAnswer(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(CAPTCHA_LENGTH));
  return Array.from(bytes, (byte) => CAPTCHA_CHARS[byte % CAPTCHA_CHARS.length]).join('');
}

const points = (stroke: string): Point[] => stroke.split(' ').map(([x, y]) => [Number(x), Number(y)]);

export function captchaSvg(answer: string, random: () => number = Math.random): string {
  const between = (low: number, high: number) => low + random() * (high - low);
  const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const path = (d: string, width: number) => `<path d="${d}" stroke-width="${width}"/>`;

  const letters = [...answer].map((char, index) => {
    const angle = between(-0.3, 0.3);
    const centerX = 24 + index * 38 + between(-4, 4);
    const centerY = HEIGHT / 2 + between(-5, 5);
    const place = ([x, y]: Point) => {
      const dx = (x - 2) * SCALE + between(-1.6, 1.6);
      const dy = (y - 3) * SCALE + between(-1.6, 1.6);
      return at(centerX + dx * Math.cos(angle) - dy * Math.sin(angle), centerY + dx * Math.sin(angle) + dy * Math.cos(angle));
    };
    const d = GLYPHS[char].map((stroke) => `M${points(stroke).map(place).join(' L')}`).join(' ');
    return path(d, 2.6);
  });

  const noise = Array.from({ length: 6 }, () => {
    const spot = () => at(between(0, WIDTH), between(0, HEIGHT));
    return path(`M${spot()} Q${spot()} ${spot()}`, 1.2);
  });

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="#fff"/>` +
    `<g fill="none" stroke="#2b3440" stroke-linecap="round" stroke-linejoin="round">${letters.join('')}${noise.join('')}</g></svg>`
  );
}
