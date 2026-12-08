import { Routes, Route } from 'react-router-dom';
import { StaffManagementPage } from './StaffManagementPage';
import { SettingsPage } from './SettingsPage';

export function AdminLayout() {
  return (
    <Routes>
      <Route path="staff" element={<StaffManagementPage />} />
      <Route path="settings" element={<SettingsPage />} />
    </Routes>
  );
}
