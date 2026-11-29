import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import version from '../../../version.json';
import { VersionFooter } from './VersionFooter';

describe('VersionFooter', () => {
  it('phiên bản bên trái; thông báo rồi trạng thái lưu bên phải', () => {
    render(<VersionFooter status="trạng thái" info="DB: local · " notice="kết quả " />);
    expect(screen.getByRole('contentinfo').textContent).toBe(`DB: local · MyPM · Build ${version.build}kết quả trạng thái`);
  });
});

describe('VersionFooter trên màn hình hẹp', () => {
  it('trạng thái lưu giữ đủ chữ; thông báo và phiên bản co trước', () => {
    render(<VersionFooter status="Saved" notice="kết quả" />);
    expect(screen.getByText('Saved').className).toContain('shrink-0');
  });
});
