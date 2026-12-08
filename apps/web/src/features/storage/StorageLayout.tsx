import { Routes, Route } from 'react-router-dom';
import { FileBrowserPage } from './FileBrowserPage';

export function StorageLayout() {
  return (
    <Routes>
      <Route index element={<FileBrowserPage />} />
    </Routes>
  );
}
