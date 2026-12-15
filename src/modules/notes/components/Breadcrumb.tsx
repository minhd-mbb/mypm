import { Fragment } from 'react';
import { pathTo } from '../domain/folders';
import type { Folder } from '../domain/types';

interface BreadcrumbProps {
  folders: Folder[];
  folderId: string | null;
  onOpen: (id: string | null) => void;
}

/** Đường dẫn phân cấp của folder đang xem, bấm được. */
export function Breadcrumb({ folders, folderId, onOpen }: BreadcrumbProps) {
  const path = [{ id: null as string | null, name: 'Notes' }, ...pathTo(folders, folderId)];
  return (
    <nav aria-label="Đường dẫn" className="flex min-w-0 flex-wrap items-center text-sm">
      {path.map((step, index) => (
        <Fragment key={step.id ?? 'root'}>
          {index > 0 && <span className="px-1 text-muted">/</span>}
          <button
            type="button"
            aria-current={index === path.length - 1 ? 'location' : undefined}
            className={`max-w-40 cursor-pointer truncate rounded-md px-1 py-0.5 hover:bg-hover focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-focus focus-visible:ring-offset-surface focus-visible:outline-none ${
              index === path.length - 1 ? 'font-semibold' : 'text-secondary'
            }`}
            onClick={() => onOpen(step.id)}
          >
            {step.name}
          </button>
        </Fragment>
      ))}
    </nav>
  );
}
