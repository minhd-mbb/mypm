import { useId } from 'react';
import { MAX_EVERY, UNITS, UNIT_LABEL, type Rule, type Unit } from '../domain/recurrence';

/** Thứ trong tuần theo thứ tự Việt Nam (thứ Hai đầu), kèm giá trị 0 = Chủ nhật … 6 = thứ Bảy. */
const WEEKDAYS: { value: number; label: string }[] = [
  { value: 1, label: 'Thứ Hai' },
  { value: 2, label: 'Thứ Ba' },
  { value: 3, label: 'Thứ Tư' },
  { value: 4, label: 'Thứ Năm' },
  { value: 5, label: 'Thứ Sáu' },
  { value: 6, label: 'Thứ Bảy' },
  { value: 0, label: 'Chủ nhật' },
];
const NTHS: { value: number; label: string }[] = [
  { value: 1, label: 'đầu tiên' },
  { value: 2, label: 'thứ hai' },
  { value: 3, label: 'thứ ba' },
  { value: 4, label: 'thứ tư' },
  { value: 5, label: 'cuối cùng' },
];

const MONTHLY: readonly Unit[] = ['month', 'quarter', 'year'];

interface Props {
  value: Rule;
  /** Ngày bắt đầu: cho biết "ngày số" của cách chọn cùng ngày trong tháng. */
  start: string;
  onChange: (rule: Rule) => void;
}

/** Phần nhập luật lặp: "Lặp lại mỗi [N] [đơn vị]"; tháng, quý, năm chọn thêm cùng ngày hay theo thứ. */
export function RecurrenceField({ value, start, onChange }: Props) {
  const name = useId();
  const monthly = MONTHLY.includes(value.unit);
  const valid = Number.isInteger(value.every) && value.every >= 1 && value.every <= MAX_EVERY;
  const set = (patch: Partial<Rule>) => onChange({ ...value, ...patch });
  const select = 'field';

  return (
    <fieldset className="space-y-2">
      <legend className="mb-1 text-xs font-medium text-slate-500">Lặp lại</legend>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm">Lặp lại mỗi</span>
        <input
          type="number"
          min={1}
          max={MAX_EVERY}
          aria-label="Chu kỳ lặp"
          aria-invalid={!valid}
          className="field w-20"
          value={Number.isNaN(value.every) ? '' : value.every}
          onChange={(event) => set({ every: event.target.value === '' ? 0 : Number(event.target.value) })}
        />
        <select
          aria-label="Đơn vị lặp"
          className={select}
          value={value.unit}
          onChange={(event) => set({ unit: event.target.value as Unit })}
        >
          {UNITS.map((unit) => (
            <option key={unit} value={unit}>
              {UNIT_LABEL[unit]}
            </option>
          ))}
        </select>
      </div>
      {!valid && (
        <p className="text-xs text-danger dark:text-red-300" id={`${name}-every`}>
          Chu kỳ lặp từ 1 đến {MAX_EVERY}.
        </p>
      )}
      {monthly && (
        <div role="radiogroup" aria-label="Cách chọn ngày trong tháng" className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name={name}
              checked={value.monthMode === 'date'}
              onChange={() => set({ monthMode: 'date' })}
            />
            Cùng ngày trong tháng (ngày {Number(start.slice(8, 10))})
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name={name}
                checked={value.monthMode === 'weekday'}
                onChange={() => set({ monthMode: 'weekday' })}
              />
              Theo thứ
            </label>
            {value.monthMode === 'weekday' && (
              <>
                <select
                  aria-label="Thứ"
                  className={select}
                  value={value.weekday}
                  onChange={(event) => set({ weekday: Number(event.target.value) })}
                >
                  {WEEKDAYS.map((day) => (
                    <option key={day.value} value={day.value}>
                      {day.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Tuần thứ"
                  className={select}
                  value={value.nth}
                  onChange={(event) => set({ nth: Number(event.target.value) })}
                >
                  {NTHS.map((nth) => (
                    <option key={nth.value} value={nth.value}>
                      {nth.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        </div>
      )}
    </fieldset>
  );
}
