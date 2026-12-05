import * as RadixToast from '@radix-ui/react-toast';
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { byPriority, floatMessage, useFloatMessages, type FloatItem, type FloatLocation } from '../lib/floatMessage';
import { frostProps } from '../lib/frosted';
import { Button } from './Button';

const HIGHLIGHT = {
  success: { Icon: CircleCheck, label: 'Thành công' },
  warning: { Icon: TriangleAlert, label: 'Cảnh báo' },
  error: { Icon: CircleAlert, label: 'Lỗi' },
  info: { Icon: Info, label: 'Thông tin' },
} as const;

const TOP = 'top-[calc(1rem+env(safe-area-inset-top))]';
/** Dưới đáy thì chừa thanh điều hướng của điện thoại và vùng an toàn. */
const PLACE: Record<FloatLocation, string> = {
  'top-right': `${TOP} right-4 items-end`,
  'bottom-right': 'bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 items-end sm:bottom-10',
  'top-center': `${TOP} left-1/2 -translate-x-1/2 items-center`,
};
const LOCATIONS = Object.keys(PLACE) as FloatLocation[];
/** F8 đã dành cho thanh Hoàn tác (`Toast`). */
const HOTKEY = ['altKey', 'KeyT'];

const NARROW = '(max-width: 639px)';
const subscribeNarrow = (changed: () => void) => {
  const query = window.matchMedia?.(NARROW);
  query?.addEventListener('change', changed);
  return () => query?.removeEventListener('change', changed);
};
const isNarrow = () => window.matchMedia?.(NARROW).matches ?? false;

function Message({ item, place, rank }: { item: FloatItem; place: FloatLocation; rank: number }) {
  const highlight = item.highlight ? HIGHLIGHT[item.highlight] : null;
  const frost = frostProps(item.frosted);
  return (
    <RadixToast.Root
      open={item.open}
      onOpenChange={(open) => !open && floatMessage.dismiss(item.id)}
      duration={item.timeout * 1000}
      type={item.highlight === 'error' ? 'foreground' : 'background'}
      data-float
      data-location={place}
      // Mỗi thông báo gắn vào vùng hiển thị lúc được tạo nên thứ tự DOM không theo `order`: xếp bằng CSS.
      style={{ ...frost.style, order: rank }}
      className={`float-message ${frost.className} ${item.highlight ? `float-${item.highlight}` : ''} pointer-events-auto flex w-fit max-w-full items-start gap-2 rounded-xl border bg-surface py-2 pr-2 pl-3 text-left text-ink shadow-2xl`}
    >
      {highlight && <highlight.Icon className="float-icon mt-2 size-4 shrink-0" aria-hidden />}
      <RadixToast.Description className="max-w-[100ch] min-w-0 py-1.5 text-sm break-words whitespace-pre-line">
        {highlight && <span className="sr-only">{highlight.label}: </span>}
        {item.content}
      </RadixToast.Description>
      {item.closeButton && (
        <RadixToast.Close asChild>
          <Button variant="icon" size="sm" aria-label="Đóng thông báo">
            <X className="size-4" />
          </Button>
        </RadixToast.Close>
      )}
    </RadixToast.Root>
  );
}

/** Vùng hiển thị float message, gắn một lần cho cả ứng dụng. Nằm trên hộp thoại và bảng trượt. */
export function FloatMessages() {
  const items = useFloatMessages((s) => s.items);
  // Màn hình hẹp không đủ chỗ cho hai chồng ở mép trên.
  const narrow = useSyncExternalStore(subscribeNarrow, isNarrow);
  const placeOf = (item: FloatItem) => (narrow && item.location === 'top-center' ? 'top-right' : item.location);
  return LOCATIONS.map((location) => {
    const here = items.filter((item) => placeOf(item) === location && !item.waiting).sort(byPriority);
    const rank = new Map(here.map((item, index) => [item.id, index]));
    return (
      <RadixToast.Provider key={location} label="Thông báo" swipeDirection={location === 'top-center' ? 'up' : 'right'}>
        {here.map((item) => (
          <Message key={`${item.id}:${item.revision}`} item={item} place={location} rank={rank.get(item.id)!} />
        ))}
        <RadixToast.Viewport
          hotkey={HOTKEY}
          label="Thông báo ({hotkey})"
          data-location={location}
          className={`pointer-events-none fixed z-[60] flex w-max max-w-[calc(100vw-2rem)] flex-col gap-2 outline-none ${PLACE[location]}`}
        />
      </RadixToast.Provider>
    );
  });
}
