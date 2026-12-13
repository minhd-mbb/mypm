import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { useData } from '../store/data';
import { DependencyButton } from './DependencyButton';

const items = () => useData.getState().items;
const FROM = 's1-p1-e1-t1';
const TO = 's1-p1-e1-t2';
const EPIC = 's1-p1-e2';

beforeEach(() => {
  resetStore();
  useData.getState().setSubtreeStatus(FROM, 'todo');
  useData.getState().setSubtreeStatus(TO, 'todo');
});

async function open() {
  render(
    <MemoryRouter initialEntries={['/projects/list']}>
      <DependencyButton />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Dependency' }));
  return screen.getByRole('dialog');
}
const search = (dialog: HTMLElement, text: string) => {
  const box = within(dialog).getByRole('searchbox');
  fireEvent.change(box, { target: { value: text } });
  fireEvent.keyDown(box, { key: 'Enter' });
};
const nodeButton = (dialog: HTMLElement, id: string) =>
  dialog.querySelector<HTMLButtonElement>(`[data-node="${id}"] button[data-pick]`)!;
const card = (dialog: HTMLElement, n: 1 | 2) => within(dialog).getByRole('group', { name: `Node ${n}` });

describe('Popup Dependency', () => {
  it('Enter trong ô tìm mở tới mục khớp (không phân biệt dấu); Enter tiếp sang mục kế', async () => {
    const dialog = await open();
    expect(dialog.querySelector(`[data-node="${FROM}"]`)).toBeNull();
    search(dialog, 'khao sat dang ky');
    expect(dialog.querySelector(`[data-node="${FROM}"]`)).toHaveAttribute('data-found');
    search(dialog, 'khong co muc nay');
    expect(within(dialog).getByText('Không tìm thấy.')).toBeInTheDocument();
  });

  it('chọn hai node, đảo thứ tự, rồi kết nối', async () => {
    const dialog = await open();
    search(dialog, items()[FROM].name);
    await userEvent.click(nodeButton(dialog, TO));
    await userEvent.click(nodeButton(dialog, FROM));
    expect(card(dialog, 1)).toHaveTextContent(items()[TO].name);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Đảo thứ tự' }));
    expect(card(dialog, 1)).toHaveTextContent(items()[FROM].name);
    expect(card(dialog, 2)).toHaveTextContent(items()[TO].name);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Kết nối' }));
    expect(items()[TO].predecessorId).toBe(FROM);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('mục khác cấp Node 1 thì không chọn được', async () => {
    const dialog = await open();
    search(dialog, items()[FROM].name);
    await userEvent.click(nodeButton(dialog, FROM));
    expect(nodeButton(dialog, EPIC)).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Kết nối' })).toBeDisabled();
  });
});
