'use client';

import { useEffect, useRef, useState } from 'react';
import { Scissors } from 'lucide-react';
import {
  formatTimestampDisplay,
  generateFilmstripThumbnails,
} from '@/lib/frame-extractor';

interface TrimRangeSliderProps {
  videoUrl: string;
  duration: number;
  startSec: number;
  endSec: number;
  currentTime: number;
  disabled?: boolean;
  onChangeRange: (nextStart: number, nextEnd: number) => void;
  onSeekPreview?: (sec: number) => void;
}

const THUMB_COUNT = 10;

type DragMode = 'start' | 'end' | 'window' | 'scrub' | null;

export function TrimRangeSlider({
  videoUrl,
  duration,
  startSec,
  endSec,
  currentTime,
  disabled = false,
  onChangeRange,
  onSeekPreview,
}: TrimRangeSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [thumbs, setThumbs] = useState<Array<string | null>>(() =>
    Array(THUMB_COUNT).fill(null)
  );
  const [dragMode, setDragMode] = useState<DragMode>(null);

  const windowOriginRef = useRef<{
    pointerSec: number;
    origStart: number;
    origEnd: number;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    generateFilmstripThumbnails(
      videoUrl,
      THUMB_COUNT,
      controller.signal,
      (idx, dataUrl) => {
        setThumbs((prev) => {
          const next = [...prev];
          next[idx] = dataUrl;
          return next;
        });
      }
    );
    return () => controller.abort();
  }, [videoUrl]);

  const safeDuration = Math.max(0.2, duration);
  const clampedStart = Math.max(0, Math.min(startSec, safeDuration - 0.2));
  const clampedEnd = Math.max(
    clampedStart + 0.2,
    Math.min(endSec, safeDuration)
  );

  const startPct = (clampedStart / safeDuration) * 100;
  const endPct = (clampedEnd / safeDuration) * 100;
  const playheadPct = Math.max(
    0,
    Math.min(100, (currentTime / safeDuration) * 100)
  );

  const secFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return Number((ratio * safeDuration).toFixed(1));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragMode || disabled) return;
    const sec = secFromClientX(e.clientX);

    if (dragMode === 'start') {
      const nextStart = Math.max(
        0,
        Math.min(sec, Number((clampedEnd - 0.2).toFixed(1)))
      );
      onChangeRange(nextStart, clampedEnd);
      onSeekPreview?.(nextStart);
    } else if (dragMode === 'end') {
      const nextEnd = Math.min(
        safeDuration,
        Math.max(sec, Number((clampedStart + 0.2).toFixed(1)))
      );
      onChangeRange(clampedStart, nextEnd);
      onSeekPreview?.(nextEnd);
    } else if (dragMode === 'window' && windowOriginRef.current) {
      const { pointerSec, origStart, origEnd } = windowOriginRef.current;
      const winLen = origEnd - origStart;
      const delta = sec - pointerSec;
      const nextStart = Math.max(
        0,
        Math.min(safeDuration - winLen, Number((origStart + delta).toFixed(1)))
      );
      const nextEnd = Number((nextStart + winLen).toFixed(1));
      onChangeRange(nextStart, nextEnd);
      onSeekPreview?.(nextStart);
    } else if (dragMode === 'scrub') {
      onSeekPreview?.(sec);
    }
  };

  const stopDrag = () => {
    setDragMode(null);
    windowOriginRef.current = null;
  };

  const tooltipText =
    dragMode === 'start'
      ? formatTimestampDisplay(clampedStart)
      : dragMode === 'end'
      ? formatTimestampDisplay(clampedEnd)
      : dragMode === 'window'
      ? `${formatTimestampDisplay(clampedStart)} — ${formatTimestampDisplay(clampedEnd)}`
      : dragMode === 'scrub'
      ? formatTimestampDisplay(currentTime)
      : null;

  const tooltipPct =
    dragMode === 'start'
      ? startPct
      : dragMode === 'end'
      ? endPct
      : dragMode === 'window'
      ? (startPct + endPct) / 2
      : playheadPct;

  return (
    <div className="flex flex-col gap-1.5 select-none">
      <div
        ref={trackRef}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        onPointerDown={(e) => {
          if (disabled) return;
          setDragMode('scrub');
          e.currentTarget.setPointerCapture(e.pointerId);
          onSeekPreview?.(secFromClientX(e.clientX));
        }}
        className="relative h-16 w-full touch-none cursor-pointer"
      >
        {/* Live Floating Timestamp Tooltip */}
        {tooltipText && (
          <div
            style={{ left: `${Math.max(8, Math.min(92, tooltipPct))}%` }}
            className="pointer-events-none absolute -top-8 z-40 -translate-x-1/2 whitespace-nowrap rounded-md bg-[var(--accent-primary)] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[var(--accent-ink)] shadow-lg"
          >
            {tooltipText}
          </div>
        )}

        {/* Filmstrip Thumbnail Strip */}
        <div className="grid h-full w-full grid-cols-10 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
          {thumbs.map((src, idx) => (
            <div
              key={idx}
              className="h-full w-full overflow-hidden border-r border-white/10 last:border-r-0"
            >
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={src}
                  alt=""
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full animate-pulse bg-slate-800/80" />
              )}
            </div>
          ))}
        </div>

        {/* Dimmed Outside-Trim Masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-0 rounded-l-xl bg-black/68"
          style={{ width: `${startPct}%` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 right-0 rounded-r-xl bg-black/68"
          style={{ width: `${Math.max(0, 100 - endPct)}%` }}
        />

        {/* Active Trim Frame Border + Draggable Top Window Bar */}
        <div
          style={{
            left: `${startPct}%`,
            width: `${Math.max(0, endPct - startPct)}%`,
          }}
          className="pointer-events-none absolute top-0 bottom-0 z-10 border-y-[3px] border-[var(--accent-primary)]"
        >
          <div
            onPointerDown={(e) => {
              if (disabled) return;
              e.stopPropagation();
              windowOriginRef.current = {
                pointerSec: secFromClientX(e.clientX),
                origStart: clampedStart,
                origEnd: clampedEnd,
              };
              setDragMode('window');
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            className="pointer-events-auto absolute -top-[3px] left-3 right-3 h-3.5 cursor-grab active:cursor-grabbing"
          />
        </div>

        {/* Live Playhead Needle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 z-20 -translate-x-1/2 flex flex-col items-center"
          style={{ left: `${playheadPct}%` }}
        >
          <div className="h-2 w-2.5 rounded-b-sm bg-white shadow" />
          <div className="w-[2px] flex-1 bg-white shadow-[0_0_4px_rgba(0,0,0,0.9)]" />
        </div>

        {/* Left Scissors Handle (Start) */}
        <button
          type="button"
          disabled={disabled}
          aria-label="Trim start"
          onPointerDown={(e) => {
            if (disabled) return;
            e.stopPropagation();
            setDragMode('start');
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          style={{ left: `${startPct}%` }}
          className="absolute top-0 bottom-0 z-30 -translate-x-1/2 flex w-5 items-center justify-center rounded-l-md bg-[var(--accent-primary)] text-[var(--accent-ink)] shadow-lg cursor-ew-resize hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Scissors className="h-3.5 w-3.5 rotate-90" />
        </button>

        {/* Right Scissors Handle (End) */}
        <button
          type="button"
          disabled={disabled}
          aria-label="Trim end"
          onPointerDown={(e) => {
            if (disabled) return;
            e.stopPropagation();
            setDragMode('end');
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          style={{ left: `${endPct}%` }}
          className="absolute top-0 bottom-0 z-30 -translate-x-1/2 flex w-5 items-center justify-center rounded-r-md bg-[var(--accent-primary)] text-[var(--accent-ink)] shadow-lg cursor-ew-resize hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <Scissors className="h-3.5 w-3.5 -rotate-90" />
        </button>
      </div>

      {/* Footer Timestamp Strip */}
      <div className="flex items-center justify-between font-mono-code text-[10px] text-[var(--text-muted)]">
        <span>{formatTimestampDisplay(clampedStart)}</span>
        <span>{formatTimestampDisplay(clampedEnd)}</span>
      </div>
    </div>
  );
}
