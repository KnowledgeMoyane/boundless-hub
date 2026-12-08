import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { socialsApi } from './api';
import { PlatformIcon, platformLabel } from '@/shared/PlatformIcon';

const STATUS_STYLES: Record<string, string> = {
  PENDING: 'text-slate-600 bg-slate-100',
  PUBLISHING: 'text-amber-600 bg-amber-50',
  PUBLISHED: 'text-emerald-700 bg-emerald-50',
  FAILED: 'text-red-600 bg-red-50',
};

export function PostDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: post, isLoading } = useQuery({
    queryKey: ['social-post', id],
    queryFn: () => socialsApi.getPost(id!),
    enabled: !!id,
    refetchInterval: 5000,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!post) return <p className="text-center text-red-500 py-20">Post not found</p>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        onClick={() => navigate('/socials')}
        className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 transition-colors"
      >
        <span className="material-symbols-outlined text-[18px]">arrow_back</span>
        Back to Posts
      </button>

      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-3 mb-4">
          <h1 className="text-xl font-bold text-slate-900">Post Details</h1>
          <span className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${STATUS_STYLES[post.status] || 'bg-slate-100 text-slate-600'}`}>
            {post.status}
          </span>
        </div>

        <div className="bg-slate-50 rounded-lg p-4 mb-6">
          <p className="text-sm text-slate-900 whitespace-pre-wrap">{post.caption}</p>
        </div>

        <div className="text-xs text-slate-500 mb-6">
          Created by {post.createdBy?.name} {post.createdBy?.surname} · {new Date(post.createdAt).toLocaleString('en-ZA')}
          {post.mediaUrls.length > 0 && ` · ${post.mediaUrls.length} media file(s)`}
        </div>

        <h2 className="font-bold text-slate-900 mb-3">Platform Targets</h2>
        <div className="grid gap-3">
          {post.targets.map((t) => (
            <div key={t.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-center gap-3">
                <PlatformIcon platform={t.platform} className="text-[22px] text-slate-600" />
                <div>
                  <div className="text-sm font-medium text-slate-900">{platformLabel(t.platform)}</div>
                  {t.account && <div className="text-xs text-slate-500">{t.account.accountName}</div>}
                </div>
              </div>
              <div className="text-right">
                <span className={`text-[11px] font-semibold uppercase px-2 py-0.5 rounded-full ${STATUS_STYLES[t.status] || 'bg-slate-100'}`}>
                  {t.status}
                </span>
                {t.platformPostId && (
                  <div className="text-[10px] text-slate-400 mt-1 font-mono">{t.platformPostId}</div>
                )}
                {t.errorMessage && (
                  <div className="text-[10px] text-red-500 mt-1">{t.errorMessage}</div>
                )}
                {t.attempts > 0 && (
                  <div className="text-[10px] text-slate-400">Attempts: {t.attempts}/3</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
