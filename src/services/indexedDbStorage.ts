import type {
  BucketRecord,
  FileBlobRecord,
  FileRecord,
  FolderRecord,
} from '../types/storage';
import {
  PRESET_CAMPUS_BUCKETS,
  collectDescendantFolderIds,
  resolveFileExtension,
  resolveMimeType,
} from '../utils/storageLogic';

const DB_NAME = 'bucket-storage-db';
const DB_VERSION = 1;

const STORE_BUCKETS = 'buckets';
const STORE_FOLDERS = 'folders';
const STORE_FILES = 'files';
const STORE_FILE_BLOBS = 'fileBlobs';

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Browser ini tidak mendukung IndexedDB.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_BUCKETS)) {
        db.createObjectStore(STORE_BUCKETS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
        const folderStore = db.createObjectStore(STORE_FOLDERS, { keyPath: 'id' });
        folderStore.createIndex('bucketId', 'bucketId', { unique: false });
        folderStore.createIndex('parentId', 'parentId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        const fileStore = db.createObjectStore(STORE_FILES, { keyPath: 'id' });
        fileStore.createIndex('bucketId', 'bucketId', { unique: false });
        fileStore.createIndex('folderId', 'folderId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_FILE_BLOBS)) {
        db.createObjectStore(STORE_FILE_BLOBS, { keyPath: 'id' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Gagal membuka database IndexedDB.'));
  });
}

function readAllFromStore<T>(
  tx: IDBTransaction,
  storeName: string,
): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error(`Gagal membaca ${storeName}.`));
  });
}

function awaitTransaction(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Transaksi IndexedDB gagal.'));
    tx.onabort = () => reject(tx.error ?? new Error('Transaksi IndexedDB dibatalkan.'));
  });
}

export async function loadAllStorageMetadata(): Promise<{
  buckets: BucketRecord[];
  folders: FolderRecord[];
  files: FileRecord[];
}> {
  const db = await openDatabase();
  try {
    const tx = db.transaction(
      [STORE_BUCKETS, STORE_FOLDERS, STORE_FILES],
      'readonly',
    );
    const [buckets, folders, files] = await Promise.all([
      readAllFromStore<BucketRecord>(tx, STORE_BUCKETS),
      readAllFromStore<FolderRecord>(tx, STORE_FOLDERS),
      readAllFromStore<FileRecord>(tx, STORE_FILES),
    ]);

    buckets.sort((a, b) => a.createdAt - b.createdAt);
    folders.sort((a, b) => a.name.localeCompare(b.name));
    files.sort((a, b) => b.uploadedAt - a.uploadedAt);

    return { buckets, folders, files };
  } finally {
    db.close();
  }
}

export async function createBucketRecord(name: string): Promise<BucketRecord> {
  const db = await openDatabase();
  const record: BucketRecord = {
    id: generateId('bkt'),
    name,
    createdAt: Date.now(),
  };
  try {
    const tx = db.transaction([STORE_BUCKETS], 'readwrite');
    tx.objectStore(STORE_BUCKETS).put(record);
    await awaitTransaction(tx);
    return record;
  } finally {
    db.close();
  }
}

export async function createFolderRecord(
  bucketId: string,
  parentId: string | null,
  name: string,
): Promise<FolderRecord> {
  const db = await openDatabase();
  const record: FolderRecord = {
    id: generateId('fld'),
    bucketId,
    parentId,
    name,
    createdAt: Date.now(),
  };
  try {
    const tx = db.transaction([STORE_FOLDERS], 'readwrite');
    tx.objectStore(STORE_FOLDERS).put(record);
    await awaitTransaction(tx);
    return record;
  } finally {
    db.close();
  }
}

export async function uploadFilesToStorage(
  bucketId: string,
  folderId: string | null,
  rawFiles: File[],
): Promise<{
  uploaded: FileRecord[];
  rejected: { name: string; reason: string }[];
}> {
  const validItems: { record: FileRecord; blobRecord: FileBlobRecord }[] = [];
  const rejected: { name: string; reason: string }[] = [];

  for (const file of rawFiles) {
    const ext = resolveFileExtension(file.name, file.type);
    if (!ext) {
      rejected.push({
        name: file.name,
        reason: 'Format tidak didukung. Gunakan PDF, DOCX, XLSX, JPG, atau PNG.',
      });
      continue;
    }

    const mimeType = resolveMimeType(ext, file.type);
    const buffer = await file.arrayBuffer();
    const blob = new Blob([buffer], { type: mimeType });
    const id = generateId('fil');

    const record: FileRecord = {
      id,
      bucketId,
      folderId,
      name: file.name,
      extension: ext,
      mimeType,
      size: file.size,
      uploadedAt: Date.now(),
    };

    validItems.push({
      record,
      blobRecord: { id, blob },
    });
  }

  if (validItems.length === 0) {
    return { uploaded: [], rejected };
  }

  const db = await openDatabase();
  try {
    const tx = db.transaction([STORE_FILES, STORE_FILE_BLOBS], 'readwrite');
    const fileStore = tx.objectStore(STORE_FILES);
    const blobStore = tx.objectStore(STORE_FILE_BLOBS);

    for (const item of validItems) {
      fileStore.put(item.record);
      blobStore.put(item.blobRecord);
    }

    await awaitTransaction(tx);
    return {
      uploaded: validItems.map((i) => i.record),
      rejected,
    };
  } finally {
    db.close();
  }
}

export async function getFileBlobById(fileId: string): Promise<Blob | null> {
  const db = await openDatabase();
  try {
    const tx = db.transaction([STORE_FILE_BLOBS], 'readonly');
    const store = tx.objectStore(STORE_FILE_BLOBS);
    const record = await new Promise<FileBlobRecord | undefined>((resolve, reject) => {
      const req = store.get(fileId);
      req.onsuccess = () => resolve(req.result as FileBlobRecord | undefined);
      req.onerror = () => reject(req.error ?? new Error('Gagal membaca data file.'));
    });
    return record?.blob ?? null;
  } finally {
    db.close();
  }
}

export async function deleteFileRecord(fileId: string): Promise<void> {
  const db = await openDatabase();
  try {
    const tx = db.transaction([STORE_FILES, STORE_FILE_BLOBS], 'readwrite');
    tx.objectStore(STORE_FILES).delete(fileId);
    tx.objectStore(STORE_FILE_BLOBS).delete(fileId);
    await awaitTransaction(tx);
  } finally {
    db.close();
  }
}

export async function deleteFolderCascade(
  folderId: string,
  allFolders: FolderRecord[],
  allFiles: FileRecord[],
): Promise<{ removedFolderIds: Set<string>; removedFileIds: Set<string> }> {
  const removedFolderIds = collectDescendantFolderIds(allFolders, folderId);
  const removedFileIds = new Set<string>();
  for (const file of allFiles) {
    if (file.folderId && removedFolderIds.has(file.folderId)) {
      removedFileIds.add(file.id);
    }
  }

  const db = await openDatabase();
  try {
    const tx = db.transaction(
      [STORE_FOLDERS, STORE_FILES, STORE_FILE_BLOBS],
      'readwrite',
    );
    const folderStore = tx.objectStore(STORE_FOLDERS);
    const fileStore = tx.objectStore(STORE_FILES);
    const blobStore = tx.objectStore(STORE_FILE_BLOBS);

    for (const id of removedFolderIds) {
      folderStore.delete(id);
    }
    for (const id of removedFileIds) {
      fileStore.delete(id);
      blobStore.delete(id);
    }
    await awaitTransaction(tx);
    return { removedFolderIds, removedFileIds };
  } finally {
    db.close();
  }
}

export async function deleteBucketCascade(
  bucketId: string,
  allFolders: FolderRecord[],
  allFiles: FileRecord[],
): Promise<void> {
  const folderIds = allFolders
    .filter((f) => f.bucketId === bucketId)
    .map((f) => f.id);
  const fileIds = allFiles
    .filter((f) => f.bucketId === bucketId)
    .map((f) => f.id);

  const db = await openDatabase();
  try {
    const tx = db.transaction(
      [STORE_BUCKETS, STORE_FOLDERS, STORE_FILES, STORE_FILE_BLOBS],
      'readwrite',
    );
    tx.objectStore(STORE_BUCKETS).delete(bucketId);
    const folderStore = tx.objectStore(STORE_FOLDERS);
    const fileStore = tx.objectStore(STORE_FILES);
    const blobStore = tx.objectStore(STORE_FILE_BLOBS);

    for (const id of folderIds) {
      folderStore.delete(id);
    }
    for (const id of fileIds) {
      fileStore.delete(id);
      blobStore.delete(id);
    }

    await awaitTransaction(tx);
  } finally {
    db.close();
  }
}

export async function loadCampusPresetData(
  existingBuckets: BucketRecord[],
  existingFolders: FolderRecord[],
): Promise<{
  createdBuckets: BucketRecord[];
  createdFolders: FolderRecord[];
  primaryBucketId: string | null;
}> {
  const bucketByLowerName = new Map<string, BucketRecord>();
  for (const b of existingBuckets) {
    bucketByLowerName.set(b.name.toLowerCase(), b);
  }

  const createdBuckets: BucketRecord[] = [];
  const createdFolders: FolderRecord[] = [];
  let baseTimestamp = Date.now();
  let primaryBucketId: string | null = null;

  for (const preset of PRESET_CAMPUS_BUCKETS) {
    let targetBucket = bucketByLowerName.get(preset.name.toLowerCase());
    if (!targetBucket) {
      baseTimestamp += 1;
      targetBucket = {
        id: generateId('bkt'),
        name: preset.name,
        createdAt: baseTimestamp,
      };
      createdBuckets.push(targetBucket);
      bucketByLowerName.set(preset.name.toLowerCase(), targetBucket);
    }

    if (preset.name === 'bucket-akademik') {
      primaryBucketId = targetBucket.id;
    }

    const existingRootFolderNames = new Set(
      existingFolders
        .filter((f) => f.bucketId === targetBucket!.id && f.parentId === null)
        .map((f) => f.name.toLowerCase()),
    );

    for (const folderName of preset.folders) {
      if (!existingRootFolderNames.has(folderName.toLowerCase())) {
        baseTimestamp += 1;
        createdFolders.push({
          id: generateId('fld'),
          bucketId: targetBucket.id,
          parentId: null,
          name: folderName,
          createdAt: baseTimestamp,
        });
      }
    }
  }

  if (createdBuckets.length === 0 && createdFolders.length === 0) {
    return {
      createdBuckets: [],
      createdFolders: [],
      primaryBucketId: primaryBucketId ?? existingBuckets[0]?.id ?? null,
    };
  }

  const db = await openDatabase();
  try {
    const tx = db.transaction([STORE_BUCKETS, STORE_FOLDERS], 'readwrite');
    const bucketStore = tx.objectStore(STORE_BUCKETS);
    const folderStore = tx.objectStore(STORE_FOLDERS);

    for (const b of createdBuckets) {
      bucketStore.put(b);
    }
    for (const f of createdFolders) {
      folderStore.put(f);
    }

    await awaitTransaction(tx);
    return {
      createdBuckets,
      createdFolders,
      primaryBucketId,
    };
  } finally {
    db.close();
  }
}
