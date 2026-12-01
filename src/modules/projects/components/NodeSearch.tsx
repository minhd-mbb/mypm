import { useId, useState, type KeyboardEvent } from 'react';
import { searchNodes } from '../domain/search';
import type { Tree } from '../domain/tree';
import { TypeBadge } from './common';

/** Ô tìm node theo tên: gõ để xem kết quả, bấm hoặc dùng mũi tên và Enter để chọn. */
export function NodeSearch({ tree, ids, onPick }: { tree: Tree; ids: readonly string[]; onPick: (id: string) => void }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const shown = open && query.trim() !== '';
  const results = shown ? searchNodes(tree, ids, query) : [];
  const current = Math.min(active, results.length - 1);

  const pick = (id: string) => {
    setOpen(false);
    onPick(id);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (!shown) return;
    if (event.key === 'Escape') {
      // Chỉ đóng kết quả, không thoát toàn màn hình.
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive(Math.max(0, Math.min(results.length - 1, current + step)));
    } else if (event.key === 'Enter' && results[current]) {
      event.preventDefault();
      pick(results[current].id);
    }
  };

  return (
    <div className="relative">
      <input
        type="search"
        role="combobox"
        aria-label="Tìm node"
        aria-expanded={results.length > 0}
        aria-controls={listId}
        aria-activedescendant={results[current] ? `${listId}-${current}` : undefined}
        placeholder="Tìm node"
        className="field w-44 max-md:text-base"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {shown && (
        <div
          className="absolute top-full left-0 z-50 mt-1 max-h-80 w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-lg border border-line bg-surface py-1 shadow-2xl"
          // Giữ focus ở ô nhập để bấm kết quả không làm đóng danh sách trước.
          onMouseDown={(e) => e.preventDefault()}
        >
          <ul id={listId} role="listbox" aria-label="Kết quả tìm">
            {results.map((node, i) => (
              <li
                key={node.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === current}
                className="flex cursor-pointer items-center gap-1.5 px-2 py-1.5 text-sm aria-selected:bg-selected aria-selected:text-selected-ink pointer-coarse:min-h-11"
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(node.id)}
              >
                <TypeBadge type={node.type} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{node.name}</span>
                  {node.parentId && (
                    <span className="block truncate text-xs text-secondary">{tree.byId[node.parentId].name}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {results.length === 0 && <p className="px-2 py-1.5 text-sm text-secondary">Không tìm thấy</p>}
        </div>
      )}
    </div>
  );
}
