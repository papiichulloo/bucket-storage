export type SupportedExtension = 'PDF' | 'DOCX' | 'XLSX' | 'JPG' | 'JPEG' | 'PNG';

export interface BucketRecord {
  id: string;
  name: string;
  createdAt: number;
}

export interface FolderRecord {
  id: string;
  bucketId: string;
  parentId: string | null;
  name: string;
  createdAt: number;
}

export interface FileRecord {
  id: string;
  bucketId: string;
  folderId: string | null;
  name: string;
  extension: SupportedExtension;
  mimeType: string;
  size: number;
  uploadedAt: number;
}

export interface FileBlobRecord {
  id: string;
  blob: Blob;
}

export type SearchScope = 'bucket' | 'all';

export interface SearchFolderHit {
  kind: 'folder';
  folder: FolderRecord;
  bucketName: string;
  locationPath: string;
}

export interface SearchFileHit {
  kind: 'file';
  file: FileRecord;
  bucketName: string;
  locationPath: string;
}

export interface BucketStats {
  itemCountByBucket: Record<string, number>;
  sizeByBucket: Record<string, number>;
  totalBytes: number;
  bucketCount: number;
}

export interface PresetBucketDefinition {
  name: string;
  folders: string[];
}
