import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { socialsApi } from './api';
import { PlatformIcon, platformLabel } from '@/shared/PlatformIcon';

export function AccountsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [connecting, setConnecting] = useState(false);

  const connectedName = searchParams.get('account');
  const connectedPlatform = searchParams.get('connected');
  const oauthError = searchParams.get('error');

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['social-accounts'],
    queryFn: socialsApi.listAccounts,
  });

  const handleConnectFacebook = async () => {
    try {
      setConnecting(true);
      const { url } = await socialsApi.connectFacebook();
      window.location.href = url;
    } catch (err: any) {
      alert(err.response?.data?.message || err.message || 'Failed to initiate Facebook connection');
      setConnecting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/socials')}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Connected Accounts</h1>
          <p className="text-sm text-slate-500 mt-1">Manage your social media platform connections</p>
        </div>
        <button
          onClick={handleConnectFacebook}
          disabled={connecting}
          className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-60"
        >
          <span className="material-symbols-outlined text-[18px]">add_link</span>
          {connecting ? 'Connecting...' : 'Connect Facebook / Instagram'}
        </button>
      </div>

      {/* Success banner */}
      {connectedPlatform && connectedName && (
        <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
          <span className="material-symbols-outlined text-emerald-600 text-[22px]">check_circle</span>
          <div>
            <div className="text-sm font-semibold text-emerald-800">Account connected successfully</div>
            <div className="text-xs text-emerald-600 mt-0.5">{connectedName}</div>
          </div>
        </div>
      )}

      {/* Error banner */}
      {oauthError && (
        <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <span className="material-symbols-outlined text-red-500 text-[22px]">error</span>
          <div>
            <div className="text-sm font-semibold text-red-800">Connection failed</div>
            <div className="text-xs text-red-600 mt-0.5">{decodeURIComponent(oauthError)}</div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : accounts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-lg border border-slate-200">
          <span className="material-symbols-outlined text-slate-300 text-[48px]">link_off</span>
          <p className="text-slate-500 mt-3">No accounts connected yet.</p>
          <p className="text-xs text-slate-400 mt-1">
            Click "Connect Facebook / Instagram" above to link your Meta accounts.
            Make sure your Meta App ID and Secret are configured in Settings first.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {accounts.map((acc) => {
            const isExpiring = acc.tokenExpiresAt && new Date(acc.tokenExpiresAt) < new Date(Date.now() + 48 * 60 * 60 * 1000);
            return (
              <div key={acc.id} className="bg-white rounded-lg border border-slate-200 p-5 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-4">
                  <PlatformIcon platform={acc.platform} className="text-[28px] text-slate-600" />
                  <div>
                    <div className="text-sm font-bold text-slate-900">{acc.accountName}</div>
                    <div className="text-xs text-slate-500">{platformLabel(acc.platform)}</div>
                  </div>
                </div>
                <div className="text-right">
                  {acc.tokenExpiresAt ? (
                    <div className={`text-xs ${isExpiring ? 'text-amber-600 font-semibold' : 'text-slate-400'}`}>
                      Token expires: {new Date(acc.tokenExpiresAt).toLocaleDateString('en-ZA')}
                    </div>
                  ) : (
                    <div className="text-xs text-emerald-500 font-medium">Token does not expire</div>
                  )}
                  <div className="text-[10px] text-slate-400">Connected {new Date(acc.createdAt).toLocaleDateString('en-ZA')}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
