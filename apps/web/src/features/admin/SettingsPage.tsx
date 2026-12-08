import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from './api';

export function SettingsPage() {
  const queryClient = useQueryClient();

  // Social settings
  const { data: socialSettings, isLoading: loadingSocial } = useQuery({
    queryKey: ['social-settings'],
    queryFn: adminApi.getSocialSettings,
  });
  const [socialForm, setSocialForm] = useState({
    META_APP_ID: '', META_APP_SECRET: '', TIKTOK_CLIENT_KEY: '', TIKTOK_CLIENT_SECRET: '', ENABLE_MOCK_SOCIAL_APIS: 'true',
  });
  useEffect(() => { if (socialSettings) setSocialForm(socialSettings); }, [socialSettings]);
  const socialMut = useMutation({
    mutationFn: adminApi.updateSocialSettings,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['social-settings'] }),
  });

  // Storage settings
  const { data: storageSettings, isLoading: loadingStorage } = useQuery({
    queryKey: ['storage-settings'],
    queryFn: adminApi.getStorageSettings,
  });
  const [storageForm, setStorageForm] = useState({
    GDRIVE_CLIENT_EMAIL: '', GDRIVE_PRIVATE_KEY: '', GDRIVE_ROOT_FOLDER_ID: '',
  });
  useEffect(() => { if (storageSettings) setStorageForm(storageSettings); }, [storageSettings]);
  const storageMut = useMutation({
    mutationFn: adminApi.updateStorageSettings,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['storage-settings'] }),
  });

  if (loadingSocial || loadingStorage) {
    return (
      <div className="flex justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Manage platform API keys and integrations</p>
      </div>

      {/* Social Settings */}
      <form onSubmit={(e) => { e.preventDefault(); socialMut.mutate(socialForm); }} className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <span className="material-symbols-outlined text-[22px] text-blue-600">campaign</span>
          Social Media APIs
        </h2>

        {/* Mock toggle */}
        <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <div>
            <div className="text-sm font-semibold text-amber-800">Mock Social APIs</div>
            <div className="text-xs text-amber-600 mt-0.5">When enabled, posts are simulated without calling real APIs</div>
          </div>
          <button
            type="button"
            onClick={() => setSocialForm({ ...socialForm, ENABLE_MOCK_SOCIAL_APIS: socialForm.ENABLE_MOCK_SOCIAL_APIS === 'true' ? 'false' : 'true' })}
            className={`relative w-12 h-6 rounded-full transition-colors ${socialForm.ENABLE_MOCK_SOCIAL_APIS === 'true' ? 'bg-amber-500' : 'bg-slate-300'}`}
          >
            <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${socialForm.ENABLE_MOCK_SOCIAL_APIS === 'true' ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>

        {/* Meta */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-blue-600">menu_book</span>
            Meta (Facebook and Instagram)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SettingsInput label="App ID" value={socialForm.META_APP_ID} onChange={(v) => setSocialForm({ ...socialForm, META_APP_ID: v })} placeholder="Enter Meta App ID" />
            <SettingsInput label="App Secret" value={socialForm.META_APP_SECRET} onChange={(v) => setSocialForm({ ...socialForm, META_APP_SECRET: v })} placeholder="Enter Meta App Secret" secret />
          </div>
        </div>

        {/* TikTok */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px] text-slate-700">music_note</span>
            TikTok
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SettingsInput label="Client Key" value={socialForm.TIKTOK_CLIENT_KEY} onChange={(v) => setSocialForm({ ...socialForm, TIKTOK_CLIENT_KEY: v })} placeholder="Enter TikTok Client Key" />
            <SettingsInput label="Client Secret" value={socialForm.TIKTOK_CLIENT_SECRET} onChange={(v) => setSocialForm({ ...socialForm, TIKTOK_CLIENT_SECRET: v })} placeholder="Enter TikTok Client Secret" secret />
          </div>
        </div>

        <SaveButton mutation={socialMut} />
      </form>

      {/* Storage / Google Drive Settings */}
      <form onSubmit={(e) => { e.preventDefault(); storageMut.mutate(storageForm); }} className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm space-y-6">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <span className="material-symbols-outlined text-[22px] text-emerald-600">cloud</span>
          Google Drive Storage
        </h2>
        <p className="text-sm text-slate-500 -mt-4">
          Connect a Google Cloud service account to access Boundless Tech's shared Drive.
          Create a service account in the Google Cloud Console, download the JSON key, and paste the values below.
          Share your target Drive folder with the service account email.
        </p>

        <div className="space-y-4">
          <SettingsInput
            label="Service Account Email"
            value={storageForm.GDRIVE_CLIENT_EMAIL}
            onChange={(v) => setStorageForm({ ...storageForm, GDRIVE_CLIENT_EMAIL: v })}
            placeholder="e.g. boundless-hub@project.iam.gserviceaccount.com"
          />
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Private Key</label>
            <textarea
              value={storageForm.GDRIVE_PRIVATE_KEY}
              onChange={(e) => setStorageForm({ ...storageForm, GDRIVE_PRIVATE_KEY: e.target.value })}
              placeholder="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----"
              rows={4}
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 font-mono text-xs resize-none"
            />
          </div>
          <SettingsInput
            label="Root Folder ID"
            value={storageForm.GDRIVE_ROOT_FOLDER_ID}
            onChange={(v) => setStorageForm({ ...storageForm, GDRIVE_ROOT_FOLDER_ID: v })}
            placeholder="e.g. 1AbC_dEfGhIjKlMnOpQrStUv (from the folder URL)"
          />
        </div>

        <SaveButton mutation={storageMut} />
      </form>
    </div>
  );
}

function SettingsInput({ label, value, onChange, placeholder, secret }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; secret?: boolean;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={secret ? 'password' : 'text'}
        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
      />
    </div>
  );
}

function SaveButton({ mutation }: { mutation: { isPending: boolean; isSuccess: boolean; error: Error | null } }) {
  return (
    <div className="flex items-center gap-4">
      <button
        type="submit"
        disabled={mutation.isPending}
        className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-60"
      >
        {mutation.isPending ? 'Saving...' : 'Save'}
      </button>
      {mutation.isSuccess && (
        <span className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          Saved
        </span>
      )}
      {mutation.error && <span className="text-red-500 text-sm">{mutation.error.message}</span>}
    </div>
  );
}
