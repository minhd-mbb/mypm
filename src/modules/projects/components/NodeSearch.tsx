import { SearchBox } from '../../../shared/mindmap/SearchBox';
import { searchNodes } from '../domain/search';
import type { Tree } from '../domain/tree';
import { TypeBadge } from './common';

/** Ô tìm node của Mindmap công việc. */
export function NodeSearch({ tree, ids, onPick }: { tree: Tree; ids: readonly string[]; onPick: (id: string) => void }) {
  return (
    <SearchBox
      onPick={onPick}
      search={(query) =>
        searchNodes(tree, ids, query).map((node) => ({
          id: node.id,
          name: node.name,
          detail: node.parentId ? tree.byId[node.parentId].name : undefined,
          badge: <TypeBadge type={node.type} />,
        }))
      }
    />
  );
}
