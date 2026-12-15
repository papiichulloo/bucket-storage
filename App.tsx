import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  ChevronRight,
  FolderPlus,
  HardDrive,
  Layers,
  Menu,
  Plus,
  Search,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import type {
  BucketRecord,
  FileRecord,
  FolderRecord,
  SearchScope,
} from './types/storage';
import {
  buildBreadcrumbPath,
  computeBucketStats,
  getActivePathString,
  getFolderPathString,
  searchStorageItems,
  validateBucketName,
  validateFolderName,
} from './utils/storageLogic';
import {
  createBucketRecord,
  createFolderRecord,
  deleteBucketCascade,
  deleteFileRecord,
  deleteFolderCascade,
  getFileBlobById,
  loadAllStorageMetadata,
  loadCampusPresetData,
  uploadFilesToStorage,
} from './services/indexedDbStorage';
import { Sidebar } from './components/Sidebar';
import { FolderContents } from './components/FolderContents';
import {
  CreateBucketModal,
  CreateFolderModal,
  DeleteBucketModal,
  FilePreviewModal,
} from './components/Modals';

interface NoticeBanner {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [buckets, setBuckets] = useState<BucketRecord[]>([]);
  const [folders, setFolders] = useState<FolderRecord[]>([]);
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);

  const [activeBucketId, setActiveBucketId] = useState<string | null>(null);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<SearchScope>('bucket');

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCreateBucketOpen, setIsCreateBucketOpen] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [isDeleteBucketOpen, setIsDeleteBucketOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<FileRecord | null>(null);

  const [isLoadingPresets, setIsLoadingPresets] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [notice, setNotice] = useState<NoticeBanner | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    loadAllStorageMetadata()
      .then((data) => {
        if (!active) return;
        setBuckets(data.buckets);
        setFolders(data.folders);
        setFiles(data.files);
        if (data.buckets.length > 0) {
          setActiveBucketId(data.buckets[0].id);
        }
        setIsInitializing(false);
      })
      .catch(() => {
        if (!active) return;
        setNotice({
          type: 'error',
          message: 'Gagal memuat data penyimpanan lokal IndexedDB.',
        });
        setIsInitializing(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeBucket = useMemo(
    () => buckets.find((b) => b.id === activeBucketId) ?? null,
    [buckets, activeBucketId],
  );

  const bucketFolders = useMemo(
    () =>
      activeBucketId
        ? folders.filter((f) => f.bucketId === activeBucketId)
        : [],
    [folders, activeBucketId],
  );

  const breadcrumb = useMemo(
    () => buildBreadcrumbPath(bucketFolders, activeFolderId),
    [bucketFolders, activeFolderId],
  );

  const activePathString = useMemo(
    () => getActivePathString(activeBucket?.name, breadcrumb),
    [activeBucket?.name, breadcrumb],
  );

  const currentFolders = useMemo(
    () =>
      bucketFolders
        .filter((f) => f.parentId === activeFolderId)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [bucketFolders, activeFolderId],
  );

  const currentFiles = useMemo(
    () =>
      activeBucketId
        ? files
            .filter(
              (file) =>
                file.bucketId === activeBucketId &&
                file.folderId === activeFolderId,
            )
            .sort((a, b) => b.uploadedAt - a.uploadedAt)
        : [],
    [files, activeBucketId, activeFolderId],
  );

  const folderItemCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const f of bucketFolders) {
      if (f.parentId) {
        map[f.parentId] = (map[f.parentId] ?? 0) + 1;
      }
    }
    for (const file of files) {
      if (file.bucketId === activeBucketId && file.folderId) {
        map[file.folderId] = (map[file.folderId] ?? 0) + 1;
      }
    }
    return map;
  }, [bucketFolders, files, activeBucketId]);

  const stats = useMemo(
    () => computeBucketStats(buckets, folders, files),
    [buckets, folders, files],
  );

  const searchResults = useMemo(
    () =>
      searchStorageItems({
        query: searchQuery,
        scope: searchScope,
        activeBucketId,
        buckets,
        folders,
        files,
      }),
    [searchQuery, searchScope, activeBucketId, buckets, folders, files],
  );

  const previewLocationPath = useMemo(() => {
    if (!previewFile) return '';
    const bucket = buckets.find((b) => b.id === previewFile.bucketId);
    const folderPath = getFolderPathString(folders, previewFile.folderId);
    if (!bucket) return '';
    return folderPath ? `${bucket.name}/${folderPath}` : `${bucket.name}/`;
  }, [previewFile, buckets, folders]);

  const handleSelectBucket = useCallback((bucketId: string) => {
    setActiveBucketId(bucketId);
    setActiveFolderId(null);
    setNotice(null);
  }, []);

  const handleCreateBucket = useCallback(
    async (rawName: string): Promise<string | null> => {
      const validation = validateBucketName(
        rawName,
        buckets.map((b) => b.name),
      );
      if (!validation.valid) {
        return validation.error ?? 'Nama bucket tidak valid.';
      }
      try {
        const created = await createBucketRecord(validation.normalized);
        setBuckets((prev) => [...prev, created]);
        setActiveBucketId(created.id);
        setActiveFolderId(null);
        setNotice({
          type: 'success',
          message: `Bucket "${created.name}" berhasil dibuat.`,
        });
        return null;
      } catch {
        return 'Gagal menyimpan bucket ke IndexedDB.';
      }
    },
    [buckets],
  );

  const handleCreateFolder = useCallback(
    async (rawName: string): Promise<string | null> => {
      if (!activeBucketId) {
        return 'Pilih bucket terlebih dahulu.';
      }
      const siblingNames = currentFolders.map((f) => f.name);
      const validation = validateFolderName(rawName, siblingNames);
      if (!validation.valid) {
        return validation.error ?? 'Nama folder tidak valid.';
      }
      try {
        const created = await createFolderRecord(
          activeBucketId,
          activeFolderId,
          validation.normalized,
        );
        setFolders((prev) =>
          [...prev, created].sort((a, b) => a.name.localeCompare(b.name)),
        );
        setNotice({
          type: 'success',
          message: `Folder "${created.name}" berhasil dibuat.`,
        });
        return null;
      } catch {
        return 'Gagal menyimpan folder ke IndexedDB.';
      }
    },
    [activeBucketId, activeFolderId, currentFolders],
  );

  const handleDeleteBucket = useCallback(async () => {
    if (!activeBucket) return;
    const deletedId = activeBucket.id;
    const deletedName = activeBucket.name;
    await deleteBucketCascade(deletedId, folders, files);

    const remainingBuckets = buckets.filter((b) => b.id !== deletedId);
    setBuckets(remainingBuckets);
    setFolders((prev) => prev.filter((f) => f.bucketId !== deletedId));
    setFiles((prev) => prev.filter((f) => f.bucketId !== deletedId));
    setActiveBucketId(remainingBuckets[0]?.id ?? null);
    setActiveFolderId(null);
    setNotice({
      type: 'success',
      message: `Bucket "${deletedName}" beserta seluruh isinya telah dihapus.`,
    });
  }, [activeBucket, buckets, folders, files]);

  const handleLoadPresets = useCallback(async () => {
    setIsLoadingPresets(true);
    setNotice(null);
    try {
      const result = await loadCampusPresetData(buckets, folders);
      if (result.createdBuckets.length > 0) {
        setBuckets((prev) => [...prev, ...result.createdBuckets]);
      }
      if (result.createdFolders.length > 0) {
        setFolders((prev) =>
          [...prev, ...result.createdFolders].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
        );
      }
      if (!activeBucketId && result.primaryBucketId) {
        setActiveBucketId(result.primaryBucketId);
        setActiveFolderId(null);
      } else if (result.createdBuckets.length > 0 && result.primaryBucketId) {
        setActiveBucketId(result.primaryBucketId);
        setActiveFolderId(null);
      }
      setNotice({
        type: 'success',
        message:
          result.createdBuckets.length === 0 && result.createdFolders.length === 0
            ? 'Semua 5 bucket preset kampus sudah tersedia.'
            : 'Preset 5 bucket kampus dan struktur folder standarnya berhasil dimuat.',
      });
    } catch {
      setNotice({
        type: 'error',
        message: 'Gagal memuat preset bucket kampus.',
      });
    } finally {
      setIsLoadingPresets(false);
    }
  }, [buckets, folders, activeBucketId]);

  const processUploadFiles = useCallback(
    async (fileList: File[]) => {
      if (!activeBucketId || fileList.length === 0) return;
      setIsUploading(true);
      try {
        const { uploaded, rejected } = await uploadFilesToStorage(
          activeBucketId,
          activeFolderId,
          fileList,
        );
        if (uploaded.length > 0) {
          setFiles((prev) => [...uploaded, ...prev]);
        }
        if (rejected.length > 0 && uploaded.length === 0) {
          setNotice({
            type: 'error',
            message: `${rejected[0].name}: ${rejected[0].reason}`,
          });
        } else if (rejected.length > 0) {
          setNotice({
            type: 'error',
            message: `${uploaded.length} file berhasil diunggah, ${rejected.length} file ditolak (format harus PDF, DOCX, XLSX, JPG, atau PNG).`,
          });
        } else if (uploaded.length > 0) {
          setNotice({
            type: 'success',
            message: `${uploaded.length} file berhasil disimpan ke ${activePathString}`,
          });
        }
      } catch {
        setNotice({
          type: 'error',
          message: 'Terjadi kesalahan saat menyimpan file ke IndexedDB.',
        });
      } finally {
        setIsUploading(false);
      }
    },
    [activeBucketId, activeFolderId, activePathString],
  );

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (selected.length > 0) {
      void processUploadFiles(selected);
    }
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.contains(e.relatedTarget as Node)) {
      return;
    }
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const dropped = Array.from(e.dataTransfer.files);
    if (dropped.length > 0) {
      void processUploadFiles(dropped);
    }
  };

  const handleDownloadFile = useCallback(async (file: FileRecord) => {
    try {
      const blob = await getFileBlobById(file.id);
      if (!blob) {
        setNotice({
          type: 'error',
          message: `File "${file.name}" tidak ditemukan di penyimpanan lokal.`,
        });
        return;
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.name;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setNotice({
        type: 'error',
        message: `Gagal mengunduh "${file.name}".`,
      });
    }
  }, []);

  const handleDeleteFile = useCallback(async (file: FileRecord) => {
    try {
      await deleteFileRecord(file.id);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      setNotice({
        type: 'success',
        message: `File "${file.name}" berhasil dihapus.`,
      });
    } catch {
      setNotice({
        type: 'error',
        message: `Gagal menghapus "${file.name}".`,
      });
    }
  }, []);

  const handleDeleteFolder = useCallback(
    async (folder: FolderRecord) => {
      try {
        const { removedFolderIds, removedFileIds } = await deleteFolderCascade(
          folder.id,
          folders,
          files,
        );
        setFolders((prev) => prev.filter((f) => !removedFolderIds.has(f.id)));
        setFiles((prev) => prev.filter((f) => !removedFileIds.has(f.id)));
        if (activeFolderId && removedFolderIds.has(activeFolderId)) {
          setActiveFolderId(folder.parentId);
        }
        setNotice({
          type: 'success',
          message: `Folder "${folder.name}" berhasil dihapus.`,
        });
      } catch {
        setNotice({
          type: 'error',
          message: `Gagal menghapus folder "${folder.name}".`,
        });
      }
    },
    [folders, files, activeFolderId],
  );

  const handleOpenFolderFromList = useCallback((folder: FolderRecord) => {
    setActiveBucketId(folder.bucketId);
    setActiveFolderId(folder.id);
    setSearchQuery('');
  }, []);

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      <Sidebar
        buckets={buckets}
        activeBucketId={activeBucketId}
        stats={stats}
        isOpenMobile={isMobileSidebarOpen}
        isLoadingPresets={isLoadingPresets}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSelectBucket={handleSelectBucket}
        onOpenCreateBucket={() => setIsCreateBucketOpen(true)}
        onLoadPresets={handleLoadPresets}
      />

      <main className="flex-1 min-w-0 flex flex-col">
        {isInitializing ? (
          <div className="flex-1 flex items-center justify-center p-8 text-sm text-slate-500">
            Menyiapkan penyimpanan lokal Bucket Storage...
          </div>
        ) : !activeBucket ? (
          <div className="flex-1 flex flex-col">
            <header className="px-4 sm:px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(true)}
                  aria-label="Buka daftar bucket"
                  className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  <Menu className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="text-sm font-semibold text-slate-700 truncate">
                  Ruang Kerja Dokumen Akademik
                </span>
              </div>
            </header>

            <div className="flex-1 flex items-center justify-center p-6">
              <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
                <div className="w-12 h-12 rounded-xl bg-[#E6F4F1] text-[#0F766E] flex items-center justify-center mx-auto">
                  <HardDrive className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-slate-900">
                    Belum ada bucket aktif
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Buat bucket penyimpanan baru atau muat 5 bucket standar kampus untuk
                    mulai mengelola dokumen akademik secara persisten di browser.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsCreateBucketOpen(true)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Buat bucket</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadPresets}
                    disabled={isLoadingPresets}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-medium whitespace-nowrap cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                    <span>Muat Preset 5 Bucket Kampus</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-w-0">
            <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setIsMobileSidebarOpen(true)}
                    aria-label="Buka daftar bucket"
                    className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
                  >
                    <Menu className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <nav
                    aria-label="Breadcrumb lokasi"
                    className="flex items-center gap-1 text-sm min-w-0 overflow-x-auto py-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveFolderId(null);
                        setSearchQuery('');
                      }}
                      className={`px-1.5 py-1 rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F766E] ${
                        breadcrumb.length === 0
                          ? 'text-[#0F766E] font-bold'
                          : 'text-slate-600 hover:text-[#0F766E] hover:bg-slate-100 font-semibold'
                      }`}
                    >
                      {activeBucket.name}
                    </button>

                    {breadcrumb.map((folder, index) => {
                      const isLast = index === breadcrumb.length - 1;
                      return (
                        <div
                          key={folder.id}
                          className="flex items-center gap-1 min-w-0 shrink-0"
                        >
                          <ChevronRight
                            className="w-4 h-4 text-slate-400 shrink-0"
                            aria-hidden="true"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFolderId(folder.id);
                              setSearchQuery('');
                            }}
                            className={`px-1.5 py-1 rounded-md whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F766E] ${
                              isLast
                                ? 'text-[#0F766E] font-bold'
                                : 'text-slate-600 hover:text-[#0F766E] hover:bg-slate-100 font-medium'
                            }`}
                          >
                            {folder.name}
                          </button>
                        </div>
                      );
                    })}
                  </nav>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex flex-col sm:flex-row sm:items-center w-full sm:w-auto gap-2">
                    <div className="relative w-full sm:w-44">
                      <Search
                        className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari nama..."
                        aria-label="Cari nama folder atau file"
                        className="w-full pl-8 pr-7 py-1.5 text-[13px] rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Bersihkan pencarian"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div
                      role="group"
                      aria-label="Cakupan pencarian"
                      className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg shrink-0 self-start sm:self-auto"
                    >
                      <button
                        type="button"
                        onClick={() => setSearchScope('bucket')}
                        aria-pressed={searchScope === 'bucket'}
                        className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          searchScope === 'bucket'
                            ? 'bg-white text-[#0F766E] shadow-xs font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Cari di bucket ini
                      </button>
                      <button
                        type="button"
                        onClick={() => setSearchScope('all')}
                        aria-pressed={searchScope === 'all'}
                        className={`px-2 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          searchScope === 'all'
                            ? 'bg-white text-[#0F766E] shadow-xs font-semibold'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Cari di semua bucket
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsCreateFolderOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                    <span>Folder baru</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png"
                    onChange={handleFileInputChange}
                    className="hidden"
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isUploading ? 'Mengunggah...' : 'Unggah file'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDeleteBucketOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[13px] font-medium text-[#DC2626] bg-red-50/80 border border-red-200 hover:bg-red-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hapus bucket</span>
                  </button>
                </div>
              </div>
            </header>

            <div className="flex-1 p-4 sm:p-6 space-y-5 max-w-6xl w-full mx-auto">
              <section
                aria-label="Zona drag and drop unggah file"
                onDragOver={handleDragOver}
                onDragEnter={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed px-6 py-6 text-center transition-colors ${
                  isDragOver
                    ? 'border-[#0F766E] bg-[#E6F4F1]/70'
                    : 'border-slate-300 bg-white/75 hover:border-slate-400'
                }`}
              >
                <div className="flex flex-col items-center justify-center gap-2">
                  <UploadCloud
                    className={`w-6 h-6 ${
                      isDragOver ? 'text-[#0F766E]' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <p className="text-sm text-slate-600">
                    Seret file ke sini untuk mengunggah ke{' '}
                    <span className="font-mono font-semibold text-[#0F766E]">
                      {activePathString}
                    </span>
                  </p>
                  <p className="text-xs text-slate-400">
                    Format didukung: PDF, DOCX, XLSX, JPG, PNG (mendukung unggah banyak file)
                  </p>
                </div>
              </section>

              {notice && (
                <div
                  role={notice.type === 'error' ? 'alert' : 'status'}
                  className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm ${
                    notice.type === 'error'
                      ? 'bg-red-50 border-red-200 text-[#DC2626]'
                      : 'bg-[#E6F4F1] border-[#0F766E]/25 text-[#115E59]'
                  }`}
                >
                  <span>{notice.message}</span>
                  <button
                    type="button"
                    onClick={() => setNotice(null)}
                    aria-label="Tutup notifikasi"
                    className="p-1 rounded hover:bg-black/5 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              <FolderContents
                folders={currentFolders}
                files={currentFiles}
                searchQuery={searchQuery}
                searchScope={searchScope}
                folderHits={searchResults.folderHits}
                fileHits={searchResults.fileHits}
                folderItemCountMap={folderItemCountMap}
                onOpenFolder={handleOpenFolderFromList}
                onDeleteFolder={handleDeleteFolder}
                onPreviewFile={setPreviewFile}
                onDownloadFile={handleDownloadFile}
                onDeleteFile={handleDeleteFile}
              />
            </div>
          </div>
        )}
      </main>

      <CreateBucketModal
        isOpen={isCreateBucketOpen}
        onClose={() => setIsCreateBucketOpen(false)}
        onSubmit={handleCreateBucket}
      />

      <CreateFolderModal
        isOpen={isCreateFolderOpen}
        targetPath={activePathString}
        onClose={() => setIsCreateFolderOpen(false)}
        onSubmit={handleCreateFolder}
      />

      <DeleteBucketModal
        isOpen={isDeleteBucketOpen}
        bucketName={activeBucket?.name ?? ''}
        itemCount={activeBucket ? stats.itemCountByBucket[activeBucket.id] ?? 0 : 0}
        onClose={() => setIsDeleteBucketOpen(false)}
        onConfirm={handleDeleteBucket}
      />

      <FilePreviewModal
        file={previewFile}
        locationPath={previewLocationPath}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownloadFile}
      />
    </div>
  );
}
