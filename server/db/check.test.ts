// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { LOG_RULES, logProblems } from './check';

const good: Record<string, string | null> = {
  log_statement: 'ddl',
  log_min_duration_statement: '-1',
  log_min_duration_sample: '-1',
  log_transaction_sample_rate: '0',
  log_parameter_max_length_on_error: '0',
  'pgaudit.log': 'none',
  'auto_explain.log_min_duration': '-1',
};

describe('kiểm thiết lập log', () => {
  it('đủ bảy thiết lập của đặc tả', () => {
    expect(LOG_RULES.map((rule) => rule.name)).toEqual(Object.keys(good));
  });

  it('đạt hết thì không có vấn đề', () => {
    expect(logProblems(good)).toEqual([]);
    expect(logProblems({ ...good, log_statement: 'none' })).toEqual([]);
  });

  it.each(['pgaudit.log', 'auto_explain.log_min_duration'])('%s không có trên máy chủ thì bỏ qua', (name) => {
    expect(logProblems({ ...good, [name]: null })).toEqual([]);
    expect(logProblems({ ...good, [name]: '' })).toEqual([]);
  });

  it.each([
    ['log_statement', 'all'],
    ['log_statement', 'mod'],
    ['log_min_duration_statement', '0'],
    ['log_min_duration_statement', '1s'],
    ['log_min_duration_sample', '100ms'],
    ['log_transaction_sample_rate', '0.1'],
    ['log_parameter_max_length_on_error', '-1'],
    ['pgaudit.log', 'write'],
    ['auto_explain.log_min_duration', '0'],
  ])('%s = %s không đạt', (name, value) => {
    const problems = logProblems({ ...good, [name]: value });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(name);
    expect(problems[0]).toContain(value);
  });

  it.each(Object.keys(good).slice(0, 5))('không đọc được %s thì coi là không đạt', (name) => {
    expect(logProblems({ ...good, [name]: null })).toHaveLength(1);
    const missing = { ...good };
    delete missing[name];
    expect(logProblems(missing)).toHaveLength(1);
  });
});
