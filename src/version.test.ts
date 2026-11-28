import { describe, expect, it } from 'vitest';
import version from '../version.json';

describe('version stamp', () => {
  it('có dạng yymmdd.hhmm', () => {
    expect(version.build).toMatch(/^\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\.([01]\d|2[0-3])[0-5]\d$/);
  });
});
