import { Navigate, Route, Routes } from 'react-router';
import { NotFoundPage } from '../../shared/layout/NotFoundPage';
import CheckInReportView from './views/CheckInReportView';

export default function ReportsModule() {
  return (
    <Routes>
      <Route index element={<Navigate to="checkin" replace />} />
      <Route path="checkin" element={<CheckInReportView />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
