/** Folder mode của Danh sách, cây của Gantt và nút "Mở đến". */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { resetStore } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
const U1 = `${T1}-u1`;

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/${path}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const name = (id: string) => useData.getState().items[id].name;
const childNames = (parent: string | null) =>
  Object.values(useData.getState().items)
    .filter((i) => (i.parentId ?? null) === parent)
    .map((i) => i.name);
const button = (label: string | RegExp) => screen.getAllByRole('button', { name: label })[0];
const rowNames = () =>
  [...document.querySelectorAll('[data-row-name]')].map((el) => el.textContent);
const rowCell = (id: string) =>
  [...document.querySelectorAll<HTMLElement>('[data-row-name]')].find((el) => el.textContent === name(id))!.closest('td')!;

beforeEach(() => {
  resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, focus: {}, lock: null, folder: false, listSort: null });
});

describe('Folder mode', () => {
  it('chỉ hiện các mục ngay dưới node đang chọn; ẩn Mở đến và nút khoanh', () => {
    open(`list?scope=${EPIC}`);
    fireEvent.click(button('Folder mode'));
    expect(button('Folder mode')).toHaveAttribute('aria-pressed', 'true');
    expect(rowNames()).toEqual(childNames(EPIC));
    expect(screen.queryByText('Mở đến:')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Khoanh nhánh' })).not.toBeInTheDocument();
  });

  it('bấm chỗ trống của dòng thì đi vào; Lên một cấp thì quay ra; tới MyPM thì hết', () => {
    useProjectsUi.setState({ folder: true });
    open(`list?scope=${EPIC}`);
    fireEvent.click(rowCell(T1));
    expect(rowNames()).toEqual(childNames(T1));
    // Subtask không có bên trong.
    fireEvent.click(rowCell(U1));
    expect(rowNames()).toEqual(childNames(T1));
    fireEvent.click(button('Lên một cấp'));
    expect(rowNames()).toEqual(childNames(EPIC));
    for (let i = 0; i < 3; i++) fireEvent.click(button('Lên một cấp'));
    expect(rowNames()).toEqual(childNames(null));
    expect(button('Lên một cấp')).toBeDisabled();
  });

  it('bấm chỗ trống ở cột khác cũng đi vào; bấm vào nút hoặc ô nhập thì không', () => {
    useProjectsUi.setState({ folder: true });
    open(`list?scope=${EPIC}`);
    const row = rowCell(T1).closest('tr')!;
    fireEvent.click(row.querySelector('input')!);
    fireEvent.click(within(row as HTMLElement).getAllByRole('button')[0]);
    expect(rowNames()).toEqual(childNames(EPIC));
    fireEvent.click(row.cells[2]);
    expect(rowNames()).toEqual(childNames(T1));
  });

  it('cây bên trái mở tới Task; thêm được cấp dưới của node đang đứng', () => {
    useProjectsUi.setState({ folder: true });
    open(`list?scope=${T1}`);
    const tree = screen.getAllByRole('navigation', { name: 'Phạm vi dự án' })[0];
    expect(within(tree).getByRole('button', { name: name(T1) })).toBeInTheDocument();
    expect(button(`Thêm Subtask vào ${name(T1)}`)).toBeInTheDocument();
  });
});

describe('Mở đến sáng theo cấp đang mở', () => {
  it.each(['list', 'gantt'])('%s', (view) => {
    open(`${view}?scope=s1-p1`);
    fireEvent.click(button('Task'));
    expect(button('Task')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Epic')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(button('Epic'));
    expect(button('Epic')).toHaveAttribute('aria-pressed', 'true');
    expect(button('Task')).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('cây của Gantt', () => {
  const cell = (id: string) => document.querySelector<HTMLElement>(`[data-name-cell="${id}"]`);

  it('bấm chỗ trống để đóng mở, không còn mũi tên', () => {
    open(`gantt?scope=${EPIC}`);
    // Thanh bên vẫn có mũi tên của nó nên chỉ xét cột tên.
    expect(within(cell(T1)!).queryByRole('button', { name: /^(Mở|Đóng) nhánh$/ })).not.toBeInTheDocument();
    expect(cell(U1)).toBeNull();
    fireEvent.click(cell(T1)!);
    expect(cell(U1)).not.toBeNull();
    fireEvent.click(cell(T1)!);
    expect(cell(U1)).toBeNull();
  });

  it('khoanh nhánh: ngoài khung không vẽ thanh', () => {
    open(`gantt?scope=${EPIC}`);
    const bars = () => [...document.querySelectorAll('[data-bar]')].map((el) => el.getAttribute('data-bar'));
    const before = bars();
    fireEvent.click(within(cell(T1)!).getByRole('button', { name: 'Khoanh nhánh' }));
    expect(bars()).toEqual(before.filter((id) => id === T1 || id!.startsWith(`${T1}-`)));
    fireEvent.click(within(cell(T1)!).getByRole('button', { name: 'Khoanh nhánh' }));
    expect(bars()).toEqual(before);
  });
});
