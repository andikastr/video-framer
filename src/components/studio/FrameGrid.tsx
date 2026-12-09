'use client';

import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { Download, ZoomIn } from 'lucide-react';
import { useLocale } from '@/components/Providers';
import { ExtractedFrame } from '@/lib/frame-extractor';

interface FrameGridProps {
  frames: ExtractedFrame[];
  selectedIds: string[];
  errorIds: string[];
  captions: Record<string, string>;
  annotatedUrls: Record<string, string>;
  thumbMinWidth: number;
  onToggleSelect: (id: string) => void;
  onZoom: (frameId: string) => void;
  onDownloadSingle: (frame: ExtractedFrame) => void;
}

export function FrameGrid({
  frames,
  selectedIds,
  errorIds,
  captions,
  annotatedUrls,
  thumbMinWidth,
  onToggleSelect,
  onZoom,
  onDownloadSingle,
}: FrameGridProps) {
  const { t } = useLocale();

  return (
    <div
      className="grid gap-3.5"
      style={
        {
          gridTemplateColumns: `repeat(auto-fill, minmax(var(--vf-thumb-min, ${thumbMinWidth}px), 1fr))`,
          '--vf-thumb-min': `${thumbMinWidth}px`,
        } as CSSProperties
      }
    >
      {frames.map((frame) => {
        const orderIndex = selectedIds.indexOf(frame.id);
        const isSelected = orderIndex >= 0;
        const isError = errorIds.includes(frame.id);
        const isEdited = Boolean(annotatedUrls[frame.id]);
        const caption = captions[frame.id]?.trim();
        const displayUrl = annotatedUrls[frame.id] ?? frame.objectUrl;

        return (
          <motion.div
            key={frame.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.22 }}
            role="button"
            tabIndex={0}
            onClick={() => onToggleSelect(frame.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggleSelect(frame.id);
              }
            }}
            className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border-2 transition-all ${
              isError
                ? 'border-rose-500 bg-rose-500/5 shadow-md shadow-rose-500/10'
                : isSelected
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/8 shadow-md shadow-[var(--accent-primary)]/12'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--text-muted)]'
            }`}
          >
            {/* 16:9 Clean Visual-First Thumbnail */}
            <div className="relative aspect-video w-full overflow-hidden bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={displayUrl}
                alt={frame.filename}
                loading="lazy"
                className="h-full w-full object-contain"
              />

              {/* Top-Left Status Badges (ERROR / EDITED) */}
              {(isError || isEdited) && (
                <div className="absolute top-2 left-2 flex items-center gap-1">
                  {isError && (
                    <span className="rounded-md bg-rose-600 px-2 py-0.5 font-mono-code text-[10px] font-bold text-white shadow">
                      {t.studio.card.errorTag}
                    </span>
                  )}
                  {isEdited && (
                    <span className="rounded-md bg-sky-600/90 px-2 py-0.5 font-mono-code text-[10px] font-bold text-white shadow">
                      {t.studio.card.editedTag}
                    </span>
                  )}
                </div>
              )}

              {/* Top-Right Click-Order Badge */}
              <div
                className={`absolute top-2 right-2 flex h-7 min-w-7 items-center justify-center rounded-md px-2 font-mono-code text-xs font-bold transition-all ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)] shadow-md'
                    : 'border border-white/45 bg-black/50 text-transparent opacity-0 group-hover:opacity-100'
                }`}
              >
                {isSelected ? `#${orderIndex + 1}` : ''}
              </div>

              {/* Hover-Only Quick Actions */}
              <div className="absolute right-2 bottom-2 flex items-center gap-1.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
                <button
                  type="button"
                  title={t.studio.card.downloadPng}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownloadSingle(frame);
                  }}
                  className="rounded-md border border-white/25 bg-black/80 p-1.5 text-white hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t.studio.card.zoom}
                  onClick={(e) => {
                    e.stopPropagation();
                    onZoom(frame.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-white/25 bg-black/80 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                  <span>{t.studio.card.zoom}</span>
                </button>
              </div>
            </div>

            {/* Single Compact Metadata Row */}
            <div className="flex flex-col gap-0.5 px-3 py-2">
              <div className="flex items-center justify-between gap-2 font-mono-code text-[11px]">
                <div className="flex items-center gap-1.5 truncate text-[var(--text-primary)] font-medium">
                  <span>
                    #{frame.index} · {frame.timestampDisplay}
                  </span>
                  {frame.isManual && (
                    <span className="rounded bg-[var(--accent-primary)]/15 px-1.5 py-0.5 text-[9px] font-bold text-[var(--accent-primary)]">
                      {t.studio.card.manualTag}
                    </span>
                  )}
                </div>
                <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                  {frame.index === 1 && !frame.isManual
                    ? t.studio.card.initialFrame
                    : frame.isManual
                    ? 'SNAP'
                    : `G ${frame.globalPct.toFixed(1)}% · T ${frame.tilePct.toFixed(1)}%`}
                </span>
              </div>

              {caption && (
                <div className="truncate text-xs text-[var(--accent-primary)] font-medium">
                  {caption}
                </div>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
