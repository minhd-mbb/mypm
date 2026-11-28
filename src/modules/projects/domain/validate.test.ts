import { describe, expect, it } from 'vitest';
import { createSeed } from './seed';
import { isItems } from './validate';

const items = createSeed();
const broken = (patch: Record<string, unknown>) => ({ ...items, 's1-p1': { ...items['s1-p1'], ...patch } });

describe('kiểm tra dữ liệu đã lưu', () => {
  it('nhận dữ liệu seed', () => {
    expect(isItems(JSON.parse(JSON.stringify(items)))).toBe(true);
  });

  it.each([null, 'abc', [], { x: 1 }])('từ chối giá trị sai kiểu: %j', (value) => {
    expect(isItems(value)).toBe(false);
  });

  it.each([
    { name: 123 },
    { status: 'xong' },
    { start: '2026-02-30' },
    { start: '2027-01-01', end: '2026-01-01' },
    { parentId: 'khong-co' },
    { parentId: 's1-p2' },
    { parentId: null },
    { id: 'khac-khoa' },
  ])('từ chối mục hỏng: %j', (patch) => {
    expect(isItems(broken(patch))).toBe(false);
  });

  it('từ chối khóa nguy hiểm', () => {
    expect(isItems(JSON.parse('{"__proto__": {"id": "__proto__"}}'))).toBe(false);
  });
});

describe('trạng thái mới và cờ Urgent', () => {
  it.each([{ status: 'cancelled' }, { status: 'pending' }, { urgent: true }, { urgent: false }, { urgent: undefined }])(
    'nhận: %j',
    (patch) => {
      expect(isItems(broken(patch))).toBe(true);
    },
  );

  it.each([{ urgent: 'yes' }, { urgent: 1 }, { urgent: null }])('từ chối: %j', (patch) => {
    expect(isItems(broken(patch))).toBe(false);
  });
});

describe('ID và key', () => {
  const old = Object.fromEntries(
    Object.values(items).map(({ uid: _u, code: _c, no: _n, lastChildNo: _l, ...rest }) => [rest.id, rest]),
  );

  it('nhận dữ liệu chưa có ID và key', () => {
    expect(isItems(old)).toBe(true);
  });

  it('nhận giá trị đúng dạng', () => {
    expect(isItems(broken({ uid: 5, no: 2, lastChildNo: 3, code: 'ABC' }))).toBe(true);
  });

  it.each([
    { uid: 0 },
    { uid: 1.5 },
    { uid: '1' },
    { no: -1 },
    { lastChildNo: 'x' },
    { code: 'abc' },
    { code: 'ABC1' },
    { code: 'ABCDEFGHI' },
  ])('từ chối: %j', (patch) => {
    expect(isItems(broken(patch))).toBe(false);
  });
});
