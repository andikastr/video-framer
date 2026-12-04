'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Maximize2, Square, X } from 'lucide-react';
import { useLocale } from '@/components/Providers';
import {
  ExtractionProgress,
  formatTimestampDisplay,
} from '@/lib/frame-extractor';

export interface ExtractionSummary {
  sampledCount: number;
  keptCount: number;
  skippedCount: number;
}

interface LiveScanBannerProps {
  isExtracting: boolean;
  progress: ExtractionProgress | null;
  summary: ExtractionSummary | null;
  sidebarOpen: boolean;
  onCancel: () => void;
  onDismissSummary: () => void;
  onCollapseSidebar: () => void;
}

export function LiveScanBanner({
  isExtracting,
  progress,
  summary,
  sidebarOpen,
  onCancel,
  onDismissSummary,
  onCollapseSidebar,
}: LiveScanBannerProps) {
  const { t } = useLocale();

  const pct =
    progress && progress.totalEstimated > 0
      ? Math.min(
          100,
          Math.round((progress.sampledCount / progress.totalEstimated) * 100)
        )
      : 0;

  return (
    <AnimatePresence mode="wait">
      {isExtracting && progress && (
        <motion.div
          key="live-scan"
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
          className="rounded-2xl border border-[var(--accent-primary)]/50 bg-[var(--bg-surface)] p-4 shadow-lg"
        >
          <div className="grid gap-4 sm:grid-cols-12 sm:items-center">
            {/* Live Preview Thumbnail */}
            <div className="sm:col-span-4 relative aspect-video overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
              {progress.previewDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={progress.previewDataUrl}
                  alt="Live scan frame"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center font-mono-code text-xs text-slate-400">
                  INIT...
                </div>
              )}

              <div className="absolute top-2 left-2 flex items-center gap-1.5 rounded bg-black/80 px-2 py-0.5 font-mono-code text-[10px] font-semibold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                <span>{formatTimestampDisplay(progress.currentSec)}</span>
              </div>

              <span
                className={`absolute bottom-2 right-2 rounded px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                  progress.lastDecision === 'kept'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-slate-800/90 text-slate-200'
                }`}
              >
                {progress.lastDecision === 'kept'
                  ? t.studio.progress.keptStamp
                  : t.studio.progress.droppedStamp}
              </span>
            </div>

            {/* Live Progress & Metrics */}
            <div className="sm:col-span-8 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    {t.studio.progress.liveScanBadge}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-code text-sm font-bold text-[var(--text-primary)]">
                    {pct}%
                  </span>
                  <button
                    type="button"
                    onClick={onCancel}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    <span>{t.studio.config.cancelBtn}</span>
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                <div
                  className="h-full bg-[var(--accent-primary)] transition-[width] duration-150"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Stats Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-code text-xs text-[var(--text-muted)]">
                <div className="flex flex-wrap gap-3">
                  <span>
                    {t.studio.progress.sampled}:{' '}
                    <strong className="text-[var(--text-primary)]">
                      {progress.sampledCount}
                    </strong>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {t.studio.progress.kept}:{' '}
                    <strong>{progress.keptCount}</strong>
                  </span>
                  <span>
                    {t.studio.progress.skipped}:{' '}
                    <strong>{progress.skippedCount}</strong>
                  </span>
                </div>

                <div className="flex gap-3 text-[11px]">
                  <span>G {progress.lastGlobalPct.toFixed(1)}%</span>
                  <span>T {progress.lastTilePct.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {!isExtracting && summary && (
        <motion.div
          key="scan-summary"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
              {t.studio.progress.summaryTitle}:
            </span>
            <span className="font-mono-code text-xs text-[var(--text-primary)]">
              <strong>{summary.keptCount}</strong> {t.studio.progress.kept} ·{' '}
              <strong>{summary.skippedCount}</strong>{' '}
              {t.studio.progress.duplicatesRemoved} (
              {summary.sampledCount > 0
                ? Math.round((summary.skippedCount / summary.sampledCount) * 100)
                : 0}
              %)
            </span>
          </div>

          <div className="flex items-center gap-2">
            {sidebarOpen && (
              <button
                type="button"
                onClick={onCollapseSidebar}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
              >
                <Maximize2 className="h-3 w-3" />
                <span>{t.studio.progress.expandCanvas}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onDismissSummary}
              aria-label="Dismiss summary"
              className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
