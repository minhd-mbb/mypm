// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CAPTCHA_CHARS, captchaSvg, randomAnswer } from './captchaImage';

/** Dãy số giả lặp được, để ảnh trong test không đổi. */
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('mã xác nhận', () => {
  it('không có ký tự dễ nhầm', () => {
    for (const ambiguous of '0O1IL2Z5S8B') expect(CAPTCHA_CHARS).not.toContain(ambiguous);
  });

  it('đáp án 5 ký tự trong bộ cho phép, mỗi lần một khác', () => {
    const answers = Array.from({ length: 50 }, randomAnswer);
    for (const answer of answers) expect(answer).toMatch(new RegExp(`^[${CAPTCHA_CHARS}]{5}$`));
    expect(new Set(answers).size).toBeGreaterThan(45);
  });

  it('ảnh vẽ bằng nét, không chứa chữ của đáp án', () => {
    const svg = captchaSvg('ACDEF', seeded(1));
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).not.toContain('<text');
    expect(svg).not.toContain('ACDEF');
    expect(svg).toContain('<path');
  });

  it('mọi ký tự trong bộ đều có nét vẽ', () => {
    const blank = captchaSvg('', seeded(1)).length;
    for (const char of CAPTCHA_CHARS) expect(captchaSvg(char, seeded(1)).length).toBeGreaterThan(blank);
  });

  it('cùng đáp án nhưng nét xô lệch khác nhau', () => {
    expect(captchaSvg('ACDEF', seeded(1))).not.toBe(captchaSvg('ACDEF', seeded(2)));
  });
});
