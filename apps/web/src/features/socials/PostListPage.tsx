import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { socialsApi, type SocialPost } from './api';
import { PlatformIcon } from '@/shared/PlatformIcon';

const STATUS_STYLES: Record<string, string> = {
  DRAFT: 'text-slate-600 bg-slate-100 border-slate-200',
  QUEUED: 'text-blue-600 bg-blue-50 border-blue-200',
  PUBLISHING: 'text-amber-600 bg-amber-50 border-amber-200',
  PUBLISHED: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  FAILED: 'text-red-600 bg-red-50 border-red-200',
};

export function PostListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['social-posts'],
    queryFn: socialsApi.listPosts,
    refetchInterval: 5000,
  });

  const deleteMut = useMutation({
    mutationFn: socialsApi.deletePost,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['social-posts'] }),
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Socials Publisher</h1>
          <p className="text-sm text-slate-500 mt-1">Compose and publish across TikTok, Instagram, and Facebook</p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/socials/accounts"
            className="flex items-center gap-2 px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
            Accounts
          </Link>
          <button
            onClick={() => navigate('/socials/create')}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            New Post
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg border border-slate-200">
          <span className="material-symbols-outlined text-slate-300 text-[48px]">campaign</span>
          <p className="text-slate-500 mt-3">No posts yet. Create your first post!</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {posts.map((post) => (
            <PostRow
              key={post.id}
              post={post}
              onDelete={() => {
                if (confirm('Delete this post?')) deleteMut.mutate(post.id);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PostRow({ post, onDelete }: { post: SocialPost; onDelete: () => void }) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex flex-wrap justify-between gap-4">
        <div className="flex-1 min-w-[200px]">
          <div className="flex items-center gap-2 mb-2">
            <span className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full border ${STATUS_STYLES[post.status] || STATUS_STYLES.DRAFT}`}>
              {post.status}
            </span>
            <div className="flex gap-1">
              {post.targets.map((t) => (
                <span key={t.id} title={`${t.platform}: ${t.status}`}>
                  <PlatformIcon platform={t.platform} className="text-[16px] text-slate-500" />
                </span>
              ))}
            </div>
          </div>
          <p className="text-sm text-slate-900 line-clamp-2">{post.caption}</p>
          <div className="text-xs text-slate-400 mt-2">
            {post.createdBy && `${post.createdBy.name} ${post.createdBy.surname} · `}
            {new Date(post.createdAt).toLocaleString('en-ZA')}
            {post.mediaUrls.length > 0 && ` · ${post.mediaUrls.length} media`}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to={`/socials/posts/${post.id}`}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-700"
          >
            <span className="material-symbols-outlined text-[16px]">visibility</span>
            Details
          </Link>
          <button
            onClick={onDelete}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-red-300 rounded-lg hover:bg-red-50 transition-colors text-red-600"
          >
            <span className="material-symbols-outlined text-[16px]">delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
