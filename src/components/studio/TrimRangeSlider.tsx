'use client';

import { useRef } from 'react';
import { formatTimestampDisplay } from '@/lib/frame-extractor';

interface TrimRangeSliderProps {
  duration: number;
  startSec: number;
  endSec: number;
  currentTime: number;
  disabled?: boolean;
  onChangeRange: (nextStart: number, nextEnd: number) => void;
  onSeekPreview?: (sec: number) => void;
}

export function TrimRangeSlider({
  duration,
  startSec,
  endSec,
  currentTime,
  disabled = false,
  onChangeRange,
  onSeekPreview,
}: TrimRangeSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<'start' | 'end' | null>(null);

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
    if (!draggingRef.current || disabled) return;
    const sec = secFromClientX(e.clientX);
    if (draggingRef.current === 'start') {
      const nextStart = Math.min(sec, Number((clampedEnd - 0.2).toFixed(1)));
      onChangeRange(Math.max(0, nextStart), clampedEnd);
      onSeekPreview?.(Math.max(0, nextStart));
    } else {
      const nextEnd = Math.max(sec, Number((clampedStart + 0.2).toFixed(1)));
      onChangeRange(clampedStart, Math.min(safeDuration, nextEnd));
      onSeekPreview?.(Math.min(safeDuration, nextEnd));
    }
  };

  const stopDrag = () => {
    draggingRef.current = null;
  };

  return (
    <div className="flex flex-col gap-1.5 select-none">
      <div
        ref={trackRef}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDrag}
        onPointerCancel={stopDrag}
        className="relative flex h-7 w-full items-center touch-none"
      >
        {/* Base Track */}
        <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)]" />

        {/* Selected Range Highlight */}
        <div
          className="absolute h-1.5 rounded-full bg-[var(--accent-primary)]"
          style={{
            left: `${startPct}%`,
            width: `${Math.max(0, endPct - startPct)}%`,
          }}
        />

        {/* Live Playhead Indicator */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 w-0.5 bg-[var(--text-primary)]/70"
          style={{ left: `${playheadPct}%` }}
        />

        {/* Start Handle */}
        <button
          type="button"
          disabled={disabled}
          aria-label="Trim start"
          onPointerDown={(e) => {
            if (disabled) return;
            draggingRef.current = 'start';
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          style={{ left: `${startPct}%` }}
          className="absolute -translate-x-1/2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--accent-ink)] bg-[var(--accent-primary)] shadow-md cursor-ew-resize hover:scale-110 disabled:opacity-45 transition-transform"
        />

        {/* End Handle */}
        <button
          type="button"
          disabled={disabled}
          aria-label="Trim end"
          onPointerDown={(e) => {
            if (disabled) return;
            draggingRef.current = 'end';
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          style={{ left: `${endPct}%` }}
          className="absolute -translate-x-1/2 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[var(--accent-ink)] bg-[var(--accent-primary)] shadow-md cursor-ew-resize hover:scale-110 disabled:opacity-45 transition-transform"
        />
      </div>

      <div className="flex items-center justify-between font-mono-code text-[10px] text-[var(--text-muted)]">
        <span>{formatTimestampDisplay(clampedStart)}</span>
        <span>{formatTimestampDisplay(clampedEnd)}</span>
      </div>
    </div>
  );
}
