import { describe, expect, it } from 'vitest';
import { canCreate, canPatch, canWrite, isRole, ROLE_LABEL, ROLES } from './access';
import { TYPES } from './types';

const allowed = (role: Parameters<typeof canCreate>[0]) => TYPES.filter((type) => canCreate(role, type));

describe('quyền theo level', () => {
  it('bốn level, mỗi level có tên', () => {
    expect(ROLES).toEqual(['superadmin', 'admin', 'user', 'viewer']);
    expect(ROLES.map((role) => ROLE_LABEL[role])).toEqual(['Superadmin', 'Admin', 'User', 'Viewer']);
    expect(isRole('admin')).toBe(true);
    expect(isRole('root')).toBe(false);
  });

  it('tạo, xóa, chuyển theo cấp', () => {
    expect(allowed('superadmin')).toEqual(TYPES);
    expect(allowed('admin')).toEqual(['project', 'epic', 'task', 'subtask']);
    expect(allowed('user')).toEqual(['epic', 'task', 'subtask']);
    expect(allowed('viewer')).toEqual([]);
  });

  it('sửa: User sửa được thông tin Project, không sửa Space', () => {
    expect(canPatch('superadmin', 'space', ['name'])).toBe(true);
    expect(canPatch('user', 'project', ['name', 'description'])).toBe(true);
    expect(canPatch('user', 'subtask', ['status'])).toBe(true);
    expect(canPatch('user', 'space', ['start'])).toBe(false);
    expect(canPatch('viewer', 'task', ['status'])).toBe(false);
  });

  it('Admin chỉ ghi được giá trị cộng dồn của Space', () => {
    expect(canPatch('admin', 'space', ['start', 'end', 'status', 'progress'])).toBe(true);
    expect(canPatch('admin', 'space', ['name'])).toBe(false);
    expect(canPatch('admin', 'space', ['start', 'description'])).toBe(false);
    expect(canPatch('admin', 'project', ['name'])).toBe(true);
  });

  it('chỉ Viewer không ghi được gì', () => {
    expect(ROLES.filter(canWrite)).toEqual(['superadmin', 'admin', 'user']);
  });
});
