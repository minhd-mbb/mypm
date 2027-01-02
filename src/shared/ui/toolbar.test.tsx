import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SegmentedControl } from './SegmentedControl';
import { ToolbarButton } from './ToolbarButton';
import { ToolbarTrack } from './ToolbarTrack';

const face = (name: string) => screen.getByRole('button', { name }).firstElementChild!;

describe('nút công cụ và rãnh chọn', () => {
  it('nút công cụ bo 8px, đang bật có viền primary', () => {
    render(<ToolbarButton aria-pressed>Folder mode</ToolbarButton>);
    expect(screen.getByRole('button')).toHaveClass('rounded-lg', 'min-h-8', 'pointer-coarse:min-h-11');
    expect(face('Folder mode')).toHaveClass('border-line-strong', 'bg-surface', 'group-aria-pressed:border-primary');
    expect(face('Folder mode').className).not.toMatch(/rounded-full|uppercase/);
  });

  it('trong rãnh: nút không viền, mục đang chọn nổi trên nền surface', () => {
    render(
      <ToolbarTrack label="Mức zoom">
        <ToolbarButton aria-pressed>Ngày</ToolbarButton>
      </ToolbarTrack>,
    );
    expect(screen.getByRole('group', { name: 'Mức zoom' })).toHaveClass('rounded-lg', 'border', 'bg-hover');
    expect(face('Ngày')).toHaveClass('border-transparent', 'group-aria-pressed:bg-surface', 'group-aria-pressed:shadow-sm');
    expect(face('Ngày')).not.toHaveClass('border-line-strong');
  });

  it.each(['field', 'toolbar'] as const)('SegmentedControl %s là rãnh', (variant) => {
    render(
      <SegmentedControl
        variant={variant}
        label="Kiểu xem"
        value="a"
        onChange={() => {}}
        options={[
          { value: 'a', label: 'Tháng' },
          { value: 'b', label: 'Tuần' },
        ]}
      />,
    );
    expect(screen.getByRole('group', { name: 'Kiểu xem' })).toHaveClass('rounded-lg', 'bg-hover');
    expect(screen.getByRole('radio', { name: 'Tháng' }).parentElement).toHaveClass('rounded-md', 'bg-surface');
    expect(screen.getByRole('radio', { name: 'Tuần' }).parentElement).not.toHaveClass('bg-surface');
  });
});

describe('nút bộ lọc', () => {
  it('số đứng sau chữ và vào tên đọc; cảnh báo thì số đỏ', () => {
    render(
      <ToolbarButton count={3} alert>
        Quá hạn
      </ToolbarButton>,
    );
    const button = screen.getByRole('button', { name: 'Quá hạn 3' });
    expect(button.firstElementChild!.querySelector('[data-count]')).toHaveClass('text-danger');
  });

  it('không cảnh báo thì số màu phụ', () => {
    render(<ToolbarButton count="…">Hold</ToolbarButton>);
    expect(screen.getByRole('button', { name: 'Hold …' }).querySelector('[data-count]')).toHaveClass('text-muted');
  });
});
