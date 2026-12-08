import { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { storageApi, type DriveFile } from './api';

function formatBytes(bytes: number): string {
  if (bytes === 0) return '--';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function mimeIcon(mimeType: string): string {
  if (mimeType.includes('folder')) return 'folder';
  if (mimeType.includes('image')) return 'image';
  if (mimeType.includes('video')) return 'movie';
  if (mimeType.includes('audio')) return 'audio_file';
  if (mimeType.includes('pdf')) return 'picture_as_pdf';
  if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'table_chart';
  if (mimeType.includes('document') || mimeType.includes('word')) return 'article';
  if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return 'slideshow';
  if (mimeType.includes('zip') || mimeType.includes('archive') || mimeType.includes('compressed')) return 'folder_zip';
  return 'description';
}

function mimeIconColor(mimeType: string): string {
  if (mimeType.includes('folder')) return 'text-amber-500';
  if (mimeType.includes('image')) return 'text-pink-500';
  if (mimeType.includes('video')) return 'text-purple-500';
  if (mimeType.includes('pdf')) return 'text-red-500';
  if (mimeType.includes('spreadsheet')) return 'text-emerald-600';
  if (mimeType.includes('document')) return 'text-blue-600';
  if (mimeType.includes('presentation')) return 'text-orange-500';
  return 'text-slate-400';
}

function isImage(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

function isVideo(mimeType: string): boolean {
  return mimeType.startsWith('video/');
}

function isPreviewable(mimeType: string): boolean {
  return isImage(mimeType) || isVideo(mimeType);
}

// Hook to load an image/video thumbnail as a blob URL
function useThumbnail(file: DriveFile) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isImage(file.mimeType)) return;
    let revoked = false;
    storageApi.getPreviewBlob(file.id).then((blob) => {
      if (revoked) return;
      setUrl(URL.createObjectURL(blob));
    }).catch(() => {});
    return () => { revoked = true; if (url) URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id, file.mimeType]);

  return url;
}

// Thumbnail card for grid view
function ImageCard({ file, onPreview, onDownload, onRename, onDelete }: {
  file: DriveFile;
  onPreview: () => void;
  onDownload: () => void;
  onRename: () => void;
  onDelete: () => void;
}) {
  const thumbUrl = useThumbnail(file);

  return (
    <div className="group bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden hover:shadow-md hover:border-slate-300 transition-all">
      {/* Thumbnail */}
      <button
        onClick={onPreview}
        className="relative w-full aspect-square bg-slate-100 overflow-hidden cursor-pointer"
      >
        {thumbUrl ? (
          <img src={thumbUrl} alt={file.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="material-symbols-outlined text-[48px] text-pink-300">image</span>
          </div>
        )}
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
          <span className="material-symbols-outlined text-[36px] text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg">
            zoom_in
          </span>
        </div>
      </button>
      {/* Info */}
      <div className="p-3">
        <p className="text-sm font-medium text-slate-900 truncate" title={file.name}>{file.name}</p>
        <p className="text-xs text-slate-400 mt-0.5">{formatBytes(file.size)}</p>
      </div>
      {/* Actions */}
      <div className="flex border-t border-slate-100 divide-x divide-slate-100 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={onDownload} className="flex-1 py-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Download">
          <span className="material-symbols-outlined text-[16px]">download</span>
        </button>
        <button onClick={onRename} className="flex-1 py-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Rename">
          <span className="material-symbols-outlined text-[16px]">edit</span>
        </button>
        <button onClick={onDelete} className="flex-1 py-2 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete">
          <span className="material-symbols-outlined text-[16px]">delete</span>
        </button>
      </div>
    </div>
  );
}

// Lightbox preview modal
function PreviewModal({ file, files, onClose, onNavigate }: {
  file: DriveFile;
  files: DriveFile[];
  onClose: () => void;
  onNavigate: (file: DriveFile) => void;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const previewableFiles = files.filter((f) => isPreviewable(f.mimeType));
  const currentIndex = previewableFiles.findIndex((f) => f.id === file.id);

  useEffect(() => {
    setLoading(true);
    setBlobUrl(null);
    let revoked = false;
    storageApi.getPreviewBlob(file.id).then((blob) => {
      if (revoked) return;
      setBlobUrl(URL.createObjectURL(blob));
      setLoading(false);
    }).catch(() => setLoading(false));
    return () => { revoked = true; if (blobUrl) URL.revokeObjectURL(blobUrl); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file.id]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && currentIndex > 0) onNavigate(previewableFiles[currentIndex - 1]);
      if (e.key === 'ArrowRight' && currentIndex < previewableFiles.length - 1) onNavigate(previewableFiles[currentIndex + 1]);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIndex, previewableFiles, onClose, onNavigate]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      {/* Content */}
      <div className="relative z-10 max-w-[90vw] max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute -top-2 -right-2 z-20 w-10 h-10 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
        >
          <span className="material-symbols-outlined text-[22px]">close</span>
        </button>

        {/* Nav arrows */}
        {currentIndex > 0 && (
          <button
            onClick={() => onNavigate(previewableFiles[currentIndex - 1])}
            className="absolute left-[-60px] top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
          >
            <span className="material-symbols-outlined text-[28px]">chevron_left</span>
          </button>
        )}
        {currentIndex < previewableFiles.length - 1 && (
          <button
            onClick={() => onNavigate(previewableFiles[currentIndex + 1])}
            className="absolute right-[-60px] top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors"
          >
            <span className="material-symbols-outlined text-[28px]">chevron_right</span>
          </button>
        )}

        {/* Image / Video */}
        {loading ? (
          <div className="w-64 h-64 flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-white" />
          </div>
        ) : blobUrl ? (
          isVideo(file.mimeType) ? (
            <video src={blobUrl} controls autoPlay className="max-w-[85vw] max-h-[80vh] rounded-lg shadow-2xl" />
          ) : (
            <img src={blobUrl} alt={file.name} className="max-w-[85vw] max-h-[80vh] rounded-lg shadow-2xl object-contain" />
          )
        ) : (
          <div className="w-64 h-64 flex items-center justify-center text-white/60">
            <span className="material-symbols-outlined text-[64px]">broken_image</span>
          </div>
        )}

        {/* File info bar */}
        <div className="mt-4 flex items-center gap-4 text-white/80 text-sm">
          <span className="font-medium text-white">{file.name}</span>
          <span>{formatBytes(file.size)}</span>
          {previewableFiles.length > 1 && (
            <span className="text-white/50">{currentIndex + 1} / {previewableFiles.length}</span>
          )}
        </div>
      </div>
    </div>
  );
}

// Rename inline dialog
function RenameDialog({ currentName, onConfirm, onCancel }: {
  currentName: string;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(currentName);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onCancel}>
      <div className="absolute inset-0 bg-black/40" />
      <div className="relative z-10 bg-white rounded-xl shadow-xl p-6 w-full max-w-md mx-4" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-lg font-bold text-slate-900 mb-4">Rename</h3>
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && value.trim()) onConfirm(value.trim()); if (e.key === 'Escape') onCancel(); }}
          className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
        />
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onCancel} className="px-4 py-2 text-sm text-slate-600 hover:text-slate-800">Cancel</button>
          <button
            onClick={() => { if (value.trim()) onConfirm(value.trim()); }}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors"
          >
            Rename
          </button>
        </div>
      </div>
    </div>
  );
}

export function FileBrowserPage() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [folderStack, setFolderStack] = useState<{ id: string; name: string }[]>([]);
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewFile, setPreviewFile] = useState<DriveFile | null>(null);
  const [renameFile, setRenameFile] = useState<DriveFile | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const currentFolderId = folderStack.length > 0 ? folderStack[folderStack.length - 1].id : undefined;

  const { data: files = [], isLoading, error } = useQuery({
    queryKey: ['storage-files', currentFolderId],
    queryFn: () => storageApi.listFiles(currentFolderId),
  });

  const createFolderMut = useMutation({
    mutationFn: (name: string) => storageApi.createFolder(name, currentFolderId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storage-files', currentFolderId] });
      setShowNewFolder(false);
      setNewFolderName('');
    },
  });

  const renameMut = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => storageApi.renameFile(id, name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['storage-files', currentFolderId] });
      setRenameFile(null);
    },
  });

  const deleteMut = useMutation({
    mutationFn: storageApi.deleteFile,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['storage-files', currentFolderId] }),
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadFiles = e.target.files;
    if (!uploadFiles) return;
    setUploading(true);
    for (let i = 0; i < uploadFiles.length; i++) {
      await storageApi.uploadFile(uploadFiles[i], currentFolderId);
    }
    setUploading(false);
    queryClient.invalidateQueries({ queryKey: ['storage-files', currentFolderId] });
    e.target.value = '';
  };

  const handleDownload = async (file: DriveFile) => {
    try {
      const { blob, name } = await storageApi.downloadFile(file.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Download failed. Please try again.');
    }
  };

  const handleDelete = (file: DriveFile) => {
    if (confirm(`Delete "${file.name}"?`)) deleteMut.mutate(file.id);
  };

  const openFolder = (file: DriveFile) => {
    setFolderStack([...folderStack, { id: file.id, name: file.name }]);
  };

  const goToRoot = () => setFolderStack([]);
  const goToFolder = (index: number) => setFolderStack(folderStack.slice(0, index + 1));

  // Split files into folders, images, and other files
  const folders = files.filter((f) => f.isFolder);
  const imageFiles = files.filter((f) => !f.isFolder && isPreviewable(f.mimeType));
  const otherFiles = files.filter((f) => !f.isFolder && !isPreviewable(f.mimeType));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Storage</h1>
          <p className="text-sm text-slate-500 mt-1">Browse and manage files on Boundless Tech Google Drive</p>
        </div>
        <div className="flex gap-2">
          {/* View toggle */}
          <div className="flex border border-slate-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`px-3 py-2.5 text-sm transition-colors ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
              title="Grid view"
            >
              <span className="material-symbols-outlined text-[18px]">grid_view</span>
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-2.5 text-sm transition-colors ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-slate-50'}`}
              title="List view"
            >
              <span className="material-symbols-outlined text-[18px]">view_list</span>
            </button>
          </div>
          <button
            onClick={() => setShowNewFolder(true)}
            className="flex items-center gap-2 px-4 py-2.5 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">create_new_folder</span>
            New Folder
          </button>
          <input ref={fileInputRef} type="file" multiple onChange={handleUpload} className="hidden" />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-60"
          >
            <span className={`material-symbols-outlined text-[18px] ${uploading ? 'animate-spin' : ''}`}>{uploading ? 'sync' : 'cloud_upload'}</span>
            {uploading ? 'Uploading...' : 'Upload Files'}
          </button>
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-1 text-sm flex-wrap">
        <button onClick={goToRoot} className={`hover:text-blue-600 transition-colors ${folderStack.length === 0 ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>
          <span className="material-symbols-outlined text-[18px] align-middle mr-1">home</span>
          Root
        </button>
        {folderStack.map((folder, i) => (
          <span key={folder.id} className="flex items-center gap-1">
            <span className="material-symbols-outlined text-slate-300 text-[16px]">chevron_right</span>
            <button
              onClick={() => goToFolder(i)}
              className={`hover:text-blue-600 transition-colors ${i === folderStack.length - 1 ? 'font-semibold text-slate-900' : 'text-slate-500'}`}
            >
              {folder.name}
            </button>
          </span>
        ))}
      </div>

      {/* New Folder Input */}
      {showNewFolder && (
        <div className="flex items-center gap-3 bg-white border border-blue-200 rounded-lg p-3">
          <span className="material-symbols-outlined text-amber-500 text-[22px]">folder</span>
          <input
            autoFocus
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && newFolderName.trim()) createFolderMut.mutate(newFolderName.trim()); }}
            placeholder="Folder name"
            className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
          />
          <button
            onClick={() => { if (newFolderName.trim()) createFolderMut.mutate(newFolderName.trim()); }}
            disabled={createFolderMut.isPending}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-60"
          >
            Create
          </button>
          <button onClick={() => { setShowNewFolder(false); setNewFolderName(''); }} className="px-3 py-2 text-sm text-slate-500 hover:text-slate-700">
            Cancel
          </button>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      ) : error ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm text-center py-16 px-6">
          <span className="material-symbols-outlined text-red-300 text-[48px]">cloud_off</span>
          <p className="text-red-500 mt-3 text-sm font-medium">{(error as Error).message}</p>
          <p className="text-slate-400 text-xs mt-1">Make sure Google Drive is configured in Settings.</p>
        </div>
      ) : files.length === 0 ? (
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm text-center py-16">
          <span className="material-symbols-outlined text-slate-300 text-[48px]">folder_open</span>
          <p className="text-slate-500 mt-3">This folder is empty.</p>
          <p className="text-xs text-slate-400 mt-1">Upload files or create a new folder to get started.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Folders — always shown as a row of cards */}
          {folders.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Folders</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {folders.map((folder) => (
                  <button
                    key={folder.id}
                    onClick={() => openFolder(folder)}
                    className="group bg-white rounded-lg border border-slate-200 p-4 hover:shadow-md hover:border-amber-300 transition-all text-left"
                  >
                    <span className="material-symbols-outlined text-[32px] text-amber-500 group-hover:text-amber-600 transition-colors">folder</span>
                    <p className="text-sm font-medium text-slate-900 mt-2 truncate" title={folder.name}>{folder.name}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Images — grid of thumbnails */}
          {imageFiles.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Images & Videos ({imageFiles.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {imageFiles.map((file) => (
                  <ImageCard
                    key={file.id}
                    file={file}
                    onPreview={() => setPreviewFile(file)}
                    onDownload={() => handleDownload(file)}
                    onRename={() => setRenameFile(file)}
                    onDelete={() => handleDelete(file)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Other files — table or compact grid */}
          {otherFiles.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                Files ({otherFiles.length})
              </h2>
              {viewMode === 'list' ? (
                <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-left">
                      <tr>
                        <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                        <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider w-28">Size</th>
                        <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider w-40">Modified</th>
                        <th className="px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider w-32">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {otherFiles.map((file) => (
                        <tr key={file.id} className="hover:bg-slate-50 transition-colors group">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <span className={`material-symbols-outlined text-[22px] ${mimeIconColor(file.mimeType)}`}>
                                {mimeIcon(file.mimeType)}
                              </span>
                              <span className="text-slate-900">{file.name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-slate-500 text-xs">{formatBytes(file.size)}</td>
                          <td className="px-5 py-3 text-slate-500 text-xs">
                            {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', year: 'numeric' }) : '--'}
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => handleDownload(file)} className="p-1.5 text-slate-400 hover:text-blue-600 rounded hover:bg-blue-50 transition-colors" title="Download">
                                <span className="material-symbols-outlined text-[18px]">download</span>
                              </button>
                              {file.webViewLink && (
                                <a href={file.webViewLink} target="_blank" rel="noreferrer" className="p-1.5 text-slate-400 hover:text-blue-600 rounded hover:bg-blue-50 transition-colors" title="Open in Drive">
                                  <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                                </a>
                              )}
                              <button onClick={() => setRenameFile(file)} className="p-1.5 text-slate-400 hover:text-blue-600 rounded hover:bg-blue-50 transition-colors" title="Rename">
                                <span className="material-symbols-outlined text-[18px]">edit</span>
                              </button>
                              <button onClick={() => handleDelete(file)} className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-red-50 transition-colors" title="Delete">
                                <span className="material-symbols-outlined text-[18px]">delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {otherFiles.map((file) => (
                    <div key={file.id} className="group bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden hover:shadow-md hover:border-slate-300 transition-all">
                      <div className="w-full aspect-square bg-slate-50 flex items-center justify-center">
                        <span className={`material-symbols-outlined text-[48px] ${mimeIconColor(file.mimeType)}`}>
                          {mimeIcon(file.mimeType)}
                        </span>
                      </div>
                      <div className="p-3">
                        <p className="text-sm font-medium text-slate-900 truncate" title={file.name}>{file.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{formatBytes(file.size)}</p>
                      </div>
                      <div className="flex border-t border-slate-100 divide-x divide-slate-100 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleDownload(file)} className="flex-1 py-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Download">
                          <span className="material-symbols-outlined text-[16px]">download</span>
                        </button>
                        <button onClick={() => setRenameFile(file)} className="flex-1 py-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors" title="Rename">
                          <span className="material-symbols-outlined text-[16px]">edit</span>
                        </button>
                        <button onClick={() => handleDelete(file)} className="flex-1 py-2 text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors" title="Delete">
                          <span className="material-symbols-outlined text-[16px]">delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Preview Lightbox */}
      {previewFile && (
        <PreviewModal
          file={previewFile}
          files={files}
          onClose={() => setPreviewFile(null)}
          onNavigate={(f) => setPreviewFile(f)}
        />
      )}

      {/* Rename Dialog */}
      {renameFile && (
        <RenameDialog
          currentName={renameFile.name}
          onConfirm={(name) => renameMut.mutate({ id: renameFile.id, name })}
          onCancel={() => setRenameFile(null)}
        />
      )}
    </div>
  );
}
