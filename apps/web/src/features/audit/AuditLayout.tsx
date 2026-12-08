import { Routes, Route } from 'react-router-dom';
import { AuditLogPage } from './AuditLogPage';

export function AuditLayout() {
  return (
    <Routes>
      <Route index element={<AuditLogPage />} />
    </Routes>
  );
}
