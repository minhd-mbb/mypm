/** Tên công việc đọc được khi khung hẹp, và thanh công cụ không chiếm hết màn thấp. */
import { render, screen, waitFor } from '@testing-library/react';
// @ts-expect-error Phần giao diện không nạp kiểu của Node; test này chạy trên Node.
import { readFileSync } from 'node:fs';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { todayIso } from '../../../shared/lib/dates';
import { resetStore, type FakeApi } from '../../../test/api';
import { NO_FILTER } from '../domain/filter';
import ProjectsModule from '../ProjectsModule';
import { useData } from '../store/data';
import { useProjectsUi } from '../store/ui';

const css: string = readFileSync('src/shared/styles/index.css', 'utf8');
const EPIC = 's1-p1-e1';
const T1 = `${EPIC}-t1`;
const U1 = `${T1}-u1`;
let api: FakeApi;

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[`/projects/${path}`]}>
      <Routes>
        <Route path="/projects/*" element={<ProjectsModule />} />
      </Routes>
    </MemoryRouter>,
  );
const name = (id: string) => useData.getState().items[id].name;
const found = async (selector: string) => {
  await waitFor(() => expect(document.querySelector(selector)).not.toBeNull());
  return document.querySelector<HTMLElement>(selector)!;
};

beforeEach(() => {
  api = resetStore();
  useProjectsUi.setState({ filter: NO_FILTER, expanded: {}, lock: null, focus: {}, folder: false });
});

describe('Today: tên không bị cắt còn vài chữ', () => {
  it('tên mục xuống tối đa hai dòng và có title', async () => {
    api.today = [T1];
    open('today');
    const card = await found(`li[data-item="${T1}"] [data-card-head]`);
    const button = card.querySelector<HTMLElement>(`button[title="${name(T1)}"]`)!;
    expect(button).toHaveTextContent(name(T1));
    expect(button).toHaveClass('line-clamp-2');
    expect(button).not.toHaveClass('truncate');
    // Khối tên đòi đủ rộng, trạng thái và Check-in xuống hàng khi thiếu chỗ.
    expect(button.parentElement!.parentElement).toHaveClass('sm:basis-80');
  });

  it('tên mục con trong card cũng vậy', async () => {
    api.today = [T1];
    useProjectsUi.setState({ expanded: { [`today:${T1}`]: true } });
    open('today');
    const row = await found(`li[data-sub="${U1}"]`);
    const button = row.querySelector<HTMLElement>(`button[title="${name(U1)}"]`)!;
    expect(button).toHaveClass('line-clamp-2');
    expect(button).not.toHaveClass('truncate');
  });
});

describe('Gantt: cột Tên khi khung hẹp', () => {
  it('rộng theo khung thay vì cố định 160px, nhãn tháng bám đúng mép', async () => {
    open(`gantt?scope=${T1}`);
    const cell = await found(`[data-name-cell="${T1}"]`);
    expect(cell).toHaveClass('w-(--name-narrow)');
    expect(cell).not.toHaveClass('w-40');
    expect(cell.closest<HTMLElement>('[style*="--name-w"]')!.style.getPropertyValue('--name-narrow')).toBe(
      'clamp(10rem, 45vw, 18rem)',
    );
    expect(screen.getAllByText(/^Tháng \d+\/\d{4}$/)[0]).toHaveClass('left-(--name-narrow)');
  });

  it('focus bàn phím vào tên thì hiện đủ tên', async () => {
    open(`gantt?scope=${T1}`);
    const cell = await found(`[data-name-cell="${T1}"]`);
    const button = cell.querySelector<HTMLElement>('button[data-pick]')!;
    expect(button).toHaveAttribute('title', name(T1));
    expect(button).toHaveClass('focus-visible:shrink-0', 'focus-visible:bg-surface');
  });
});

describe('Calendar tháng: tên tối đa hai dòng', () => {
  it('icon, nhãn cấp và tên chảy chung một khối hai dòng', async () => {
    useData.getState().setDates(U1, todayIso(), todayIso());
    open(`calendar?scope=${T1}`);
    const badge = await found(`button[data-end="${U1}"]`);
    const flow = badge.querySelector<HTMLElement>('.line-clamp-2')!;
    expect(flow).toHaveTextContent(name(U1));
    // Nhãn cấp nằm trong cùng khối để dòng thứ hai dùng hết bề rộng ô.
    expect(flow.querySelectorAll(':scope > span').length).toBeGreaterThanOrEqual(3);
    expect(badge.querySelector('.truncate')).toBeNull();
    // Ô hẹp: tên được xuống dòng ngay sau nhãn cấp, không kéo nhãn đi theo.
    expect(flow.querySelector(':scope > wbr')).not.toBeNull();
  });
});

describe('Gantt: các lớp phủ theo cột Tên hẹp', () => {
  it('không còn chỗ nào giả định cột Tên 160px', async () => {
    open(`gantt?scope=${T1}`);
    await found(`[data-name-cell="${T1}"]`);
    expect(document.querySelectorAll('.left-40')).toHaveLength(0);
  });
});

describe('thanh công cụ khi màn thấp', () => {
  it.each(['list', 'gantt', 'calendar'])('%s dùng lớp thu thành một hàng', async (view) => {
    open(view);
    const toolbar = await found('.ui-view-toolbar');
    expect(toolbar.querySelector('button')).not.toBeNull();
  });

  it('lớp chỉ áp khi màn thấp: một hàng, cuộn ngang được', () => {
    const rule = css.match(/@media \(max-height: 500px\) \{\s*\.ui-view-toolbar[\s\S]*?\n\}/)?.[0] ?? '';
    expect(rule).toContain('flex-wrap: nowrap');
    expect(rule).toContain('overflow-x: auto');
  });
});
