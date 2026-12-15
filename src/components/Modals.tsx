import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Download,
  FileText,
  FolderPlus,
  HardDrive,
  X,
} from 'lucide-react';
import type { FileRecord } from '../types/storage';
import { formatBytes, formatDateID } from '../utils/storageLogic';
import { getFileBlobById } from '../services/indexedDbStorage';
import { FileTypeBadge } from './FileTypeBadge';

interface CreateBucketModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (name: string) => Promise<string | null>;
}

export function CreateBucketModal({
  isOpen,
  onClose,
  onSubmit,
}: CreateBucketModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setError(null);
      setSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const err = await onSubmit(name);
    setSubmitting(false);
    if (err) {
      setError(err);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-bucket-title"
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            <h2 id="create-bucket-title" className="text-base font-semibold text-slate-900">
              Buat bucket baru
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal buat bucket"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label
              htmlFor="bucket-name-input"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Nama bucket
            </label>
            <input
              id="bucket-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: bucket-skripsi"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
            />
            <p className="mt-1.5 text-xs text-slate-500">
              Spasi otomatis diubah menjadi tanda hubung (-). Minimal 3 karakter.
            </p>
            {error && (
              <p role="alert" className="mt-2 text-xs font-medium text-[#DC2626]">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Menyimpan...' : 'Simpan bucket'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface CreateFolderModalProps {
  isOpen: boolean;
  targetPath: string;
  onClose: () => void;
  onSubmit: (name: string) => Promise<string | null>;
}

export function CreateFolderModal({
  isOpen,
  targetPath,
  onClose,
  onSubmit,
}: CreateFolderModalProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setError(null);
      setSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const err = await onSubmit(name);
    setSubmitting(false);
    if (err) {
      setError(err);
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-folder-title"
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
            <h2 id="create-folder-title" className="text-base font-semibold text-slate-900">
              Buat folder baru
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal folder baru"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono break-all">
            Lokasi: {targetPath}
          </div>

          <div>
            <label
              htmlFor="folder-name-input"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Nama folder
            </label>
            <input
              id="folder-name-input"
              type="text"
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Contoh: Angkatan_2025"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
            />
            {error && (
              <p role="alert" className="mt-2 text-xs font-medium text-[#DC2626]">
                {error}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Membuat...' : 'Buat folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface DeleteBucketModalProps {
  isOpen: boolean;
  bucketName: string;
  itemCount: number;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteBucketModal({
  isOpen,
  bucketName,
  itemCount,
  onClose,
  onConfirm,
}: DeleteBucketModalProps) {
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDeleting(false);
    }
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  const handleConfirm = async () => {
    setDeleting(true);
    await onConfirm();
    setDeleting(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-bucket-title"
    >
      <div className="w-full max-w-md bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-red-50 border border-red-200 text-[#DC2626] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="delete-bucket-title" className="text-base font-semibold text-slate-900">
                Hapus bucket "{bucketName}"?
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Tindakan ini akan menghapus bucket beserta seluruh{' '}
                <span className="font-semibold text-slate-800">{itemCount} item</span> (folder
                dan dokumen) di dalamnya secara permanen dari penyimpanan browser.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirm}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#DC2626] hover:bg-red-700 rounded-lg disabled:opacity-60 cursor-pointer"
            >
              {deleting ? 'Menghapus...' : 'Ya, hapus bucket'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface FilePreviewModalProps {
  file: FileRecord | null;
  locationPath: string;
  onClose: () => void;
  onDownload: (file: FileRecord) => void;
}

export function FilePreviewModal({
  file,
  locationPath,
  onClose,
  onDownload,
}: FilePreviewModalProps) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      setError(null);
      return;
    }

    const isImage =
      file.extension === 'JPG' || file.extension === 'JPEG' || file.extension === 'PNG';
    const isPdf = file.extension === 'PDF';

    if (!isImage && !isPdf) {
      setObjectUrl(null);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    let activeUrl: string | null = null;
    setLoading(true);
    setError(null);

    getFileBlobById(file.id)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          setError('Data file tidak ditemukan di IndexedDB.');
          setLoading(false);
          return;
        }
        activeUrl = URL.createObjectURL(blob);
        setObjectUrl(activeUrl);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Gagal memuat pratinjau dokumen.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [file]);

  if (!file) {
    return null;
  }

  const isImage =
    file.extension === 'JPG' || file.extension === 'JPEG' || file.extension === 'PNG';
  const isPdf = file.extension === 'PDF';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
    >
      <div className="w-full max-w-4xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3 min-w-0">
            <FileTypeBadge extension={file.extension} />
            <div className="min-w-0">
              <h2
                id="preview-modal-title"
                className="text-sm font-semibold text-slate-900 truncate"
              >
                {file.name}
              </h2>
              <p className="text-xs text-slate-500 font-mono truncate">
                {locationPath} · {formatBytes(file.size)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Unduh</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="p-1.5 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-5 bg-[#F8FAFC]">
          {loading ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Memuat pratinjau dokumen...
            </div>
          ) : error ? (
            <div className="py-16 text-center text-sm text-[#DC2626]">{error}</div>
          ) : isImage && objectUrl ? (
            <div className="flex items-center justify-center min-h-[300px]">
              <img
                src={objectUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[68vh] rounded-lg border border-slate-200 bg-white object-contain"
              />
            </div>
          ) : isPdf && objectUrl ? (
            <div className="space-y-3">
              <iframe
                src={objectUrl}
                title={`Pratinjau ${file.name}`}
                className="w-full h-[66vh] rounded-lg border border-slate-200 bg-white"
              />
              <p className="text-xs text-slate-500 text-center">
                Jika pratinjau PDF tidak muncul di browser Anda, gunakan tombol{' '}
                <button
                  type="button"
                  onClick={() => onDownload(file)}
                  className="text-[#0F766E] font-semibold underline cursor-pointer"
                >
                  Unduh
                </button>{' '}
                untuk membuka dokumen secara langsung.
              </p>
            </div>
          ) : (
            <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                  <FileText className="w-6 h-6" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 break-words">
                    {file.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Pratinjau visual langsung belum tersedia untuk dokumen {file.extension}.
                    Anda dapat memeriksa detail dokumen di bawah atau mengunduhnya langsung.
                  </p>
                </div>
              </div>

              <dl className="divide-y divide-slate-100 border-t border-b border-slate-200 text-sm">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Format file</dt>
                  <dd className="font-mono font-semibold text-slate-800">{file.extension}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Ukuran</dt>
                  <dd className="font-mono tabular-nums text-slate-800">
                    {formatBytes(file.size)}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Tanggal unggah</dt>
                  <dd className="font-mono tabular-nums text-slate-800">
                    {formatDateID(file.uploadedAt)}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-slate-500">Lokasi penyimpanan</dt>
                  <dd className="font-mono text-xs text-slate-800 text-right break-all">
                    {locationPath}
                  </dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={() => onDownload(file)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Unduh dokumen {file.extension}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
