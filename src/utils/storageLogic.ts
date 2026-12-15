import type {
  BucketRecord,
  BucketStats,
  FileRecord,
  FolderRecord,
  PresetBucketDefinition,
  SearchFileHit,
  SearchFolderHit,
  SearchScope,
  SupportedExtension,
} from '../types/storage';

export const PRESET_CAMPUS_BUCKETS: PresetBucketDefinition[] = [
  {
    name: 'bucket-akademik',
    folders: ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
  },
  {
    name: 'bucket-dosen',
    folders: ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
  },
  {
    name: 'bucket-materi',
    folders: ['Modul_Kuliah', 'Slide_Presentasi'],
  },
  {
    name: 'bucket-administrasi',
    folders: ['Surat_Menyurat', 'Administrasi_Umum'],
  },
  {
    name: 'bucket-arsip',
    folders: ['Arsip_Akademik', 'Dokumen_Lama'],
  },
];

export const SUPPORTED_EXTENSIONS: SupportedExtension[] = [
  'PDF',
  'DOCX',
  'XLSX',
  'JPG',
  'JPEG',
  'PNG',
];

const MIME_TO_EXTENSION: Record<string, SupportedExtension> = {
  'application/pdf': 'PDF',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'DOCX',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'XLSX',
  'image/jpeg': 'JPG',
  'image/jpg': 'JPG',
  'image/png': 'PNG',
};

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${Number(kb.toFixed(1))} KB`;
  }
  const mb = kb / 1024;
  if (mb < 1024) {
    return `${Number(mb.toFixed(2))} MB`;
  }
  const gb = mb / 1024;
  return `${Number(gb.toFixed(2))} GB`;
}

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatDateID(timestamp: number): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return '-';
  }
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTH_SHORT_ID[date.getMonth()] ?? 'Jan';
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

export function validateBucketName(
  rawName: string,
  existingNames: string[],
): { valid: boolean; normalized: string; error?: string } {
  const trimmed = rawName.trim().toLowerCase().replace(/\s+/g, '-');
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error: 'Nama bucket tidak boleh kosong.',
    };
  }
  if (trimmed.length < 3 || trimmed.length > 63) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama bucket harus antara 3 hingga 63 karakter.',
    };
  }
  if (!/^[a-z0-9][a-z0-9._-]*[a-z0-9]$/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Gunakan huruf kecil, angka, tanda hubung (-), atau garis bawah (_).',
    };
  }
  const duplicate = existingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase());
  if (duplicate) {
    return {
      valid: false,
      normalized: trimmed,
      error: `Bucket "${trimmed}" sudah ada.`,
    };
  }
  return { valid: true, normalized: trimmed };
}

export function validateFolderName(
  rawName: string,
  siblingNames: string[],
): { valid: boolean; normalized: string; error?: string } {
  const trimmed = rawName.trim();
  if (!trimmed) {
    return {
      valid: false,
      normalized: '',
      error: 'Nama folder tidak boleh kosong.',
    };
  }
  if (trimmed.length > 100) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama folder maksimal 100 karakter.',
    };
  }
  if (/[\\/:*?"<>|]/.test(trimmed)) {
    return {
      valid: false,
      normalized: trimmed,
      error: 'Nama folder tidak boleh mengandung karakter \\ / : * ? " < > |',
    };
  }
  const duplicate = siblingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase());
  if (duplicate) {
    return {
      valid: false,
      normalized: trimmed,
      error: `Folder "${trimmed}" sudah ada di lokasi ini.`,
    };
  }
  return { valid: true, normalized: trimmed };
}

export function resolveFileExtension(
  filename: string,
  mimeType = '',
): SupportedExtension | null {
  const parts = filename.trim().split('.');
  if (parts.length > 1) {
    const ext = parts[parts.length - 1].toUpperCase();
    if (SUPPORTED_EXTENSIONS.includes(ext as SupportedExtension)) {
      return ext as SupportedExtension;
    }
  }
  const normalizedMime = mimeType.toLowerCase().trim();
  if (normalizedMime in MIME_TO_EXTENSION) {
    return MIME_TO_EXTENSION[normalizedMime];
  }
  return null;
}

export function resolveMimeType(
  extension: SupportedExtension,
  rawMimeType = '',
): string {
  if (rawMimeType && rawMimeType.trim().length > 0) {
    return rawMimeType;
  }
  switch (extension) {
    case 'PDF':
      return 'application/pdf';
    case 'DOCX':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'XLSX':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case 'JPG':
    case 'JPEG':
      return 'image/jpeg';
    case 'PNG':
      return 'image/png';
  }
}

export function buildBreadcrumbPath(
  folders: FolderRecord[],
  activeFolderId: string | null,
): FolderRecord[] {
  if (!activeFolderId) {
    return [];
  }
  const byId = new Map<string, FolderRecord>();
  for (const folder of folders) {
    byId.set(folder.id, folder);
  }
  const chain: FolderRecord[] = [];
  const visited = new Set<string>();
  let currentId: string | null = activeFolderId;

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const node = byId.get(currentId);
    if (!node) {
      break;
    }
    chain.unshift(node);
    currentId = node.parentId;
  }
  return chain;
}

export function getActivePathString(
  bucketName: string | undefined,
  breadcrumb: FolderRecord[],
): string {
  if (!bucketName) {
    return '';
  }
  if (breadcrumb.length === 0) {
    return `${bucketName}/`;
  }
  const folderSegment = breadcrumb.map((f) => f.name).join('/');
  return `${bucketName}/${folderSegment}/`;
}

export function getFolderPathString(
  folders: FolderRecord[],
  folderId: string | null,
): string {
  if (!folderId) {
    return '';
  }
  const chain = buildBreadcrumbPath(folders, folderId);
  return chain.map((f) => f.name).join('/');
}

export function collectDescendantFolderIds(
  folders: FolderRecord[],
  rootFolderId: string,
): Set<string> {
  const result = new Set<string>([rootFolderId]);
  let added = true;
  while (added) {
    added = false;
    for (const folder of folders) {
      if (folder.parentId && result.has(folder.parentId) && !result.has(folder.id)) {
        result.add(folder.id);
        added = true;
      }
    }
  }
  return result;
}

export function computeBucketStats(
  buckets: BucketRecord[],
  folders: FolderRecord[],
  files: FileRecord[],
): BucketStats {
  const itemCountByBucket: Record<string, number> = {};
  const sizeByBucket: Record<string, number> = {};

  for (const bucket of buckets) {
    itemCountByBucket[bucket.id] = 0;
    sizeByBucket[bucket.id] = 0;
  }

  for (const folder of folders) {
    if (folder.bucketId in itemCountByBucket) {
      itemCountByBucket[folder.bucketId] += 1;
    }
  }

  let totalBytes = 0;
  for (const file of files) {
    totalBytes += file.size;
    if (file.bucketId in itemCountByBucket) {
      itemCountByBucket[file.bucketId] += 1;
      sizeByBucket[file.bucketId] += file.size;
    }
  }

  return {
    itemCountByBucket,
    sizeByBucket,
    totalBytes,
    bucketCount: buckets.length,
  };
}

export function searchStorageItems(params: {
  query: string;
  scope: SearchScope;
  activeBucketId: string | null;
  buckets: BucketRecord[];
  folders: FolderRecord[];
  files: FileRecord[];
}): { folderHits: SearchFolderHit[]; fileHits: SearchFileHit[] } {
  const needle = params.query.trim().toLowerCase();
  if (!needle) {
    return { folderHits: [], fileHits: [] };
  }

  const bucketById = new Map<string, BucketRecord>();
  for (const bucket of params.buckets) {
    bucketById.set(bucket.id, bucket);
  }

  const targetBuckets =
    params.scope === 'bucket' && params.activeBucketId
      ? new Set([params.activeBucketId])
      : null;

  const folderHits: SearchFolderHit[] = [];
  for (const folder of params.folders) {
    if (targetBuckets && !targetBuckets.has(folder.bucketId)) {
      continue;
    }
    if (!folder.name.toLowerCase().includes(needle)) {
      continue;
    }
    const bucket = bucketById.get(folder.bucketId);
    if (!bucket) {
      continue;
    }
    const parentPath = getFolderPathString(params.folders, folder.parentId);
    const locationPath = parentPath ? `${bucket.name}/${parentPath}` : `${bucket.name}/`;
    folderHits.push({
      kind: 'folder',
      folder,
      bucketName: bucket.name,
      locationPath,
    });
  }

  const fileHits: SearchFileHit[] = [];
  for (const file of params.files) {
    if (targetBuckets && !targetBuckets.has(file.bucketId)) {
      continue;
    }
    if (!file.name.toLowerCase().includes(needle)) {
      continue;
    }
    const bucket = bucketById.get(file.bucketId);
    if (!bucket) {
      continue;
    }
    const folderPath = getFolderPathString(params.folders, file.folderId);
    const locationPath = folderPath ? `${bucket.name}/${folderPath}` : `${bucket.name}/`;
    fileHits.push({
      kind: 'file',
      file,
      bucketName: bucket.name,
      locationPath,
    });
  }

  folderHits.sort((a, b) => a.folder.name.localeCompare(b.folder.name));
  fileHits.sort((a, b) => a.file.name.localeCompare(b.file.name));

  return { folderHits, fileHits };
}
