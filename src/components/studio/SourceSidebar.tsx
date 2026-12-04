'use client';

import { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Play,
  RefreshCw,
  RotateCcw,
  Square,
} from 'lucide-react';
import { useLocale } from '@/components/Providers';
import {
  SensitivityKey,
  formatTimestampDisplay,
  parseTimeToSeconds,
} from '@/lib/frame-extractor';
import { TrimRangeSlider } from '@/components/studio/TrimRangeSlider';

interface SourceSidebarProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  videoUrl: string;
  videoName: string;
  videoMeta: { width: number; height: number; duration: number } | null;
  fps: number;
  setFps: (fps: number) => void;
  sensitivity: SensitivityKey;
  setSensitivity: (s: SensitivityKey) => void;
  startTimeInput: string;
  setStartTimeInput: (v: string) => void;
  endTimeInput: string;
  setEndTimeInput: (v: string) => void;
  isExtracting: boolean;
  hasFrames: boolean;
  collapsed: boolean;
  onToggleCollapse: () => void;
  configError: string | null;
  onExtract: () => void;
  onCancel: () => void;
  onChangeVideo: () => void;
  onManualCapture: () => void;
  onVideoLoadedMetadata: () => void;
  onVideoError: () => void;
}

const FPS_PRESETS = [0.5, 1, 2, 3, 5];

export function SourceSidebar({
  videoRef,
  videoUrl,
  videoName,
  videoMeta,
  fps,
  setFps,
  sensitivity,
  setSensitivity,
  startTimeInput,
  setStartTimeInput,
  endTimeInput,
  setEndTimeInput,
  isExtracting,
  hasFrames,
  collapsed,
  onToggleCollapse,
  configError,
  onExtract,
  onCancel,
  onChangeVideo,
  onManualCapture,
  onVideoLoadedMetadata,
  onVideoError,
}: SourceSidebarProps) {
  const { t } = useLocale();
  const [currentTime, setCurrentTime] = useState(0);

  const duration = videoMeta?.duration ?? 0;

  let parsedStart = 0;
  try {
    parsedStart = parseTimeToSeconds(startTimeInput) ?? 0;
  } catch {
    parsedStart = 0;
  }

  let parsedEnd = duration;
  try {
    parsedEnd = parseTimeToSeconds(endTimeInput) ?? duration;
  } catch {
    parsedEnd = duration;
  }

  const selectedDuration = Math.max(0, parsedEnd - parsedStart);
  const isTrimmed =
    duration > 0 && (parsedStart > 0.05 || parsedEnd < duration - 0.05);

  return (
    <section className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span
            className="truncate font-display text-sm sm:text-base font-bold text-[var(--text-primary)] max-w-[240px] sm:max-w-md"
            title={videoName}
          >
            {videoName}
          </span>
          {videoMeta && (
            <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-0.5 font-mono-code text-[11px] text-[var(--text-muted)]">
              {videoMeta.width}×{videoMeta.height} ·{' '}
              {formatTimestampDisplay(videoMeta.duration)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onChangeVideo}
            disabled={isExtracting}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-45 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t.studio.player.changeVideo}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>{t.studio.config.expandDeck}</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>{t.studio.config.collapseDeck}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Expanded Horizontal 2-Column Body */}
      {!collapsed && (
        <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-12">
          {/* Left Half: Video Preview Player + Playhead + Trim Slider */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black aspect-video flex items-center justify-center">
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                playsInline
                preload="metadata"
                onLoadedMetadata={onVideoLoadedMetadata}
                onPlay={(e) => {
                  const v = e.currentTarget;
                  if (
                    isTrimmed &&
                    (v.currentTime < parsedStart - 0.05 ||
                      v.currentTime >= parsedEnd - 0.05)
                  ) {
                    v.currentTime = parsedStart;
                  }
                }}
                onTimeUpdate={(e) => {
                  const v = e.currentTarget;
                  if (!v.paused && isTrimmed && v.currentTime >= parsedEnd) {
                    v.pause();
                    v.currentTime = parsedEnd;
                    setCurrentTime(parsedEnd);
                    return;
                  }
                  setCurrentTime(v.currentTime);
                }}
                onError={onVideoError}
                className="h-full w-full object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-code text-xs text-[var(--text-muted)]">
                {t.studio.player.currentTime}:{' '}
                <strong className="text-[var(--text-primary)]">
                  {formatTimestampDisplay(currentTime)}
                </strong>
              </span>

              <button
                type="button"
                disabled={!videoMeta}
                onClick={onManualCapture}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/10 px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/20 disabled:opacity-45 transition-colors"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{t.studio.player.captureManual}</span>
              </button>
            </div>

            {videoMeta && duration > 0 && (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {t.studio.config.trimRangeLabel}
                  </span>
                  <span className="font-mono-code text-[var(--accent-primary)]">
                    {t.studio.config.selectedDurationLabel}:{' '}
                    {formatTimestampDisplay(selectedDuration)}
                  </span>
                </div>
                <TrimRangeSlider
                  key={videoUrl}
                  videoUrl={videoUrl}
                  duration={duration}
                  startSec={parsedStart}
                  endSec={parsedEnd}
                  currentTime={currentTime}
                  disabled={isExtracting}
                  onChangeRange={(s, e) => {
                    setStartTimeInput(
                      s <= 0 ? '' : formatTimestampDisplay(s)
                    );
                    setEndTimeInput(
                      e >= duration - 0.1 ? '' : formatTimestampDisplay(e)
                    );
                  }}
                  onSeekPreview={(sec) => {
                    if (videoRef.current && !isExtracting) {
                      videoRef.current.currentTime = sec;
                    }
                  }}
                />
              </div>
            )}
          </div>

          {/* Right Half: Trim Inputs, FPS, Sensitivity, Extract CTA */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-4">
              {/* Precision Start / End Inputs */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-[var(--text-primary)]">
                      {t.studio.config.startLabel}
                    </label>
                    <button
                      type="button"
                      disabled={isExtracting || !videoMeta}
                      onClick={() =>
                        setStartTimeInput(formatTimestampDisplay(currentTime))
                      }
                      className="font-mono-code text-[11px] text-[var(--accent-primary)] hover:underline disabled:opacity-45"
                    >
                      {t.studio.player.setStart}
                    </button>
                  </div>
                  <input
                    type="text"
                    disabled={isExtracting}
                    value={startTimeInput}
                    onChange={(e) => setStartTimeInput(e.target.value)}
                    placeholder="00:00:00.0"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono-code text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="text-xs font-semibold text-[var(--text-primary)]">
                      {t.studio.config.endLabel}
                    </label>
                    <div className="flex items-center gap-2">
                      {(startTimeInput || endTimeInput) && (
                        <button
                          type="button"
                          disabled={isExtracting}
                          onClick={() => {
                            setStartTimeInput('');
                            setEndTimeInput('');
                          }}
                          title={t.studio.config.resetRange}
                          className="text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
                        >
                          <RotateCcw className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isExtracting || !videoMeta}
                        onClick={() =>
                          setEndTimeInput(formatTimestampDisplay(currentTime))
                        }
                        className="font-mono-code text-[11px] text-[var(--accent-primary)] hover:underline disabled:opacity-45"
                      >
                        {t.studio.player.setEnd}
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    disabled={isExtracting}
                    value={endTimeInput}
                    onChange={(e) => setEndTimeInput(e.target.value)}
                    placeholder={t.studio.config.endPlaceholder}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono-code text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Sampling FPS */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                  {t.studio.config.fpsLabel}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {FPS_PRESETS.map((val) => (
                    <button
                      key={val}
                      type="button"
                      disabled={isExtracting}
                      onClick={() => setFps(val)}
                      className={`rounded-lg border px-3 py-1.5 font-mono-code text-xs transition-colors ${
                        fps === val
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)] font-bold'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {val} fps
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0.1}
                    max={30}
                    step={0.5}
                    disabled={isExtracting}
                    value={fps}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) setFps(v);
                    }}
                    className="w-20 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-mono-code text-xs text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Sensitivity */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[var(--text-primary)]">
                  {t.studio.config.sensitivityLabel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as SensitivityKey[]).map(
                    (key) => {
                      const info = t.studio.config.sensitivities[key];
                      const active = sensitivity === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          disabled={isExtracting}
                          onClick={() => setSensitivity(key)}
                          className={`rounded-xl border p-2.5 text-left transition-colors ${
                            active
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--text-muted)]'
                          }`}
                        >
                          <div
                            className={`text-xs font-bold ${
                              active
                                ? 'text-[var(--accent-primary)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {info.label}
                          </div>
                          <div className="mt-0.5 text-[11px] leading-tight text-[var(--text-muted)]">
                            {info.desc}
                          </div>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              {configError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">
                  {configError}
                </div>
              )}

              {!isExtracting ? (
                <button
                  type="button"
                  disabled={!videoMeta}
                  onClick={onExtract}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-3 text-sm font-bold text-[var(--accent-ink)] shadow-md shadow-[var(--accent-primary)]/20 hover:bg-[var(--accent-hover)] disabled:opacity-45 transition-colors"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>
                    {hasFrames
                      ? t.studio.config.reextractBtn
                      : t.studio.config.extractBtn}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/15 px-5 py-3 text-sm font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/25 transition-colors"
                >
                  <Square className="h-4 w-4 fill-current" />
                  <span>{t.studio.config.cancelBtn}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
