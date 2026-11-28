import { describe, expect, it } from 'vitest';
import { createSeed } from '../domain/seed';
import { buildTree } from '../domain/tree';
import type { Item } from '../domain/types';
import { markClass, statusVar } from './appearance';

const ID = 's1-p1-e1-t1-u1';
const node = (patch: Partial<Item>) => {
  const items = createSeed();
  items[ID] = { ...items[ID], urgent: false, ...patch };
  return buildTree(items).byId[ID];
};

describe('markClass', () => {
  it.each([
    [{ status: 'todo' }, 'status-todo'],
    [{ status: 'in_progress', urgent: true }, 'status-in_progress mark-urgent'],
    [{ status: 'done', urgent: true }, 'status-done mark-closed'],
    [{ status: 'cancelled' }, 'status-cancelled mark-closed mark-cancelled'],
  ] as const)('%j thì %s', (patch, expected) => {
    expect(markClass(node(patch))).toBe(expected);
  });
});

describe('statusVar', () => {
  it('trỏ tới token của trạng thái', () => {
    expect(statusVar('in_progress', 'bg')).toBe('var(--color-status-progress-bg)');
    expect(statusVar('pending', 'text')).toBe('var(--color-status-pending-text)');
  });
});
