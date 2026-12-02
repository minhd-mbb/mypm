import { describe, expect, it } from 'vitest';
import { createSeed } from '../domain/seed';
import { changedText } from './drafts';

const item = createSeed()['s1-p1-e1-t1-u1'];

describe('changedText: Assignee', () => {
  it('bỏ khoảng trắng đầu cuối của giá trị sẽ gửi', () => {
    expect(changedText({ assignee: '  An  ' }, item)).toEqual({ assignee: 'An' });
  });

  it('chỉ thêm khoảng trắng thì không coi là thay đổi', () => {
    expect(changedText({ assignee: '   ' }, item)).toEqual({});
    expect(changedText({ assignee: 'An ' }, { ...item, assignee: 'An' })).toEqual({});
  });

  it('xóa trắng người đang có thì gửi chuỗi rỗng', () => {
    expect(changedText({ assignee: '' }, { ...item, assignee: 'An' })).toEqual({ assignee: '' });
  });

  it('tên và mô tả vẫn giữ nguyên khoảng trắng', () => {
    expect(changedText({ description: ' ghi chú ' }, item)).toEqual({ description: ' ghi chú ' });
  });
});
