import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { defaultRule, type Rule } from '../domain/recurrence';
import { RecurrenceField } from './RecurrenceField';

const START = '2026-12-02';
let latest: Rule;

function Harness({ initial = defaultRule(START) }: { initial?: Rule }) {
  const [rule, setRule] = useState(initial);
  latest = rule;
  return <RecurrenceField value={rule} start={START} onChange={setRule} />;
}
const every = () => screen.getByRole('spinbutton', { name: 'Chu kỳ lặp' }) as HTMLInputElement;
const unit = () => screen.getByRole('combobox', { name: 'Đơn vị lặp' }) as HTMLSelectElement;
const monthly = (value: Rule['unit'] = 'month') => userEvent.selectOptions(unit(), value);

describe('RecurrenceField', () => {
  it('mặc định mỗi 1 tuần', () => {
    render(<Harness />);
    expect(every()).toHaveValue(1);
    expect(unit()).toHaveValue('week');
    expect([...unit().options].map((o) => o.textContent)).toEqual(['ngày', 'tuần', 'tháng', 'quý', 'năm']);
  });

  it('đổi chu kỳ và đơn vị', async () => {
    render(<Harness />);
    await userEvent.clear(every());
    await userEvent.type(every(), '3');
    await userEvent.selectOptions(unit(), 'day');
    expect(latest).toMatchObject({ unit: 'day', every: 3 });
  });

  it.each([
    ['day', false],
    ['week', false],
    ['month', true],
    ['quarter', true],
    ['year', true],
  ] as const)('đơn vị %s: chọn cùng ngày hay theo thứ = %s', async (value, shown) => {
    render(<Harness />);
    await monthly(value);
    expect(!!screen.queryByRole('radiogroup', { name: 'Cách chọn ngày trong tháng' })).toBe(shown);
  });

  it('tháng: mặc định cùng ngày số của ngày bắt đầu; không hiện ô thứ khi chưa chọn theo thứ', async () => {
    render(<Harness />);
    await monthly();
    expect(screen.getByRole('radio', { name: /Cùng ngày trong tháng \(ngày 2\)/ })).toBeChecked();
    expect(screen.queryByRole('combobox', { name: 'Thứ' })).toBeNull();
  });

  it('chọn theo thứ thì có ô thứ và tuần thứ mấy, lấy sẵn từ ngày bắt đầu', async () => {
    render(<Harness />);
    await monthly();
    await userEvent.click(screen.getByRole('radio', { name: /Theo thứ/ }));
    expect(latest.monthMode).toBe('weekday');
    expect(screen.getByRole('combobox', { name: 'Thứ' })).toHaveValue('3');
    expect(screen.getByRole('combobox', { name: 'Tuần thứ' })).toHaveValue('1');
    expect([...(screen.getByRole('combobox', { name: 'Tuần thứ' }) as HTMLSelectElement).options].map((o) => o.textContent)).toEqual([
      'đầu tiên',
      'thứ hai',
      'thứ ba',
      'thứ tư',
      'cuối cùng',
    ]);
    expect([...(screen.getByRole('combobox', { name: 'Thứ' }) as HTMLSelectElement).options].map((o) => o.textContent)).toEqual([
      'Thứ Hai',
      'Thứ Ba',
      'Thứ Tư',
      'Thứ Năm',
      'Thứ Sáu',
      'Thứ Bảy',
      'Chủ nhật',
    ]);
  });

  it('chọn thứ và tuần thứ mấy', async () => {
    render(<Harness />);
    await monthly();
    await userEvent.click(screen.getByRole('radio', { name: /Theo thứ/ }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Thứ' }), '5');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Tuần thứ' }), '5');
    expect(latest).toMatchObject({ monthMode: 'weekday', weekday: 5, nth: 5 });
  });

  it('đổi sang đơn vị khác không làm mất thứ và tuần thứ mấy đã chọn', async () => {
    render(<Harness />);
    await monthly();
    await userEvent.click(screen.getByRole('radio', { name: /Theo thứ/ }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Thứ' }), '1');
    await userEvent.selectOptions(unit(), 'day');
    await monthly('year');
    expect(latest).toMatchObject({ unit: 'year', monthMode: 'weekday', weekday: 1 });
    expect(screen.getByRole('combobox', { name: 'Thứ' })).toHaveValue('1');
  });

  it.each([0, 366])('chu kỳ %s bị báo không hợp lệ', async (value) => {
    render(<Harness />);
    await userEvent.clear(every());
    await userEvent.type(every(), String(value));
    expect(every()).toBeInvalid();
    expect(screen.getByText('Chu kỳ lặp từ 1 đến 365.')).toBeInTheDocument();
  });

  it('chu kỳ hợp lệ thì không báo lỗi', () => {
    render(<Harness />);
    expect(every()).toBeValid();
    expect(screen.queryByText('Chu kỳ lặp từ 1 đến 365.')).toBeNull();
  });
});
