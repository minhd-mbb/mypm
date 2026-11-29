// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { ipKey } from './ip';

describe('ipKey', () => {
  it.each(['192.0.2.5', 'local'])('giữ nguyên %s', (raw) => {
    expect(ipKey(raw)).toBe(raw);
  });

  it('IPv6 cùng dải /64 cho cùng khóa, dù viết khác nhau', () => {
    expect(ipKey('2001:db8:1:2:3:4:5:6')).toBe(ipKey('2001:0DB8:0001:0002::9'));
    expect(ipKey('2001:db8:1:3::1')).not.toBe(ipKey('2001:db8:1:2::1'));
    expect(ipKey('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(ipKey('::1')).toBe('0:0:0:0::/64');
  });

  it('IPv4 viết kiểu IPv6 trả về IPv4', () => {
    expect(ipKey('::ffff:192.0.2.5')).toBe('192.0.2.5');
  });

  it('giá trị lạ bị cắt ngắn', () => {
    expect(ipKey('x'.repeat(500))).toHaveLength(64);
  });
});
