import { Navigate, Route, Routes } from 'react-router';
import { NotFoundPage } from '../../shared/layout/NotFoundPage';
import CheckInReportView from './views/CheckInReportView';
import DueReportView from './views/DueReportView';

export default function ReportsModule() {
  return (
    <Routes>
      <Route index element={<Navigate to="due" replace />} />
      <Route path="due" element={<DueReportView />} />
      <Route path="checkin" element={<CheckInReportView />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
