import { Routes, Route } from 'react-router-dom';
import { PostListPage } from './PostListPage';
import { CreatePostPage } from './CreatePostPage';
import { PostDetailPage } from './PostDetailPage';
import { AccountsPage } from './AccountsPage';

export function SocialsLayout() {
  return (
    <Routes>
      <Route index element={<PostListPage />} />
      <Route path="create" element={<CreatePostPage />} />
      <Route path="posts/:id" element={<PostDetailPage />} />
      <Route path="accounts" element={<AccountsPage />} />
    </Routes>
  );
}
