import { Navigate, Route, Routes, useParams } from 'react-router';
import { NotFoundPage } from '../../../shared/layout/NotFoundPage';
import { UserList } from './UserList';
import { UserPage } from './UserPage';

function ToInfo() {
  return <Navigate to={`/settings/users/${useParams().id}/info`} replace />;
}

export default function UsersRoutes() {
  return (
    <Routes>
      <Route index element={<UserList />} />
      <Route path="new" element={<UserPage key="new" />} />
      <Route path=":id" element={<ToInfo />} />
      <Route path=":id/:tab" element={<UserPage key="edit" />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
