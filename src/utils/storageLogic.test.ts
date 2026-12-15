import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESET_CAMPUS_BUCKETS,
  buildBreadcrumbPath,
  collectDescendantFolderIds,
  computeBucketStats,
  formatBytes,
  getActivePathString,
  resolveFileExtension,
  searchStorageItems,
  validateBucketName,
  validateFolderName,
} from './storageLogic';
import type { BucketRecord, FileRecord, FolderRecord } from '../types/storage';

test('formatBytes formats bytes, KB, MB, and GB accurately', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1024), '1 KB');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2 MB');
  assert.equal(formatBytes(2.45 * 1024 * 1024), '2.45 MB');
});

test('validateBucketName normalizes spaces and rejects invalid or duplicate names', () => {
  const ok = validateBucketName('  Arsip Skripsi 2026 ', ['bucket-akademik']);
  assert.equal(ok.valid, true);
  assert.equal(ok.normalized, 'arsip-skripsi-2026');

  const empty = validateBucketName('   ', []);
  assert.equal(empty.valid, false);

  const dup = validateBucketName('Bucket-Akademik', ['bucket-akademik']);
  assert.equal(dup.valid, false);

  const short = validateBucketName('ab', []);
  assert.equal(short.valid, false);
});

test('validateFolderName validates characters and sibling duplicates', () => {
  const valid = validateFolderName('Angkatan_2025', ['Angkatan_2024']);
  assert.equal(valid.valid, true);
  assert.equal(valid.normalized, 'Angkatan_2025');

  const slash = validateFolderName('Data/2025', []);
  assert.equal(slash.valid, false);

  const dup = validateFolderName('angkatan_2024', ['Angkatan_2024']);
  assert.equal(dup.valid, false);
});

test('resolveFileExtension detects PDF, DOCX, XLSX, JPG, JPEG, PNG and rejects unsupported', () => {
  assert.equal(resolveFileExtension('krs_semester_5.pdf'), 'PDF');
  assert.equal(resolveFileExtension('silabus.DOCX'), 'DOCX');
  assert.equal(resolveFileExtension('rekap_nilai.xlsx'), 'XLSX');
  assert.equal(resolveFileExtension('foto_wisuda.jpg'), 'JPG');
  assert.equal(resolveFileExtension('ktm.jpeg'), 'JPEG');
  assert.equal(resolveFileExtension('diagram.png'), 'PNG');
  assert.equal(resolveFileExtension('virus.exe'), null);
});

test('buildBreadcrumbPath and getActivePathString resolve nested folders properly', () => {
  const folders: FolderRecord[] = [
    { id: 'f1', bucketId: 'b1', parentId: null, name: 'Data_Mahasiswa', createdAt: 1 },
    { id: 'f2', bucketId: 'b1', parentId: 'f1', name: 'Angkatan_2025', createdAt: 2 },
    { id: 'f3', bucketId: 'b1', parentId: 'f2', name: 'Semester_Ganjil', createdAt: 3 },
  ];

  const chain = buildBreadcrumbPath(folders, 'f3');
  assert.deepEqual(
    chain.map((f) => f.name),
    ['Data_Mahasiswa', 'Angkatan_2025', 'Semester_Ganjil'],
  );
  assert.equal(
    getActivePathString('bucket-akademik', chain),
    'bucket-akademik/Data_Mahasiswa/Angkatan_2025/Semester_Ganjil/',
  );
  assert.equal(getActivePathString('bucket-akademik', []), 'bucket-akademik/');
});

test('collectDescendantFolderIds finds all nested children for safe deletion', () => {
  const folders: FolderRecord[] = [
    { id: 'f1', bucketId: 'b1', parentId: null, name: 'RootA', createdAt: 1 },
    { id: 'f2', bucketId: 'b1', parentId: 'f1', name: 'ChildA', createdAt: 2 },
    { id: 'f3', bucketId: 'b1', parentId: 'f2', name: 'GrandChildA', createdAt: 3 },
    { id: 'f4', bucketId: 'b1', parentId: null, name: 'RootB', createdAt: 4 },
  ];

  const ids = collectDescendantFolderIds(folders, 'f1');
  assert.deepEqual(Array.from(ids).sort(), ['f1', 'f2', 'f3']);
});

test('computeBucketStats calculates accurate counts and total byte sizes', () => {
  const buckets: BucketRecord[] = [
    { id: 'b1', name: 'bucket-akademik', createdAt: 1 },
    { id: 'b2', name: 'bucket-dosen', createdAt: 2 },
  ];
  const folders: FolderRecord[] = [
    { id: 'f1', bucketId: 'b1', parentId: null, name: 'Data_Mahasiswa', createdAt: 1 },
    { id: 'f2', bucketId: 'b1', parentId: null, name: 'Data_Nilai', createdAt: 2 },
  ];
  const files: FileRecord[] = [
    {
      id: 'file1',
      bucketId: 'b1',
      folderId: 'f1',
      name: 'transkrip.pdf',
      extension: 'PDF',
      mimeType: 'application/pdf',
      size: 2048,
      uploadedAt: 100,
    },
    {
      id: 'file2',
      bucketId: 'b2',
      folderId: null,
      name: 'rps_algoritma.docx',
      extension: 'DOCX',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size: 4096,
      uploadedAt: 200,
    },
  ];

  const stats = computeBucketStats(buckets, folders, files);
  assert.equal(stats.bucketCount, 2);
  assert.equal(stats.totalBytes, 6144);
  assert.equal(stats.itemCountByBucket['b1'], 3);
  assert.equal(stats.itemCountByBucket['b2'], 1);
});

test('searchStorageItems filters by current bucket or across all buckets with full paths', () => {
  const buckets: BucketRecord[] = [
    { id: 'b1', name: 'bucket-akademik', createdAt: 1 },
    { id: 'b2', name: 'bucket-dosen', createdAt: 2 },
  ];
  const folders: FolderRecord[] = [
    { id: 'f1', bucketId: 'b1', parentId: null, name: 'Data_Mahasiswa', createdAt: 1 },
    { id: 'f2', bucketId: 'b2', parentId: null, name: 'Data_Dosen', createdAt: 2 },
  ];
  const files: FileRecord[] = [
    {
      id: 'file1',
      bucketId: 'b1',
      folderId: 'f1',
      name: 'nilai_mahasiswa_2025.xlsx',
      extension: 'XLSX',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      size: 1024,
      uploadedAt: 10,
    },
    {
      id: 'file2',
      bucketId: 'b2',
      folderId: 'f2',
      name: 'jadwal_dosen_2025.pdf',
      extension: 'PDF',
      mimeType: 'application/pdf',
      size: 1024,
      uploadedAt: 20,
    },
  ];

  const currentOnly = searchStorageItems({
    query: '2025',
    scope: 'bucket',
    activeBucketId: 'b1',
    buckets,
    folders,
    files,
  });
  assert.equal(currentOnly.fileHits.length, 1);
  assert.equal(currentOnly.fileHits[0].file.name, 'nilai_mahasiswa_2025.xlsx');
  assert.equal(currentOnly.fileHits[0].locationPath, 'bucket-akademik/Data_Mahasiswa');

  const allBuckets = searchStorageItems({
    query: '2025',
    scope: 'all',
    activeBucketId: 'b1',
    buckets,
    folders,
    files,
  });
  assert.equal(allBuckets.fileHits.length, 2);
  assert.equal(allBuckets.fileHits[0].bucketName, 'bucket-dosen');
  assert.equal(allBuckets.fileHits[1].bucketName, 'bucket-akademik');
});

test('PRESET_CAMPUS_BUCKETS defines the 5 required campus buckets and standard folders', () => {
  assert.equal(PRESET_CAMPUS_BUCKETS.length, 5);
  assert.deepEqual(
    PRESET_CAMPUS_BUCKETS.map((b) => b.name),
    [
      'bucket-akademik',
      'bucket-dosen',
      'bucket-materi',
      'bucket-administrasi',
      'bucket-arsip',
    ],
  );
  assert.deepEqual(PRESET_CAMPUS_BUCKETS[0].folders, [
    'Data_Mahasiswa',
    'Data_Nilai',
    'Kartu_Rencana_Studi',
    'Transkrip_Nilai',
  ]);
});
