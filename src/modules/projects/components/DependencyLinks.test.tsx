import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { buildTree } from '../domain/tree';
import { useData } from '../store/data';
import { DependencyLinks } from './DependencyLinks';

const FROM = 's1-p1-e1-t1';
const TO = 's1-p1-e1-t2';
const items = () => useData.getState().items;

beforeEach(() => {
  resetStore();
  useData.getState().setSubtreeStatus(FROM, 'todo');
  useData.getState().setSubtreeStatus(TO, 'todo');
  useData.getState().link(FROM, TO);
});

const show = (id: string) => {
  function Links() {
    const all = useData((s) => s.items);
    return <DependencyLinks node={buildTree(all).byId[id]} />;
  }
  return render(
    <MemoryRouter initialEntries={['/projects/list']}>
      <Links />
    </MemoryRouter>,
  );
};

describe('Chi tiết: mục được kết nối', () => {
  it('mục sau hiện mục trước, mục trước hiện mục sau; bỏ kết nối được', async () => {
    const first = show(FROM);
    expect(screen.getByRole('button', { name: items()[TO].name })).toBeInTheDocument();
    expect(screen.getByText('Mục sau')).toBeInTheDocument();
    first.unmount();
    show(TO);
    expect(screen.getByText('Mục trước')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Bỏ kết nối' }));
    expect(items()[TO]).not.toHaveProperty('predecessorId');
    expect(screen.queryByText('Mục trước')).not.toBeInTheDocument();
  });

  it('mục trước người xem không được thấy', () => {
    useData.setState({ items: { ...items(), [TO]: { ...items()[TO], predecessorId: 'khong-thay' } } });
    show(TO);
    expect(screen.getByText('Một mục bạn không được xem')).toBeInTheDocument();
  });

  it('không có kết nối thì không hiện gì', () => {
    const { container } = show('s1-p1-e1-t3');
    expect(container).toBeEmptyDOMElement();
  });
});
