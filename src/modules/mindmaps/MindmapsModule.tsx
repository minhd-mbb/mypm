import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, Route, Routes, useParams } from 'react-router';
import { ModuleFrame } from '../../shared/layout/ModuleFrame';
import { NotFoundPage } from '../../shared/layout/NotFoundPage';
import { Button } from '../../shared/ui/Button';
import { EmptyState } from '../../shared/ui/EmptyState';
import { CreateMapButton, MapList } from './components/MapList';
import { useMaps } from './store/maps';
import { MapView } from './views/MapView';

const TITLE = 'Free mindmap';

export default function MindmapsModule() {
  const loadList = useMaps((s) => s.loadList);
  useEffect(() => void loadList(), [loadList]);
  return (
    <Routes>
      <Route index element={<Home />} />
      <Route path=":id" element={<MapPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

function Frame({ heading = TITLE, children }: { heading?: string; children: ReactNode }) {
  return (
    <ModuleFrame
      title={TITLE}
      sidebarResizable
      sidebar={(onNavigate) => <MapList onNavigate={onNavigate} />}
      heading={<span className="truncate font-semibold">{heading}</span>}
    >
      {children}
    </ModuleFrame>
  );
}

const loading = <EmptyState tone="loading" title="Đang tải…" />;
const failed = (retry: () => void) => (
  <EmptyState
    tone="error"
    title="Không tải được"
    description="Kiểm tra kết nối rồi thử lại."
    action={<Button onClick={retry}>Thử lại</Button>}
  />
);

/** `/mindmaps`: mở bản vẽ sửa gần nhất. */
function Home() {
  const { list, listState, loadList } = useMaps();
  if (listState === 'ready' && list.length > 0) return <Navigate to={`/mindmaps/${list[0].id}`} replace />;
  return (
    <Frame>
      {listState === 'loading' ? (
        loading
      ) : listState === 'error' ? (
        failed(() => void loadList())
      ) : (
        <EmptyState
          title="Chưa có bản vẽ nào"
          description="Tạo bản vẽ để ghi ý tưởng theo dạng sơ đồ cây, không gắn với công việc."
          action={<CreateMapButton />}
        />
      )}
    </Frame>
  );
}

function MapPage() {
  const { id = '' } = useParams();
  return <Loaded key={id} id={id} />;
}

function Loaded({ id }: { id: string }) {
  const doc = useMaps((s) => s.docs[id]);
  const open = useMaps((s) => s.open);
  const [state, setState] = useState<'ready' | 'missing' | 'error' | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => void open(id).then(setState), [id, open, attempt]);

  // Không có trên server, hoặc "Tải lại" thấy đã bị xóa ở nơi khác.
  if (state && state !== 'error' && !doc) return <NotFoundPage />;
  return (
    <Frame heading={doc?.name}>
      {doc ? <MapView id={id} doc={doc} /> : state === 'error' ? failed(() => setAttempt((n) => n + 1)) : loading}
    </Frame>
  );
}
