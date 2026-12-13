import { useState } from 'react';
import { Dependency } from '../../../shared/ui/icons';
import { ToolbarButton } from '../../../shared/ui/ToolbarButton';
import { DependencyDialog } from './DependencyDialog';

/** Nút trên thanh công cụ của Danh sách, Gantt: mở popup nối phụ thuộc. */
export function DependencyButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ToolbarButton icon={<Dependency className="size-3.5" aria-hidden />} onClick={() => setOpen(true)}>
        Dependency
      </ToolbarButton>
      {open && <DependencyDialog onClose={() => setOpen(false)} />}
    </>
  );
}
