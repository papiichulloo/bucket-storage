import { FileImage, FileSpreadsheet, FileText } from 'lucide-react';
import type { SupportedExtension } from '../types/storage';

interface FileTypeBadgeProps {
  extension: SupportedExtension;
}

const EXTENSION_STYLE: Record<
  SupportedExtension,
  { bg: string; text: string; border: string; label: string }
> = {
  PDF: {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    label: 'PDF',
  },
  DOCX: {
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    label: 'DOCX',
  },
  XLSX: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    label: 'XLSX',
  },
  JPG: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    label: 'JPG',
  },
  JPEG: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    label: 'JPEG',
  },
  PNG: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    label: 'PNG',
  },
};

export function FileTypeBadge({ extension }: FileTypeBadgeProps) {
  const style = EXTENSION_STYLE[extension];

  const Icon =
    extension === 'XLSX'
      ? FileSpreadsheet
      : extension === 'JPG' || extension === 'JPEG' || extension === 'PNG'
        ? FileImage
        : FileText;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-mono font-semibold shrink-0 ${style.bg} ${style.text} ${style.border}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{style.label}</span>
    </div>
  );
}
