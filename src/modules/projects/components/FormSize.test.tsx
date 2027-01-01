/** Bảng Chi tiết dùng ô nhập cỡ thường; mô tả là một dòng dữ liệu, tự xuống dòng khi hiển thị, tối đa 256 ký tự. */
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
  it('ô cỡ thường, mô tả tự xuống dòng nhưng dữ liệu vẫn một dòng tối đa 256 ký tự', async () => {
    render(
      <MemoryRouter initialEntries={['/projects/list?item=s1-p1']}>
        <Panel />
      </MemoryRouter>,
    );
    const description = screen.getByRole('textbox', { name: 'Mô tả' });
    expect(MAX_DESCRIPTION_LENGTH).toBe(256);
    expect(description.tagName).toBe('TEXTAREA');
    expect(description).toHaveAttribute('maxlength', '256');
    expect(description.closest('.form-lg')).toBeNull();

    // Enter không xuống dòng; chữ dán nhiều dòng thành một dòng.
    await userEvent.type(description, 'a{Enter}b');
    expect(description).toHaveValue('ab');
    fireEvent.change(description, { target: { value: 'dòng 1\r\ndòng 2\ndòng 3' } });
    expect(description).toHaveValue('dòng 1 dòng 2 dòng 3');
  });
});
