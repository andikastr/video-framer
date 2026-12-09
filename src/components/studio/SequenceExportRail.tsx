'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Clock,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  GripVertical,
  Loader2,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useLocale } from '@/components/Providers';
import { ExtractedFrame } from '@/lib/frame-extractor';

interface SequenceExportRailProps {
  selectedFrames: ExtractedFrame[];
  errorIds: string[];
  captions: Record<string, string>;
  annotatedUrls: Record<string, string>;
  documentTitle: string;
  setDocumentTitle: (v: string) => void;
  exportingKind: 'zip' | 'xlsx' | 'docx' | null;
  onUpdateCaption: (id: string, value: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onRemove: (id: string) => void;
  onToggleError: (id: string) => void;
  onClearAll: () => void;
  onSortByTimestamp: () => void;
  onZoom: (id: string) => void;
  onExportZip: () => void;
  onExportExcel: () => void;
  onExportDocx: () => void;
}

export function SequenceExportRail({
  selectedFrames,
  errorIds,
  captions,
  annotatedUrls,
  documentTitle,
  setDocumentTitle,
  exportingKind,
  onUpdateCaption,
  onReorder,
  onRemove,
  onToggleError,
  onClearAll,
  onSortByTimestamp,
  onZoom,
  onExportZip,
  onExportExcel,
  onExportDocx,
}: SequenceExportRailProps) {
  const { t } = useLocale();
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  return (
    <aside className="flex w-full flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] h-[72vh] min-h-[480px] lg:h-[calc(100vh-110px)] lg:sticky lg:top-[73px] overflow-hidden">
      {/* Rail Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
            {t.studio.toolbar.queueTitle}
          </h2>
          <span className="rounded-md bg-[var(--accent-primary)]/15 px-2 py-0.5 font-mono-code text-xs font-bold text-[var(--accent-primary)]">
            {selectedFrames.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={selectedFrames.length < 2}
            onClick={onSortByTimestamp}
            title={t.studio.toolbar.sortTimestamp}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-40 transition-colors"
          >
            <Clock className="h-3 w-3 text-[var(--accent-primary)]" />
            <span className="hidden sm:inline">TS</span>
          </button>
          <button
            type="button"
            disabled={selectedFrames.length === 0}
            onClick={onClearAll}
            title={t.studio.toolbar.clearSelection}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:border-rose-400 hover:text-rose-500 disabled:opacity-40 transition-colors"
          >
            <XCircle className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Scrollable Queue List */}
      <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5">
        {selectedFrames.length === 0 ? (
          <div className="my-auto flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-10 text-center">
            <p className="font-display text-sm font-bold text-[var(--text-primary)]">
              {t.studio.selectedPanel.emptyTitle}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              {t.studio.selectedPanel.emptyDesc}
            </p>
          </div>
        ) : (
          selectedFrames.map((frame, idx) => {
            const isOver = overIdx === idx && dragIdx !== idx;
            const isError = errorIds.includes(frame.id);
            const displayUrl = annotatedUrls[frame.id] ?? frame.objectUrl;
            return (
              <div
                key={frame.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (overIdx !== idx) setOverIdx(idx);
                }}
                onDragLeave={() => {
                  if (overIdx === idx) setOverIdx(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIdx !== null && dragIdx !== idx) {
                    onReorder(dragIdx, idx);
                  }
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                onDragEnd={() => {
                  setDragIdx(null);
                  setOverIdx(null);
                }}
                className={`flex flex-col gap-2 rounded-xl border bg-[var(--bg-canvas)] p-2.5 transition-all ${
                  isOver
                    ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/30'
                    : isError
                    ? 'border-rose-500/70 bg-rose-500/5'
                    : 'border-[var(--border-subtle)]'
                } ${dragIdx === idx ? 'opacity-55' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="cursor-grab text-[var(--text-muted)] hover:text-[var(--text-primary)] active:cursor-grabbing shrink-0"
                    aria-hidden="true"
                  >
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>

                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--accent-primary)] font-mono-code text-[11px] font-bold text-[var(--accent-ink)]">
                    {idx + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() => onZoom(frame.id)}
                    className="relative aspect-video w-16 shrink-0 overflow-hidden rounded border border-[var(--border-subtle)] bg-black"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={displayUrl}
                      alt={frame.filename}
                      className="h-full w-full object-contain"
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-code text-[11px] font-semibold text-[var(--text-primary)]">
                        {frame.timestampDisplay}
                      </span>
                      {isError && (
                        <span className="rounded bg-rose-600 px-1.5 py-0.5 font-mono-code text-[9px] font-bold text-white">
                          {t.studio.card.errorTag}
                        </span>
                      )}
                    </div>
                    <div className="truncate font-mono-code text-[10px] text-[var(--text-muted)]">
                      #{frame.index} · {frame.width}×{frame.height}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      title={
                        isError
                          ? t.studio.selectedPanel.unmarkError
                          : t.studio.selectedPanel.markError
                      }
                      onClick={() => onToggleError(frame.id)}
                      className={`rounded border p-1 transition-colors ${
                        isError
                          ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-700'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-rose-400 hover:text-rose-500'
                      }`}
                    >
                      <AlertTriangle className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      title={t.studio.selectedPanel.moveUp}
                      onClick={() => onReorder(idx, idx - 1)}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-35"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === selectedFrames.length - 1}
                      title={t.studio.selectedPanel.moveDown}
                      onClick={() => onReorder(idx, idx + 1)}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-35"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title={t.studio.selectedPanel.remove}
                      onClick={() => onRemove(frame.id)}
                      className="rounded border border-rose-500/30 bg-rose-500/10 p-1 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={captions[frame.id] ?? ''}
                  onChange={(e) => onUpdateCaption(frame.id, e.target.value)}
                  placeholder={t.studio.selectedPanel.captionPlaceholder}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>
            );
          })
        )}
      </div>

      {/* Pinned Export Dock */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 flex flex-col gap-3">
        <div>
          <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
            {t.studio.exportDock.docTitleLabel}
          </label>
          <input
            type="text"
            value={documentTitle}
            onChange={(e) => setDocumentTitle(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={selectedFrames.length === 0 || exportingKind !== null}
            onClick={onExportZip}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl bg-[var(--accent-primary)] px-2 py-2.5 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] disabled:opacity-45 transition-colors"
          >
            {exportingKind === 'zip' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FolderArchive className="h-4 w-4" />
            )}
            <span>.ZIP</span>
          </button>

          <button
            type="button"
            disabled={selectedFrames.length === 0 || exportingKind !== null}
            onClick={onExportExcel}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-45 transition-colors"
          >
            {exportingKind === 'xlsx' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            )}
            <span>.XLSX</span>
          </button>

          <button
            type="button"
            disabled={selectedFrames.length === 0 || exportingKind !== null}
            onClick={onExportDocx}
            className="inline-flex flex-col items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-45 transition-colors"
          >
            {exportingKind === 'docx' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileText className="h-4 w-4 text-sky-600 dark:text-sky-400" />
            )}
            <span>.DOCX</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
