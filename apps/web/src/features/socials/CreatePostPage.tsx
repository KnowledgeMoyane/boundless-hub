import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { socialsApi } from './api';
import { PlatformIcon, platformLabel } from '@/shared/PlatformIcon';

const PLATFORMS = [
  { value: 'TIKTOK' as const, label: 'TikTok' },
  { value: 'INSTAGRAM' as const, label: 'Instagram' },
  { value: 'FACEBOOK' as const, label: 'Facebook' },
];

interface MediaFile {
  file: File;
  previewUrl: string;
  type: 'image' | 'video';
}

export function CreatePostPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [caption, setCaption] = useState('');
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [error, setError] = useState('');

  const { data: accounts = [] } = useQuery({
    queryKey: ['social-accounts'],
    queryFn: socialsApi.listAccounts,
  });

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  const mutation = useMutation({
    mutationFn: async () => {
      if (!caption.trim()) throw new Error('Caption is required');
      if (mediaFiles.length === 0) throw new Error('At least one media file is required');
      if (selectedPlatforms.length === 0) throw new Error('Select at least one platform');

      // Upload each file to the API and get public URLs
      setUploading(true);
      const mediaUrls: string[] = [];
      for (let i = 0; i < mediaFiles.length; i++) {
        setUploadProgress(`Uploading file ${i + 1} of ${mediaFiles.length}...`);
        const result = await socialsApi.uploadMedia(mediaFiles[i].file);
        mediaUrls.push(result.filePath);
      }
      setUploadProgress('Creating post...');
      setUploading(false);

      return socialsApi.createPost({
        caption,
        mediaUrls,
        platforms: selectedPlatforms,
      });
    },
    onSuccess: () => navigate('/socials'),
    onError: (e: Error) => { setError(e.message); setUploading(false); setUploadProgress(''); },
  });

  const togglePlatform = (platform: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform],
    );
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newFiles: MediaFile[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) continue;

      newFiles.push({
        file,
        previewUrl: URL.createObjectURL(file),
        type: isVideo ? 'video' : 'image',
      });
    }

    setMediaFiles((prev) => [...prev, ...newFiles]);
    // Reset input so the same file can be selected again
    e.target.value = '';
  };

  const removeMedia = (index: number) => {
    setMediaFiles((prev) => {
      const removed = prev[index];
      URL.revokeObjectURL(removed.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate('/socials')}
          className="flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900 transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          Back
        </button>
      </div>

      <div className="bg-white rounded-lg border border-slate-200 p-6 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900 mb-6">Create Post</h1>

        <div className="space-y-6">
          {/* Platforms */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-3">Select Platforms</label>
            <div className="flex gap-3">
              {PLATFORMS.map((p) => {
                const isSelected = selectedPlatforms.includes(p.value);
                const hasAccount = accounts.some((a) => a.platform === p.value);
                return (
                  <button
                    key={p.value}
                    type="button"
                    onClick={() => togglePlatform(p.value)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-lg border-2 transition-all text-sm font-medium ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <PlatformIcon platform={p.value} className="text-[18px]" />
                    <span>{p.label}</span>
                    {!hasAccount && <span className="text-[10px] text-amber-500 font-semibold">(no account)</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Caption */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-1.5">Caption</label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={5}
              className="w-full px-4 py-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20 resize-none"
              placeholder="Write your post caption..."
            />
            <div className="text-xs text-slate-400 mt-1 text-right">{caption.length} / 5000</div>
          </div>

          {/* Media Upload */}
          <div>
            <label className="block text-sm font-semibold text-slate-800 mb-3">Media</label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />

            {/* Preview Grid */}
            {mediaFiles.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                {mediaFiles.map((media, index) => (
                  <div key={index} className="relative group rounded-lg overflow-hidden border border-slate-200 bg-slate-50 aspect-square">
                    {media.type === 'image' ? (
                      <img
                        src={media.previewUrl}
                        alt={`Upload ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <video
                        src={media.previewUrl}
                        className="w-full h-full object-cover"
                        controls
                        muted
                      />
                    )}

                    {/* Type badge */}
                    <div className="absolute top-2 left-2 bg-slate-900/70 text-white text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded">
                      {media.type}
                    </div>

                    {/* File name */}
                    <div className="absolute bottom-0 inset-x-0 bg-slate-900/70 px-2 py-1">
                      <span className="text-white text-[10px] truncate block">{media.file.name}</span>
                      <span className="text-slate-300 text-[10px]">{(media.file.size / (1024 * 1024)).toFixed(1)} MB</span>
                    </div>

                    {/* Remove button */}
                    <button
                      type="button"
                      onClick={() => removeMedia(index)}
                      className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                    >
                      <span className="material-symbols-outlined text-[14px]">close</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Upload button */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-slate-300 rounded-lg hover:border-blue-400 hover:bg-blue-50/50 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[32px] text-slate-400">cloud_upload</span>
              <span className="text-sm text-slate-600 font-medium">Click to upload images or videos</span>
              <span className="text-xs text-slate-400">Supports JPG, PNG, MP4, MOV</span>
            </button>
          </div>

          {error && <p className="text-red-500 text-sm font-medium">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || uploading}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-60"
            >
              {uploading ? uploadProgress : mutation.isPending ? 'Publishing...' : 'Publish Post'}
            </button>
            <button
              type="button"
              onClick={() => navigate('/socials')}
              className="px-6 py-2.5 bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
