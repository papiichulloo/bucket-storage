import {
  Download,
  Eye,
  Folder,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import type {
  FileRecord,
  FolderRecord,
  SearchFileHit,
  SearchFolderHit,
  SearchScope,
} from '../types/storage';
import { formatBytes, formatDateID } from '../utils/storageLogic';
import { FileTypeBadge } from './FileTypeBadge';

interface FolderContentsProps {
  folders: FolderRecord[];
  files: FileRecord[];
  searchQuery: string;
  searchScope: SearchScope;
  folderHits: SearchFolderHit[];
  fileHits: SearchFileHit[];
  folderItemCountMap: Record<string, number>;
  onOpenFolder: (folder: FolderRecord) => void;
  onDeleteFolder: (folder: FolderRecord) => void;
  onPreviewFile: (file: FileRecord) => void;
  onDownloadFile: (file: FileRecord) => void;
  onDeleteFile: (file: FileRecord) => void;
}

export function FolderContents({
  folders,
  files,
  searchQuery,
  searchScope,
  folderHits,
  fileHits,
  folderItemCountMap,
  onOpenFolder,
  onDeleteFolder,
  onPreviewFile,
  onDownloadFile,
  onDeleteFile,
}: FolderContentsProps) {
  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  if (isSearching) {
    const totalMatches = folderHits.length + fileHits.length;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Hasil pencarian untuk{' '}
            <span className="font-semibold text-slate-900">"{trimmedQuery}"</span> (
            {searchScope === 'bucket' ? 'di bucket ini' : 'di semua bucket'})
          </span>
          <span className="font-mono tabular-nums text-slate-500">
            {totalMatches} item ditemukan
          </span>
        </div>

        {totalMatches === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center text-sm text-slate-500">
            Tidak ada folder atau file yang cocok dengan "{trimmedQuery}".
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
            {folderHits.map((hit) => (
              <div
                key={`search-folder-${hit.folder.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/90 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onOpenFolder(hit.folder)}
                  className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F766E] rounded-md"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#E6F4F1] text-[#0F766E] flex items-center justify-center shrink-0">
                    <FolderOpen className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {hit.folder.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono truncate">
                      Lokasi: {hit.locationPath}
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                  <button
                    type="button"
                    onClick={() => onOpenFolder(hit.folder)}
                    className="px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#E6F4F1] hover:bg-[#d5ece7] rounded-lg whitespace-nowrap cursor-pointer"
                  >
                    Buka folder
                  </button>
                </div>
              </div>
            ))}

            {fileHits.map((hit) => (
              <FileRow
                key={`search-file-${hit.file.id}`}
                file={hit.file}
                locationText={`Lokasi: ${hit.locationPath}`}
                onPreview={onPreviewFile}
                onDownload={onDownloadFile}
                onDelete={onDeleteFile}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  if (folders.length === 0 && files.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl py-16 px-6 text-center text-sm text-slate-500">
        Folder ini kosong. Unggah file atau buat folder baru.
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      {folders.length > 0 && (
        <div className="divide-y divide-slate-200">
          {folders.map((folder) => {
            const count = folderItemCountMap[folder.id] ?? 0;
            return (
              <div
                key={folder.id}
                className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/90 transition-colors group"
              >
                <button
                  type="button"
                  onClick={() => onOpenFolder(folder)}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F766E] rounded-md py-0.5"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#E6F4F1] text-[#0F766E] flex items-center justify-center shrink-0">
                    <Folder className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate group-hover:text-[#0F766E] transition-colors">
                      {folder.name}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      Folder · {count} item langsung
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteFolder(folder)}
                  aria-label={`Hapus folder ${folder.name}`}
                  title={`Hapus folder ${folder.name}`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#DC2626] bg-red-50/70 border border-red-200 hover:bg-red-100 transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Hapus folder</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {files.length > 0 && (
        <div
          className={`divide-y divide-slate-200 ${
            folders.length > 0 ? 'border-t border-slate-200' : ''
          }`}
        >
          {files.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              onPreview={onPreviewFile}
              onDownload={onDownloadFile}
              onDelete={onDeleteFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface FileRowProps {
  file: FileRecord;
  locationText?: string;
  onPreview: (file: FileRecord) => void;
  onDownload: (file: FileRecord) => void;
  onDelete: (file: FileRecord) => void;
}

function FileRow({
  file,
  locationText,
  onPreview,
  onDownload,
  onDelete,
}: FileRowProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/90 transition-colors">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <FileTypeBadge extension={file.extension} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium text-slate-900 truncate">
            {file.name}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-0.5">
            <span className="font-mono tabular-nums">{formatBytes(file.size)}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatDateID(file.uploadedAt)}</span>
            {locationText && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-slate-600 truncate">{locationText}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        <button
          type="button"
          onClick={() => onPreview(file)}
          aria-label={`Preview ${file.name}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span>Preview</span>
        </button>

        <button
          type="button"
          onClick={() => onDownload(file)}
          aria-label={`Unduh ${file.name}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#0F766E] bg-[#E6F4F1] border border-[#0F766E]/20 hover:bg-[#d5ece7] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Unduh</span>
        </button>

        <button
          type="button"
          onClick={() => onDelete(file)}
          aria-label={`Hapus file ${file.name}`}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#DC2626] bg-red-50/70 border border-red-200 hover:bg-red-100 transition-colors whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Hapus file</span>
        </button>
      </div>
    </div>
  );
}
