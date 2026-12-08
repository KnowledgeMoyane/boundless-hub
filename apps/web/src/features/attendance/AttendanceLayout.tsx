import { Routes, Route } from 'react-router-dom';
import { SessionListPage } from './SessionListPage';
import { SessionDetailPage } from './SessionDetailPage';
import { PublicRegisterPage } from './PublicRegisterPage';

export function AttendanceLayout() {
  return (
    <Routes>
      <Route index element={<SessionListPage />} />
      <Route path=":id" element={<SessionDetailPage />} />
      <Route path="register/:id" element={<PublicRegisterPage />} />
    </Routes>
  );
}
