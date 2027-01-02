import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setAreaWidth } from '../../test/area';
import { useFullViewStore } from '../lib/fullView';
import { ModuleFrame } from '../layout/ModuleFrame';
import { SidePanel } from './SidePanel';

afterEach(() => {
  vi.restoreAllMocks();
  useFullViewStore.setState({ count: 0 });
});

const onClose = vi.fn();

function Page({ inner }: { inner?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <ModuleFrame title="Dự án" heading="MyPM">
      <button type="button" onClick={() => setOpen(true)}>
        Mở
      </button>
      {open && (
        <SidePanel
          title="Chi tiết A"
          onClose={() => {
            onClose();
            setOpen(false);
          }}
          footer={<button type="button">Lưu</button>}
        >
          <input aria-label="Tên" />
          {inner}
        </SidePanel>
      )}
    </ModuleFrame>
  );
}

const open = async () => userEvent.click(screen.getByRole('button', { name: 'Mở' }));
const panel = () => screen.getByRole('complementary', { name: 'Chi tiết A' });

describe('SidePanel khi vùng rộng', () => {
  it('ghim bên phải: không phải hộp thoại, phần còn lại vẫn bấm được', async () => {
    setAreaWidth(1200);
    render(<Page />);
    await open();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(panel()).getByRole('button', { name: 'Lưu' })).toBeInTheDocument();
    expect(panel().parentElement).toHaveClass('w-80');
    await userEvent.click(screen.getByRole('button', { name: 'Mở' }));
    expect(panel()).toBeInTheDocument();
  });

  it('vùng từ 1280px thì rộng 384px', async () => {
    setAreaWidth(1280);
    render(<Page />);
    await open();
    expect(panel().parentElement).toHaveClass('w-96');
  });

  it('Esc trong khung thì đóng; Esc đã được ô khác xử lý thì không', async () => {
    onClose.mockClear();
    setAreaWidth(1200);
    render(<Page inner={<input aria-label="Giữ Esc" onKeyDown={(e) => e.preventDefault()} />} />);
    await open();
    await userEvent.type(screen.getByRole('textbox', { name: 'Giữ Esc' }), '{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Tên' }), '{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('mở bằng bàn phím thì focus vào khung, đóng thì trả focus về nút mở', async () => {
    setAreaWidth(1200);
    render(<Page />);
    screen.getByRole('button', { name: 'Mở' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(panel()).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Mở' })).toHaveFocus();
  });

  it('mở bằng chuột thì không giật focus vào khung', async () => {
    setAreaWidth(1200);
    render(<Page />);
    await open();
    expect(panel()).not.toHaveFocus();
  });
});

describe('SidePanel khi không đủ chỗ', () => {
  it('vùng hẹp hơn 920px thì là drawer', async () => {
    setAreaWidth(919);
    render(<Page />);
    await open();
    expect(screen.getByRole('dialog', { name: 'Chi tiết A' })).toBeInTheDocument();
  });

  it('không đo được bề rộng thì là drawer', async () => {
    render(<Page />);
    await open();
    expect(screen.getByRole('dialog', { name: 'Chi tiết A' })).toBeInTheDocument();
  });

  // Excel, Mindmap toàn màn hình phủ lên cả ô ghim: khung ghim sẽ bị khuất.
  it('view đang toàn màn hình thì là drawer', async () => {
    setAreaWidth(1200);
    render(<Page />);
    act(() => useFullViewStore.setState({ count: 1 }));
    await open();
    expect(screen.getByRole('dialog', { name: 'Chi tiết A' })).toBeInTheDocument();
  });
});
