import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Dialog } from './Dialog';
import { Drawer } from './Drawer';

const surfaces = {
  Dialog: (frosted?: boolean | number) => (
    <Dialog open onClose={() => {}} title="Bề mặt" frosted={frosted} actions={[{ label: 'OK' }]} />
  ),
  Drawer: (frosted?: boolean | number) => (
    <Drawer open onClose={() => {}} side="right" title="Bề mặt" frosted={frosted}>
      nội dung
    </Drawer>
  ),
};

describe.each(Object.entries(surfaces))('frosted của %s', (_, surface) => {
  it('mặc định tắt', () => {
    render(surface());
    expect(screen.getByRole('dialog')).not.toHaveClass('frosted');
  });

  it.each([
    [true, '30%'],
    [50, '50%'],
    [0, '0%'],
    [150, '100%'],
    [Number.NaN, '30%'],
  ])('frosted=%s thì nền đục %s', (frosted, opacity) => {
    render(surface(frosted));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('frosted');
    expect(dialog.style.getPropertyValue('--frost-opacity')).toBe(opacity);
  });
});
