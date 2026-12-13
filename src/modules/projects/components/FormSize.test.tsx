/** Bảng Chi tiết dùng ô nhập cỡ thường; mô tả là ô một dòng, tối đa 256 ký tự. */
import { render, screen } from '@testing-library/react';
import { useMemo } from 'react';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { MAX_DESCRIPTION_LENGTH } from '../domain/changes';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { DetailPanel } from './DetailPanel';

function Panel() {
  const items = useData((s) => s.items);
  const tree = useMemo(() => buildTree(items), [items]);
  return <DetailPanel tree={tree} />;
}

beforeEach(() => resetStore());

describe('form Chi tiết', () => {
  it('ô cỡ thường và mô tả một dòng tối đa 256 ký tự', () => {
    render(
      <MemoryRouter initialEntries={['/projects/list?item=s1-p1']}>
        <Panel />
      </MemoryRouter>,
    );
    const description = screen.getByRole('textbox', { name: 'Mô tả' });
    expect(MAX_DESCRIPTION_LENGTH).toBe(256);
    expect(description.tagName).toBe('INPUT');
    expect(description).toHaveAttribute('maxlength', '256');
    expect(description.closest('.form-lg')).toBeNull();
  });
});
