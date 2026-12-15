import { Database, HardDrive, Layers, Plus, X } from 'lucide-react';
import type { BucketRecord, BucketStats } from '../types/storage';
import { formatBytes } from '../utils/storageLogic';

interface SidebarProps {
  buckets: BucketRecord[];
  activeBucketId: string | null;
  stats: BucketStats;
  isOpenMobile: boolean;
  isLoadingPresets: boolean;
  onCloseMobile: () => void;
  onSelectBucket: (bucketId: string) => void;
  onOpenCreateBucket: () => void;
  onLoadPresets: () => void;
}

export function Sidebar({
  buckets,
  activeBucketId,
  stats,
  isOpenMobile,
  isLoadingPresets,
  onCloseMobile,
  onSelectBucket,
  onOpenCreateBucket,
  onLoadPresets,
}: SidebarProps) {
  return (
    <>
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/35 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Navigasi bucket penyimpanan"
        className={`fixed inset-y-0 left-0 z-40 w-[272px] shrink-0 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-200/80">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#0F766E] text-white flex items-center justify-center shrink-0">
                <HardDrive className="w-4 h-4" aria-hidden="true" />
              </div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 truncate">
                Bucket Storage
              </h1>
            </div>

            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Tutup panel bucket"
              className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#0F766E]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenCreateBucket}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F766E] cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Buat bucket</span>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Daftar bucket">
          <div className="px-2 mb-2 text-xs font-medium text-slate-500">
            Daftar Bucket
          </div>

          {buckets.length === 0 ? (
            <div className="px-3 py-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-lg">
              Belum ada bucket tersimpan. Buat bucket baru atau muat preset kampus di bawah.
            </div>
          ) : (
            <ul className="space-y-1">
              {buckets.map((bucket) => {
                const isSelected = bucket.id === activeBucketId;
                const itemCount = stats.itemCountByBucket[bucket.id] ?? 0;

                return (
                  <li key={bucket.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectBucket(bucket.id);
                        onCloseMobile();
                      }}
                      aria-current={isSelected ? 'page' : undefined}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F766E] ${
                        isSelected
                          ? 'bg-[#E6F4F1] text-[#0F766E] font-bold'
                          : 'text-slate-700 hover:bg-slate-100/80 hover:text-slate-900 font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Database
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-[#0F766E]' : 'text-slate-400'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="truncate">{bucket.name}</span>
                      </span>
                      <span
                        className={`text-xs font-mono tabular-nums shrink-0 ${
                          isSelected ? 'text-[#0F766E] font-semibold' : 'text-slate-500'
                        }`}
                      >
                        {itemCount}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        <footer className="p-4 border-t border-slate-200 bg-slate-50/70 space-y-3">
          <button
            type="button"
            onClick={onLoadPresets}
            disabled={isLoadingPresets}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0F766E]"
          >
            <Layers className="w-3.5 h-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
            <span>
              {isLoadingPresets ? 'Memuat preset...' : 'Muat Preset 5 Bucket Kampus'}
            </span>
          </button>

          <p
            data-testid="storage-summary"
            className="text-xs text-slate-600 leading-relaxed tabular-nums"
          >
            Total terpakai:{' '}
            <span className="font-semibold text-slate-800 font-mono">
              {formatBytes(stats.totalBytes)}
            </span>{' '}
            di <span className="font-semibold text-slate-800">{stats.bucketCount}</span>{' '}
            bucket
          </p>
        </footer>
      </aside>
    </>
  );
}
