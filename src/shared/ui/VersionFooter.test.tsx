import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import version from '../../../version.json';
import { VersionFooter } from './VersionFooter';

describe('VersionFooter', () => {
  it('nội dung info đứng ngay trước số phiên bản', () => {
    render(<VersionFooter status="trạng thái" info="DB: local · " />);
    expect(screen.getByRole('contentinfo').textContent).toBe(`trạng tháiDB: local · MyPM · Build ${version.build}`);
  });
});
