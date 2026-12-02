import { describe, expect, it } from 'vitest';
import { isCheckIn, MAX_NOTE_LENGTH } from './checkin';

const ok = { id: 7, at: '2026-12-02T03:04:05.000Z', note: 'Làm xong' };

describe('isCheckIn', () => {
  it('nhận dòng đúng dạng, ghi chú rỗng hay dài đúng giới hạn', () => {
    expect(isCheckIn(ok)).toBe(true);
    expect(isCheckIn({ ...ok, note: '' })).toBe(true);
    expect(isCheckIn({ ...ok, note: 'a'.repeat(MAX_NOTE_LENGTH) })).toBe(true);
  });

  it.each([
    ['null', null],
    ['chuỗi', 'x'],
    ['id 0', { ...ok, id: 0 }],
    ['id lẻ', { ...ok, id: 1.5 }],
    ['id dạng chữ', { ...ok, id: '7' }],
    ['giờ sai', { ...ok, at: 'hôm qua' }],
    ['giờ không phải chữ', { ...ok, at: 5 }],
    ['ghi chú dài quá', { ...ok, note: 'a'.repeat(MAX_NOTE_LENGTH + 1) }],
    ['ghi chú không phải chữ', { ...ok, note: 5 }],
    ['thiếu trường', { id: 1 }],
  ])('từ chối %s', (_, value) => {
    expect(isCheckIn(value)).toBe(false);
  });
});
