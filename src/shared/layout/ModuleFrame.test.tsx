import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { createStoredWidth } from '../lib/storedWidth';
import { ModuleFrame } from './ModuleFrame';
import { SIDEBAR_MAX, SIDEBAR_MIN, useSidebarCollapsed, useSidebarWidth } from './sidebarWidth';

const KEY = 'mypm-sidebar-width';

const show = (resizable = true) =>
  render(
    <ModuleFrame title="Dự án" heading="MyPM" sidebar={() => <p>Cây</p>} sidebarResizable={resizable}>
      nội dung
    </ModuleFrame>,
  );
const handle = () => screen.getByRole('separator', { name: 'Độ rộng thanh bên' });
const width = () => handle().closest('aside')!.style.width;
const press = async (keys: string) => {
  handle().focus();
  await userEvent.keyboard(keys);
};
const drag = (from: number, to: number) => {
  fireEvent.pointerDown(handle(), { clientX: from, button: 0, pointerId: 1 });
  fireEvent.pointerMove(handle(), { clientX: to, pointerId: 1 });
  fireEvent.pointerUp(handle(), { clientX: to, pointerId: 1 });
};

beforeEach(() => useSidebarWidth.setState({ width: SIDEBAR_MAX }));

describe('hàng tab ở đầu trang', () => {
  it('hẹp hơn 900px thì xuống dòng riêng, rộng hơn thì cùng hàng tiêu đề', () => {
    render(
      <ModuleFrame title="Dự án" heading="MyPM" tabs={<nav aria-label="Thử">x</nav>}>
        nội dung
      </ModuleFrame>,
    );
    const nav = screen.getByRole('navigation', { name: 'Thử' });
    expect(nav.parentElement).toHaveClass('order-last', 'w-full', '@min-[900px]:order-none', '@min-[900px]:w-auto');
    expect(nav.closest('header')).toHaveClass('flex-wrap', '@container');
  });
});

describe('thanh bên co giãn', () => {
  it('mặc định rộng nhất, nêu giới hạn cho trình đọc màn hình', () => {
    show();
    expect([SIDEBAR_MIN, SIDEBAR_MAX]).toEqual([160, 256]);
    expect(width()).toBe('256px');
    expect(handle()).toHaveAttribute('aria-valuenow', '256');
    expect(handle()).toHaveAttribute('aria-valuemin', '160');
    expect(handle()).toHaveAttribute('aria-valuemax', '256');
    expect(handle()).toHaveAttribute('aria-orientation', 'vertical');
  });

  it.each([
    ['{ArrowLeft}', 240],
    ['{ArrowLeft}{ArrowLeft}{ArrowRight}', 240],
    ['{ArrowRight}', 256],
    ['{Home}', 160],
    ['{Home}{ArrowLeft}', 160],
    ['{Home}{End}', 256],
  ])('phím %s cho %ipx', async (keys, expected) => {
    show();
    await press(keys);
    expect(width()).toBe(`${expected}px`);
  });

  it.each([
    [256, 200, 200],
    [256, 10, 160],
    [256, 900, 256],
  ])('kéo từ %i tới %i cho %ipx', (from, to, expected) => {
    show();
    drag(from, to);
    expect(width()).toBe(`${expected}px`);
  });

  it('thả chuột rồi thì rê tiếp không đổi', () => {
    show();
    drag(256, 220);
    fireEvent.pointerMove(handle(), { clientX: 180, pointerId: 1 });
    expect(width()).toBe('220px');
  });

  it('nút chuột phải không kéo', () => {
    show();
    fireEvent.pointerDown(handle(), { clientX: 256, button: 2, pointerId: 1 });
    fireEvent.pointerMove(handle(), { clientX: 200, pointerId: 1 });
    expect(width()).toBe('256px');
  });

  it('bấm đúp trả về rộng nhất', async () => {
    show();
    await press('{Home}');
    await userEvent.dblClick(handle());
    expect(width()).toBe('256px');
  });

  it('nhớ độ rộng trên trình duyệt', async () => {
    show();
    await press('{ArrowLeft}');
    expect(JSON.parse(localStorage.getItem(KEY)!).state.width).toBe(240);
  });

  it.each([
    [200, 200],
    [20, 160],
    [9000, 256],
    [200.6, 201],
    ['rộng', 256],
    [null, 256],
  ])('giá trị đã lưu %j đọc thành %i', async (saved, expected) => {
    localStorage.setItem(KEY, JSON.stringify({ state: { width: saved }, version: 0 }));
    await useSidebarWidth.persist.rehydrate();
    expect(useSidebarWidth.getState().width).toBe(expected);
  });

  it('không bật thì không có mép kéo, rộng như cũ', () => {
    const { container } = show(false);
    expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    expect(container.querySelector('aside')!.style.width).toBe('256px');
  });
});

describe('thanh bên có khoảng độ rộng riêng', () => {
  const size = { useWidth: createStoredWidth('test-sidebar', { min: 200, max: 480, initial: 288 }), min: 200, max: 480, initial: 288, step: 16 };
  const showWide = () =>
    render(
      <ModuleFrame title="Notes" heading="Notes" sidebar={() => <p>Cây</p>} sidebarResizable sidebarSize={size}>
        nội dung
      </ModuleFrame>,
    );

  it('dùng độ rộng, giới hạn và giá trị mặc định của module', async () => {
    showWide();
    expect(width()).toBe('288px');
    expect(handle()).toHaveAttribute('aria-valuemin', '200');
    expect(handle()).toHaveAttribute('aria-valuemax', '480');
    await press('{End}');
    expect(width()).toBe('480px');
    await userEvent.dblClick(handle());
    expect(width()).toBe('288px');
    // Không đụng độ rộng thanh bên của module khác.
    expect(useSidebarWidth.getState().width).toBe(SIDEBAR_MAX);
  });
});

describe('ẩn hiện thanh bên', () => {
  beforeEach(() => useSidebarCollapsed.setState({ collapsed: false }));
  const aside = () => document.querySelector('aside')!;

  it('nút ở dòng tiêu đề ẩn đi, nút ở header mở lại; lựa chọn được nhớ', () => {
    show();
    fireEvent.click(screen.getByRole('button', { name: 'Ẩn cây thư mục' }));
    expect(aside()).toHaveAttribute('data-collapsed', 'true');
    expect(localStorage.getItem('mypm-sidebar-collapsed')).toContain('true');
    fireEvent.click(screen.getByRole('button', { name: 'Hiện cây thư mục' }));
    expect(aside()).toHaveAttribute('data-collapsed', 'false');
    expect(screen.queryByRole('button', { name: 'Hiện cây thư mục' })).not.toBeInTheDocument();
  });

  it('module không co giãn được thì không có nút và không bị ẩn', () => {
    useSidebarCollapsed.setState({ collapsed: true });
    show(false);
    expect(screen.queryByRole('button', { name: /cây thư mục/ })).not.toBeInTheDocument();
    expect(aside()).toHaveAttribute('data-collapsed', 'false');
  });
});
