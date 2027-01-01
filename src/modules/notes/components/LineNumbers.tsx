/** Cột số dòng bên trái vùng gõ: đặt mỗi số ngang tầm dòng của nó, đo lại khi nội dung hoặc bề rộng đổi. */
import type { Editor } from '@tiptap/core';
import { useEffect, useRef, useState } from 'react';
import { toCssPx } from '../../../shared/lib/display';
import { lineStarts } from './lines';

/** Giữa chiều cao của dòng bắt đầu tại `pos`, theo tọa độ màn hình. */
function middle(editor: Editor, pos: number): number {
  try {
    const node = editor.view.nodeDOM(pos);
    // Khối biểu đồ cao: số của nó nằm ngang đầu khung.
    const head = node instanceof HTMLElement ? node.querySelector('[data-diagram-head]') : null;
    const block = node instanceof HTMLHRElement ? node : head;
    const box = block ? block.getBoundingClientRect() : editor.view.coordsAtPos(pos, 1);
    return (box.top + box.bottom) / 2;
  } catch {
    // Môi trường không dàn trang (test), hoặc trình soạn chưa gắn vào trang: lượt đo sau sẽ đúng.
    return 0;
  }
}

export function LineNumbers({ editor }: { editor: Editor }) {
  const gutter = useRef<HTMLDivElement>(null);
  const [tops, setTops] = useState<number[]>([]);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const base = gutter.current?.getBoundingClientRect().top ?? 0;
      setTops(lineStarts(editor.state.doc).map((pos) => toCssPx(middle(editor, pos) - base)));
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    later();
    editor.on('update', later);
    // Đổi bề rộng cột, toàn màn hình, tải font: chữ xuống dòng khác đi.
    const resized = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    resized?.observe(editor.view.dom);
    return () => {
      cancelAnimationFrame(frame);
      editor.off('update', later);
      resized?.disconnect();
    };
  }, [editor]);

  return (
    <div
      ref={gutter}
      aria-hidden="true"
      data-line-numbers
      className="relative w-11 shrink-0 overflow-hidden border-r border-line bg-bar text-xs text-secondary tabular-nums select-none sm:rounded-l-[7px]"
    >
      {tops.map((top, index) => (
        <span key={index} className="absolute right-2 -translate-y-1/2" style={{ top }}>
          {index + 1}
        </span>
      ))}
    </div>
  );
}
