import { Sun, X } from '../../../shared/ui/icons';
import { Button } from '../../../shared/ui/Button';
import { useToday } from '../store/today';

/** Nút bật tắt Today của một mục; người chỉ xem cũng dùng được. */
export function TodayButton({ id }: { id: string }) {
  const on = useToday((s) => s.ids.includes(id));
  const toggle = useToday((s) => s.toggle);
  return (
    <Button
      size="sm"
      aria-pressed={on}
      className={on ? 'border-primary! bg-selected! text-selected-ink!' : ''}
      icon={<Sun className="size-4" />}
      onClick={() => void toggle(id, !on)}
    >
      Today
    </Button>
  );
}

/** Nút × bỏ một mục khỏi Today, dùng ở view Today và cột Today của Kanban. */
export function RemoveToday({ id, name }: { id: string; name: string }) {
  const toggle = useToday((s) => s.toggle);
  return (
    <Button variant="icon" size="sm" aria-label={`Bỏ khỏi Today: ${name}`} onClick={() => void toggle(id, false)}>
      <X className="size-4" aria-hidden />
    </Button>
  );
}
