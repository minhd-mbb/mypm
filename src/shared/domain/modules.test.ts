import { describe, expect, it } from 'vitest';
import { allowedModules, isModuleId, MODULE_IDS } from './modules';

describe('chức năng được dùng', () => {
  it('không tắt gì thì đủ năm, đúng thứ tự menu', () => {
    expect(allowedModules('user', [])).toEqual(['projects', 'mindmaps', 'notes', 'reports', 'settings']);
  });

  it('bỏ đúng chức năng bị tắt, mã lạ thì không tính', () => {
    expect(allowedModules('viewer', ['notes', 'la'])).toEqual(['projects', 'mindmaps', 'reports', 'settings']);
    expect(allowedModules('admin', [...MODULE_IDS])).toEqual([]);
  });

  it('Superadmin luôn đủ năm', () => {
    expect(allowedModules('superadmin', ['notes', 'projects'])).toEqual([...MODULE_IDS]);
  });

  it('nhận ra mã chức năng', () => {
    expect(isModuleId('reports')).toBe(true);
    expect(isModuleId('users')).toBe(false);
    expect(isModuleId(undefined)).toBe(false);
  });
});
