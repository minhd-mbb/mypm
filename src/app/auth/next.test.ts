import { describe, expect, it } from 'vitest';
import { safeNext } from './next';

const MODULES = ['projects', 'settings'];

describe('safeNext', () => {
  it.each(['/projects/list?scope=s1&item=s1-p1', '/settings/data#muc-2', '/settings/data', '/projects'])('nhận đường dẫn nội bộ %s', (path) => {
    expect(safeNext(path, MODULES)).toBe(path);
  });

  it.each([
    null,
    '',
    'projects/list',
    '//x.example.test',
    '//projects/list',
    '/\\x.example.test',
    '/projects\\..\\x',
    'https://x.example.test/projects',
    'javascript:alert(1)',
    '/login',
    '/login?next=/projects',
    '/khong-co',
    '/projectsx',
    '/projects/list\n',
    '/\t/x.example.test',
  ])('từ chối %j', (path) => {
    expect(safeNext(path, MODULES)).toBe('/');
  });
});
