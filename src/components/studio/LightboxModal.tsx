'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  PanelRight,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLocale } from '@/components/Providers';
import { ExtractedFrame } from '@/lib/frame-extractor';

interface LightboxModalProps {
  frames: ExtractedFrame[];
  currentIdx: number;
  selectedIds: string[];
  captions: Record<string, string>;
  onClose: () => void;
  onNavigate: (nextIdx: number) => void;
  onToggleSelect: (id: string) => void;
  onUpdateCaption: (id: string, value: string) => void;
  onDownloadSingle: (frame: ExtractedFrame) => void;
}

type ZoomLevel = 'fit' | '100' | '200';
type CompareMode = 'off' | 'wipe' | 'side';

const ZOOM_SCALE: Record<ZoomLevel, number> = {
  fit: 1,
  '100': 1.65,
  '200': 2.6,
};

export function LightboxModal({
  frames,
  currentIdx,
  selectedIds,
  captions,
  onClose,
  onNavigate,
  onToggleSelect,
  onUpdateCaption,
  onDownloadSingle,
}: LightboxModalProps) {
  const { t } = useLocale();
  const frame = frames[currentIdx];
  const prevFrame = currentIdx > 0 ? frames[currentIdx - 1] : null;

  const [zoom, setZoom] = useState<ZoomLevel>('fit');
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [compare, setCompare] = useState<CompareMode>('off');
  const [wipePct, setWipePct] = useState<number>(50);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(true);

  const dragPanRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);
  const wipeContainerRef = useRef<HTMLDivElement>(null);
  const draggingWipeRef = useRef<boolean>(false);
  const filmstripRef = useRef<HTMLDivElement>(null);

  const resetZoomPan = useCallback(() => {
    setZoom('fit');
    setPan({ x: 0, y: 0 });
  }, []);

  const navigateTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= frames.length) return;
      resetZoomPan();
      if (nextIdx === 0) setCompare('off');
      onNavigate(nextIdx);
    },
    [frames.length, onNavigate, resetZoomPan]
  );

  // Auto-scroll active thumbnail in filmstrip
  useEffect(() => {
    const strip = filmstripRef.current;
    if (!strip) return;
    const activeBtn = strip.querySelector<HTMLElement>(
      `[data-film-idx="${currentIdx}"]`
    );
    activeBtn?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [currentIdx]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!frame) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (isTyping) return;

      if (e.key === 'ArrowLeft' && currentIdx > 0) {
        navigateTo(currentIdx - 1);
      } else if (e.key === 'ArrowRight' && currentIdx < frames.length - 1) {
        navigateTo(currentIdx + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        onToggleSelect(frame.id);
      } else if (e.key === '+' || e.key === '=') {
        setCompare('off');
        setZoom((z) => (z === 'fit' ? '100' : '200'));
      } else if (e.key === '-') {
        setZoom((z) => {
          if (z === '200') return '100';
          setPan({ x: 0, y: 0 });
          return 'fit';
        });
      } else if (e.key === '0') {
        resetZoomPan();
      } else if (e.key.toLowerCase() === 'c' && prevFrame) {
        resetZoomPan();
        setCompare((c) => (c === 'off' ? 'wipe' : 'off'));
      } else if (e.key.toLowerCase() === 'i') {
        setInspectorOpen((o) => !o);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentIdx,
    frame,
    frames.length,
    navigateTo,
    onClose,
    onToggleSelect,
    prevFrame,
    resetZoomPan,
  ]);

  if (!frame) return null;

  const orderIdx = selectedIds.indexOf(frame.id);
  const isSelected = orderIdx >= 0;
  const scale = compare === 'off' ? ZOOM_SCALE[zoom] : 1;

  const updateWipeFromClientX = (clientX: number) => {
    const rect = wipeContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setWipePct(pct);
  };

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[90] flex flex-col bg-[#080B12]/96 text-slate-100 backdrop-blur-md select-none"
    >
      {/* Top Studio Inspection Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <span className="font-mono-code text-sm font-bold text-white">
            #{frame.index} · {frame.timestampDisplay}
          </span>
          <span className="hidden md:inline font-mono-code text-xs text-slate-400">
            {frame.width}×{frame.height}
          </span>
          {isSelected && (
            <span className="rounded-md bg-[var(--accent-primary)] px-2 py-0.5 font-mono-code text-xs font-bold text-[var(--accent-ink)]">
              {t.studio.lightbox.orderLabel} #{orderIdx + 1}
            </span>
          )}
        </div>

        {/* Center Controls: Zoom + Compare */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Zoom Presets */}
          <div className="inline-flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5 font-mono-code text-xs">
            <button
              type="button"
              onClick={() => {
                setCompare('off');
                resetZoomPan();
              }}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                zoom === 'fit' && compare === 'off'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)] font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.studio.lightbox.fit}
            </button>
            <button
              type="button"
              onClick={() => {
                setCompare('off');
                setZoom('100');
              }}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                zoom === '100' && compare === 'off'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)] font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              100%
            </button>
            <button
              type="button"
              onClick={() => {
                setCompare('off');
                setZoom('200');
              }}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                zoom === '200' && compare === 'off'
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)] font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              200%
            </button>
          </div>

          {/* Compare Controls */}
          {prevFrame && (
            <div className="inline-flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  resetZoomPan();
                  setCompare((c) => (c === 'off' ? 'wipe' : 'off'));
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition-colors ${
                  compare !== 'off'
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)] font-bold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{t.studio.lightbox.compare}</span>
              </button>

              {compare !== 'off' && (
                <>
                  <button
                    type="button"
                    onClick={() => setCompare('wipe')}
                    className={`rounded-md px-2 py-1 font-mono-code text-[11px] ${
                      compare === 'wipe'
                        ? 'bg-white/20 text-white font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.studio.lightbox.wipeMode}
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompare('side')}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono-code text-[11px] ${
                      compare === 'side'
                        ? 'bg-white/20 text-white font-semibold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Columns2 className="h-3 w-3" />
                    <span className="hidden sm:inline">
                      {t.studio.lightbox.sideBySideMode}
                    </span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setInspectorOpen((o) => !o)}
            title={t.studio.lightbox.inspector}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
              inspectorOpen
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/20 text-white'
                : 'border-white/15 bg-white/5 text-slate-300 hover:text-white'
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {t.studio.lightbox.inspector}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onDownloadSingle(frame)}
            title={t.studio.lightbox.download}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.studio.lightbox.close}
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 hover:bg-white/15"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Inspection Workspace + Toggleable Inspector */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Main Image Stage */}
        <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6">
          {/* Floating Prev / Next Arrows */}
          {currentIdx > 0 && (
            <button
              type="button"
              onClick={() => navigateTo(currentIdx - 1)}
              aria-label={t.studio.lightbox.prev}
              className="absolute left-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/20 bg-black/70 p-2.5 text-white hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          )}
          {currentIdx < frames.length - 1 && (
            <button
              type="button"
              onClick={() => navigateTo(currentIdx + 1)}
              aria-label={t.studio.lightbox.next}
              className="absolute right-3 top-1/2 z-20 -translate-y-1/2 rounded-full border border-white/20 bg-black/70 p-2.5 text-white hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] transition-colors"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}

          {/* Mode 1: Normal Zoom & Pan */}
          {compare === 'off' && (
            <div
              onWheel={(e) => {
                if (e.deltaY < 0) {
                  setZoom((z) => (z === 'fit' ? '100' : '200'));
                } else {
                  setZoom((z) => {
                    if (z === '200') return '100';
                    setPan({ x: 0, y: 0 });
                    return 'fit';
                  });
                }
              }}
              onPointerDown={(e) => {
                if (scale <= 1) return;
                dragPanRef.current = {
                  active: true,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: pan.x,
                  origY: pan.y,
                };
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const drag = dragPanRef.current;
                if (!drag?.active) return;
                setPan({
                  x: drag.origX + (e.clientX - drag.startX),
                  y: drag.origY + (e.clientY - drag.startY),
                });
              }}
              onPointerUp={() => {
                if (dragPanRef.current) dragPanRef.current.active = false;
              }}
              className={`flex h-full w-full items-center justify-center overflow-hidden ${
                scale > 1 ? 'cursor-grab active:cursor-grabbing' : ''
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={frame.objectUrl}
                alt={frame.filename}
                draggable={false}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
                }}
                className="max-h-full max-w-full rounded-lg object-contain shadow-2xl transition-transform duration-150 ease-out"
              />
            </div>
          )}

          {/* Mode 2: Before/After Wipe Slider */}
          {compare === 'wipe' && prevFrame && (
            <div
              ref={wipeContainerRef}
              onPointerMove={(e) => {
                if (draggingWipeRef.current) updateWipeFromClientX(e.clientX);
              }}
              onPointerUp={() => {
                draggingWipeRef.current = false;
              }}
              onPointerCancel={() => {
                draggingWipeRef.current = false;
              }}
              className="relative flex h-full max-h-full w-full max-w-5xl items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black"
            >
              {/* Underlying Current Frame */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={frame.objectUrl}
                alt={frame.filename}
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />

              {/* Clipped Previous Frame */}
              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{ clipPath: `inset(0 ${100 - wipePct}% 0 0)` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prevFrame.objectUrl}
                  alt={prevFrame.filename}
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              {/* Corner Labels */}
              <span className="pointer-events-none absolute top-3 left-3 rounded bg-black/80 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-200">
                {t.studio.lightbox.prevFrameLabel} #{prevFrame.index}
              </span>
              <span className="pointer-events-none absolute top-3 right-3 rounded bg-[var(--accent-primary)] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[var(--accent-ink)]">
                {t.studio.lightbox.currFrameLabel} #{frame.index}
              </span>

              {/* Draggable Divider Line */}
              <div
                onPointerDown={(e) => {
                  draggingWipeRef.current = true;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateWipeFromClientX(e.clientX);
                }}
                style={{ left: `${wipePct}%` }}
                className="absolute top-0 bottom-0 z-20 -translate-x-1/2 flex w-6 cursor-ew-resize items-center justify-center"
              >
                <div className="h-full w-0.5 bg-[var(--accent-primary)] shadow-lg" />
                <div className="absolute flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[var(--accent-primary)] text-[var(--accent-ink)] shadow-xl">
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>
          )}

          {/* Mode 3: Side-by-Side */}
          {compare === 'side' && prevFrame && (
            <div className="grid h-full w-full grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="relative flex h-full items-center justify-center overflow-hidden rounded-xl border border-white/15 bg-black p-2">
                <span className="absolute top-3 left-3 z-10 rounded bg-black/80 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-200">
                  {t.studio.lightbox.prevFrameLabel} #{prevFrame.index} ·{' '}
                  {prevFrame.timestampDisplay}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={prevFrame.objectUrl}
                  alt={prevFrame.filename}
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              <div className="relative flex h-full items-center justify-center overflow-hidden rounded-xl border border-[var(--accent-primary)]/60 bg-black p-2">
                <span className="absolute top-3 left-3 z-10 rounded bg-[var(--accent-primary)] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[var(--accent-ink)]">
                  {t.studio.lightbox.currFrameLabel} #{frame.index} ·{' '}
                  {frame.timestampDisplay}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={frame.objectUrl}
                  alt={frame.filename}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            </div>
          )}

          {/* Subtle Zoom Indicator Pill */}
          {compare === 'off' && scale > 1 && (
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full border border-white/15 bg-black/80 px-3 py-1 font-mono-code text-[11px] text-white">
              <ZoomIn className="h-3 w-3 text-[var(--accent-primary)]" />
              <span>{zoom}%</span>
              <button
                type="button"
                onClick={resetZoomPan}
                className="pointer-events-auto text-slate-300 hover:text-white"
              >
                <ZoomOut className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* Toggleable Right Inspector Panel */}
        {inspectorOpen && (
          <aside className="hidden md:flex w-80 shrink-0 flex-col justify-between border-l border-white/10 bg-[#0D121D] p-4 overflow-y-auto">
            <div className="flex flex-col gap-4">
              {/* Select CTA */}
              <button
                type="button"
                onClick={() => onToggleSelect(frame.id)}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                    : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>
                  {isSelected
                    ? `${t.studio.lightbox.unselect} (#${orderIdx + 1})`
                    : t.studio.lightbox.select}
                </span>
              </button>

              {/* Optional Frame Notes */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  {t.studio.lightbox.captionLabel}
                </label>
                <textarea
                  rows={3}
                  value={captions[frame.id] ?? ''}
                  onChange={(e) => onUpdateCaption(frame.id, e.target.value)}
                  placeholder={t.studio.selectedPanel.captionPlaceholder}
                  className="w-full resize-none rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              {/* Technical Telemetry */}
              <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 flex flex-col gap-2.5">
                <div className="font-mono-code text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {t.studio.lightbox.telemetryTitle}
                </div>
                <div className="flex justify-between font-mono-code text-xs">
                  <span className="text-slate-400">Timestamp</span>
                  <span className="text-white">{frame.timestampDisplay}</span>
                </div>
                <div className="flex justify-between font-mono-code text-xs">
                  <span className="text-slate-400">
                    {t.studio.player.resolution}
                  </span>
                  <span className="text-white">
                    {frame.width}×{frame.height}
                  </span>
                </div>
                <div className="flex justify-between font-mono-code text-xs">
                  <span className="text-slate-400">
                    {t.studio.lightbox.sourceLabel}
                  </span>
                  <span className="text-white">
                    {frame.isManual
                      ? t.studio.lightbox.manualCapture
                      : t.studio.lightbox.autoDedup}
                  </span>
                </div>

                {!frame.isManual && (
                  <div className="pt-2 border-t border-white/10 flex flex-col gap-2 font-mono-code text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        {t.studio.card.global}
                      </span>
                      <span className="text-sky-400">
                        {frame.globalPct.toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        {t.studio.card.tile} (8×8)
                      </span>
                      <span className="text-[var(--accent-primary)]">
                        {frame.tilePct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 font-mono-code text-[10px] leading-relaxed text-slate-400">
              <div className="font-semibold text-slate-300 mb-1">
                {t.studio.lightbox.shortcutsTitle}
              </div>
              {t.studio.lightbox.hint}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Filmstrip Navigator */}
      <div className="border-t border-white/10 bg-black/75 px-4 py-2.5">
        <div
          ref={filmstripRef}
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {frames.map((item, idx) => {
            const isCurrent = idx === currentIdx;
            const itemOrder = selectedIds.indexOf(item.id);
            const itemSel = itemOrder >= 0;

            return (
              <button
                key={item.id}
                data-film-idx={idx}
                type="button"
                onClick={() => navigateTo(idx)}
                className={`relative aspect-video h-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                  isCurrent
                    ? 'border-[var(--accent-primary)] scale-105 shadow-md'
                    : 'border-white/15 opacity-60 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.objectUrl}
                  alt={item.filename}
                  className="h-full w-full object-cover"
                />
                {itemSel && (
                  <span className="absolute top-0.5 right-0.5 rounded bg-[var(--accent-primary)] px-1 font-mono-code text-[9px] font-bold text-[var(--accent-ink)]">
                    #{itemOrder + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
