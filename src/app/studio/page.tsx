'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckSquare,
  Film,
  PanelLeft,
  PanelRight,
  XCircle,
} from 'lucide-react';
import { useLocale } from '@/components/Providers';
import { TopControls } from '@/components/TopControls';
import { VideoDropzone } from '@/components/studio/VideoDropzone';
import { SourceSidebar } from '@/components/studio/SourceSidebar';
import {
  ExtractionSummary,
  LiveScanBanner,
} from '@/components/studio/LiveScanBanner';
import { FrameGrid } from '@/components/studio/FrameGrid';
import { SequenceExportRail } from '@/components/studio/SequenceExportRail';
import { LightboxModal } from '@/components/studio/LightboxModal';
import {
  ExtractedFrame,
  ExtractionProgress,
  SensitivityKey,
  captureManualFrame,
  extractFramesFromVideo,
  parseTimeToSeconds,
} from '@/lib/frame-extractor';
import {
  ExportFrameItem,
  exportToDocx,
  exportToExcel,
  exportToZip,
  triggerBlobDownload,
} from '@/lib/exporters';
import {
  AnnotationShape,
  renderAnnotatedPngBlob,
} from '@/lib/annotations';

function stripExtension(name: string): string {
  const idx = name.lastIndexOf('.');
  return idx > 0 ? name.slice(0, idx) : name;
}

export default function StudioPage() {
  const { t, locale } = useLocale();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoMeta, setVideoMeta] = useState<{
    width: number;
    height: number;
    duration: number;
  } | null>(null);
  const [dropError, setDropError] = useState<string | null>(null);

  // Extraction config
  const [fps, setFps] = useState<number>(2);
  const [sensitivity, setSensitivity] = useState<SensitivityKey>('medium');
  const [startTimeInput, setStartTimeInput] = useState<string>('');
  const [endTimeInput, setEndTimeInput] = useState<string>('');
  const [configError, setConfigError] = useState<string | null>(null);

  // Layout toggles
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [queueOpen, setQueueOpen] = useState<boolean>(true);

  // Extraction runtime state
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [progress, setProgress] = useState<ExtractionProgress | null>(null);
  const [summary, setSummary] = useState<ExtractionSummary | null>(null);

  // Frames & selection
  const [frames, setFrames] = useState<ExtractedFrame[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [errorIds, setErrorIds] = useState<string[]>([]);
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [annotationsById, setAnnotationsById] = useState<
    Record<string, AnnotationShape[]>
  >({});
  const [annotatedAssets, setAnnotatedAssets] = useState<
    Record<string, { blob: Blob; url: string }>
  >({});
  const [gridFilter, setGridFilter] = useState<'all' | 'selected' | 'error'>('all');
  const [thumbMinWidth, setThumbMinWidth] = useState<number>(240);
  const [lightboxIdx, setLightboxIdx] = useState<number>(-1);

  // Export state
  const [documentTitle, setDocumentTitle] = useState<string>('Video Frames');
  const [exportingKind, setExportingKind] = useState<
    'zip' | 'xlsx' | 'docx' | null
  >(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const revokeFrames = useCallback((list: ExtractedFrame[]) => {
    for (const f of list) {
      URL.revokeObjectURL(f.objectUrl);
    }
  }, []);

  const revokeAnnotatedAssets = useCallback(
    (assets: Record<string, { blob: Blob; url: string }>) => {
      for (const entry of Object.values(assets)) {
        URL.revokeObjectURL(entry.url);
      }
    },
    []
  );

  // Warn before closing/reloading tab if extracted frames exist
  useEffect(() => {
    if (frames.length === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = t.studio.leaveWarning;
      return t.studio.leaveWarning;
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [frames.length, t.studio.leaveWarning]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const handleFileSelected = (file: File) => {
    setDropError(null);
    setConfigError(null);

    if (videoUrl) URL.revokeObjectURL(videoUrl);
    revokeFrames(frames);
    revokeAnnotatedAssets(annotatedAssets);

    const url = URL.createObjectURL(file);
    setVideoFile(file);
    setVideoUrl(url);
    setVideoMeta(null);
    setFrames([]);
    setSelectedIds([]);
    setErrorIds([]);
    setCaptions({});
    setAnnotationsById({});
    setAnnotatedAssets({});
    setGridFilter('all');
    setSidebarOpen(true);
    setQueueOpen(true);
    setStartTimeInput('');
    setEndTimeInput('');
    setProgress(null);
    setSummary(null);
    setDocumentTitle(stripExtension(file.name));
  };

  const handleChangeVideo = () => {
    abortRef.current?.abort();
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    revokeFrames(frames);
    revokeAnnotatedAssets(annotatedAssets);
    setVideoFile(null);
    setVideoUrl(null);
    setVideoMeta(null);
    setFrames([]);
    setSelectedIds([]);
    setErrorIds([]);
    setCaptions({});
    setAnnotationsById({});
    setAnnotatedAssets({});
    setProgress(null);
    setSummary(null);
    setConfigError(null);
  };

  const handleVideoLoadedMetadata = () => {
    const v = videoRef.current;
    if (!v) return;
    if (!v.videoWidth || !v.videoHeight) {
      setDropError(t.studio.dropzone.unsupported);
      handleChangeVideo();
      return;
    }
    setVideoMeta({
      width: v.videoWidth,
      height: v.videoHeight,
      duration: Number.isFinite(v.duration) ? v.duration : 0,
    });
  };

  const handleVideoError = () => {
    setDropError(t.studio.dropzone.unsupported);
    handleChangeVideo();
  };

  const handleExtract = async () => {
    if (!videoUrl) return;
    setConfigError(null);

    let startSec: number | null = null;
    let endSec: number | null = null;
    try {
      startSec = parseTimeToSeconds(startTimeInput);
      endSec = parseTimeToSeconds(endTimeInput);
    } catch {
      setConfigError(t.studio.config.invalidTime);
      return;
    }

    if (startSec !== null && endSec !== null && startSec >= endSec) {
      setConfigError(t.studio.config.invalidRange);
      return;
    }

    revokeFrames(frames);
    revokeAnnotatedAssets(annotatedAssets);
    setFrames([]);
    setSelectedIds([]);
    setErrorIds([]);
    setCaptions({});
    setAnnotationsById({});
    setAnnotatedAssets({});
    setGridFilter('all');
    setSummary(null);
    setIsExtracting(true);
    setProgress({
      sampledCount: 0,
      totalEstimated: 1,
      keptCount: 0,
      skippedCount: 0,
      currentSec: startSec ?? 0,
      lastGlobalPct: 100,
      lastTilePct: 100,
      lastDecision: 'kept',
    });

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const result = await extractFramesFromVideo({
        videoUrl,
        fps: fps > 0 ? fps : 2,
        startSec,
        endSec,
        sensitivity,
        signal: controller.signal,
        onProgress: (p) => setProgress(p),
        onFrameKept: (frame) => {
          setFrames((prev) => [...prev, frame]);
        },
      });
      setSummary({
        sampledCount: result.sampledCount,
        keptCount: result.keptCount,
        skippedCount: result.skippedCount,
      });
      showToast(
        `${t.studio.progress.done} (${result.keptCount} ${t.studio.progress.kept})`
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        showToast(t.studio.progress.cancelled);
      } else if (err instanceof Error && err.message === 'INVALID_RANGE') {
        setConfigError(t.studio.config.invalidRange);
      } else {
        setConfigError(t.studio.dropzone.unsupported);
      }
    } finally {
      setIsExtracting(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleManualCapture = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      const manualFrame = await captureManualFrame(v, frames.length + 1);
      setFrames((prev) => {
        const merged = [...prev, manualFrame].sort(
          (a, b) => a.timestampSec - b.timestampSec
        );
        return merged.map((f, idx) => ({ ...f, index: idx + 1 }));
      });
      setSelectedIds((prev) => [...prev, manualFrame.id]);
      showToast(
        `${t.studio.player.capturedToast} (${manualFrame.timestampDisplay})`
      );
    } catch {
      showToast(t.studio.dropzone.unsupported);
    }
  };

  const toggleSelect = useCallback(
    (id: string) => {
      const isSelected = selectedIds.includes(id);
      if (isSelected) {
        setSelectedIds((prev) => prev.filter((x) => x !== id));
        if (errorIds.includes(id)) {
          const nextErrors = errorIds.filter((x) => x !== id);
          setErrorIds(nextErrors);
          if (nextErrors.length === 0 && gridFilter === 'error') {
            setGridFilter('all');
          }
        }
      } else {
        setSelectedIds((prev) => [...prev, id]);
      }
    },
    [errorIds, gridFilter, selectedIds]
  );

  const toggleError = useCallback(
    (id: string) => {
      const exists = errorIds.includes(id);
      if (!exists) {
        setErrorIds((prev) => [...prev, id]);
        if (!selectedIds.includes(id)) {
          setSelectedIds((prev) => [...prev, id]);
        }
      } else {
        const nextErrors = errorIds.filter((x) => x !== id);
        setErrorIds(nextErrors);
        if (nextErrors.length === 0 && gridFilter === 'error') {
          setGridFilter('all');
        }
      }
    },
    [errorIds, gridFilter, selectedIds]
  );

  const handleSaveAnnotations = useCallback(
    async (frameId: string, shapes: AnnotationShape[]) => {
      setAnnotationsById((prev) => {
        if (shapes.length === 0) {
          const next = { ...prev };
          delete next[frameId];
          return next;
        }
        return { ...prev, [frameId]: shapes };
      });

      if (shapes.length === 0) {
        setAnnotatedAssets((prev) => {
          const existing = prev[frameId];
          if (existing) URL.revokeObjectURL(existing.url);
          const next = { ...prev };
          delete next[frameId];
          return next;
        });
        return;
      }

      const targetFrame = frames.find((f) => f.id === frameId);
      if (!targetFrame) return;

      try {
        const bakedBlob = await renderAnnotatedPngBlob(targetFrame.blob, shapes);
        const bakedUrl = URL.createObjectURL(bakedBlob);
        setAnnotatedAssets((prev) => {
          const existing = prev[frameId];
          if (existing) URL.revokeObjectURL(existing.url);
          return { ...prev, [frameId]: { blob: bakedBlob, url: bakedUrl } };
        });
      } catch {
        // Keep shapes state even if preview baking fails
      }
    },
    [frames]
  );

  const handleSelectAll = () => {
    setSelectedIds(frames.map((f) => f.id));
  };

  const handleClearSelection = () => {
    setSelectedIds([]);
    setErrorIds([]);
    if (gridFilter === 'error') {
      setGridFilter('all');
    }
  };

  const handleReorder = (fromIdx: number, toIdx: number) => {
    setSelectedIds((prev) => {
      if (
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= prev.length ||
        toIdx >= prev.length
      ) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleSortByTimestamp = () => {
    const frameMap = new Map(frames.map((f) => [f.id, f]));
    setSelectedIds((prev) =>
      [...prev].sort((a, b) => {
        const fa = frameMap.get(a);
        const fb = frameMap.get(b);
        return (fa?.timestampSec ?? 0) - (fb?.timestampSec ?? 0);
      })
    );
  };

  const handleUpdateCaption = useCallback((id: string, value: string) => {
    setCaptions((prev) => ({ ...prev, [id]: value }));
  }, []);

  const selectedFrames = useMemo(() => {
    const map = new Map(frames.map((f) => [f.id, f]));
    return selectedIds
      .map((id) => map.get(id))
      .filter((f): f is ExtractedFrame => Boolean(f));
  }, [frames, selectedIds]);

  const annotatedUrls = useMemo(() => {
    const urls: Record<string, string> = {};
    for (const [id, entry] of Object.entries(annotatedAssets)) {
      urls[id] = entry.url;
    }
    return urls;
  }, [annotatedAssets]);

  const visibleGridFrames = useMemo(() => {
    if (gridFilter === 'selected') {
      const selectedSet = new Set(selectedIds);
      return frames.filter((f) => selectedSet.has(f.id));
    }
    if (gridFilter === 'error') {
      const errorSet = new Set(errorIds);
      return frames.filter((f) => errorSet.has(f.id));
    }
    return frames;
  }, [errorIds, frames, gridFilter, selectedIds]);

  const exportItems: ExportFrameItem[] = useMemo(
    () =>
      selectedFrames.map((frame, idx) => ({
        frame,
        blob: annotatedAssets[frame.id]?.blob ?? frame.blob,
        caption: captions[frame.id] ?? '',
        order: idx + 1,
        isError: errorIds.includes(frame.id),
      })),
    [annotatedAssets, captions, errorIds, selectedFrames]
  );

  const runExport = async (kind: 'zip' | 'xlsx' | 'docx') => {
    if (exportItems.length === 0) {
      showToast(t.studio.exportDock.noSelection);
      return;
    }
    setExportingKind(kind);
    try {
      const baseName =
        documentTitle.trim() ||
        (videoFile ? stripExtension(videoFile.name) : 'video_frames');

      if (kind === 'zip') {
        await exportToZip(exportItems, baseName);
        showToast(t.studio.exportDock.zipSuccess);
      } else if (kind === 'xlsx') {
        await exportToExcel(exportItems, baseName, locale);
        showToast(t.studio.exportDock.excelSuccess);
      } else {
        await exportToDocx(exportItems, documentTitle, baseName, locale);
        showToast(t.studio.exportDock.docxSuccess);
      }
    } catch {
      showToast(t.studio.exportDock.exportError);
    } finally {
      setExportingKind(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-12">
      {/* Studio Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.studio.backHome}</span>
            </Link>

            <div className="flex items-center gap-2 min-w-0">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-ink)]">
                <Film className="h-3.5 w-3.5" />
              </span>
              <span className="font-display text-sm sm:text-base font-bold truncate">
                {t.brand}
              </span>
              <span className="hidden md:inline font-mono-code text-xs text-[var(--text-muted)]">
                / {t.studio.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {videoUrl && (
              <div className="hidden sm:flex items-center gap-1.5 mr-1">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((s) => !s)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    sidebarOpen
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <PanelLeft className="h-3.5 w-3.5" />
                  <span>{t.studio.workspace.toggleSidebar}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setQueueOpen((q) => !q)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    queueOpen
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <PanelRight className="h-3.5 w-3.5" />
                  <span>
                    {t.studio.workspace.toggleQueue} ({selectedIds.length})
                  </span>
                </button>
              </div>
            )}
            <TopControls compact />
          </div>
        </div>
      </header>

      {/* Main Content */}
      {!videoUrl || !videoFile ? (
        <main className="flex-1 px-4 sm:px-8">
          <VideoDropzone
            onFileSelected={handleFileSelected}
            error={dropError}
          />
        </main>
      ) : (
        <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-4 px-4 pt-4 sm:px-6">
          {/* TOP FULL-WIDTH BOX: Video Player & Extraction Config */}
          <SourceSidebar
            videoRef={videoRef}
            videoUrl={videoUrl}
            videoName={videoFile.name}
            videoMeta={videoMeta}
            fps={fps}
            setFps={setFps}
            sensitivity={sensitivity}
            setSensitivity={setSensitivity}
            startTimeInput={startTimeInput}
            setStartTimeInput={setStartTimeInput}
            endTimeInput={endTimeInput}
            setEndTimeInput={setEndTimeInput}
            isExtracting={isExtracting}
            hasFrames={frames.length > 0}
            collapsed={!sidebarOpen}
            onToggleCollapse={() => setSidebarOpen((s) => !s)}
            configError={configError}
            onExtract={handleExtract}
            onCancel={handleCancel}
            onChangeVideo={handleChangeVideo}
            onManualCapture={handleManualCapture}
            onVideoLoadedMetadata={handleVideoLoadedMetadata}
            onVideoError={handleVideoError}
          />

          {/* BOTTOM 2-COLUMN SPLIT: Contact Sheet (Left) + Sequence & Export (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Bottom Left Box: Contact Sheet */}
            <section
              className={`${
                queueOpen ? 'lg:col-span-7 xl:col-span-8' : 'lg:col-span-12'
              } flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] h-[72vh] min-h-[480px] lg:h-[calc(100vh-110px)] overflow-hidden`}
            >
              {/* Contact Sheet Header Toolbar */}
              {frames.length > 0 && (
                <div className="shrink-0 flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
                  <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5">
                    <button
                      type="button"
                      onClick={() => setGridFilter('all')}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                        gridFilter === 'all'
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {t.studio.toolbar.tabAll} ({frames.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setGridFilter('selected')}
                      className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                        gridFilter === 'selected'
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {t.studio.toolbar.tabSelected} ({selectedIds.length})
                    </button>
                    {errorIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setGridFilter('error')}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                          gridFilter === 'error'
                            ? 'bg-rose-600 text-white'
                            : 'text-rose-600 dark:text-rose-400 hover:bg-rose-500/10'
                        }`}
                      >
                        {t.studio.toolbar.tabError} ({errorIds.length})
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 text-xs text-[var(--text-muted)]">
                      <span>{t.studio.toolbar.thumbSize}</span>
                      <input
                        type="range"
                        min={180}
                        max={460}
                        step={20}
                        value={thumbMinWidth}
                        onChange={(e) =>
                          setThumbMinWidth(Number(e.target.value))
                        }
                        className="w-20 accent-[var(--accent-primary)]"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">
                        {t.studio.toolbar.selectAll}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={selectedIds.length === 0}
                      onClick={handleClearSelection}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-rose-400 disabled:opacity-40 transition-colors"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">
                        {t.studio.toolbar.clearSelection}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* Contact Sheet Body */}
              <div className="flex flex-1 min-h-0 flex-col gap-4 overflow-y-auto p-4">
                <LiveScanBanner
                  isExtracting={isExtracting}
                  progress={progress}
                  summary={summary}
                  sidebarOpen={sidebarOpen}
                  onCancel={handleCancel}
                  onDismissSummary={() => setSummary(null)}
                  onCollapseSidebar={() => setSidebarOpen(false)}
                />

                {visibleGridFrames.length > 0 ? (
                  <FrameGrid
                    frames={visibleGridFrames}
                    selectedIds={selectedIds}
                    errorIds={errorIds}
                    captions={captions}
                    annotatedUrls={annotatedUrls}
                    thumbMinWidth={thumbMinWidth}
                    onToggleSelect={toggleSelect}
                    onZoom={(frameId) => {
                      const idx = frames.findIndex((f) => f.id === frameId);
                      if (idx >= 0) setLightboxIdx(idx);
                    }}
                    onDownloadSingle={(frame) =>
                      triggerBlobDownload(
                        annotatedAssets[frame.id]?.blob ?? frame.blob,
                        frame.filename
                      )
                    }
                  />
                ) : !isExtracting ? (
                  <div className="my-auto flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-6 py-16 text-center">
                    <p className="font-display text-lg font-bold text-[var(--text-primary)]">
                      {gridFilter === 'selected'
                        ? t.studio.selectedPanel.emptyTitle
                        : t.studio.toolbar.emptyFramesTitle}
                    </p>
                    <p className="mt-2 max-w-md text-xs sm:text-sm text-[var(--text-muted)]">
                      {gridFilter === 'selected'
                        ? t.studio.selectedPanel.emptyDesc
                        : t.studio.toolbar.emptyFramesDesc}
                    </p>
                  </div>
                ) : null}
              </div>
            </section>

            {/* Bottom Right Box: Sequence & Export */}
            {queueOpen && (
              <div className="lg:col-span-5 xl:col-span-4">
                <SequenceExportRail
                  selectedFrames={selectedFrames}
                  errorIds={errorIds}
                  captions={captions}
                  annotatedUrls={annotatedUrls}
                  documentTitle={documentTitle}
                  setDocumentTitle={setDocumentTitle}
                  exportingKind={exportingKind}
                  onUpdateCaption={handleUpdateCaption}
                  onReorder={handleReorder}
                  onRemove={(id) => toggleSelect(id)}
                  onToggleError={toggleError}
                  onClearAll={handleClearSelection}
                  onSortByTimestamp={handleSortByTimestamp}
                  onZoom={(frameId) => {
                    const idx = frames.findIndex((f) => f.id === frameId);
                    if (idx >= 0) setLightboxIdx(idx);
                  }}
                  onExportZip={() => runExport('zip')}
                  onExportExcel={() => runExport('xlsx')}
                  onExportDocx={() => runExport('docx')}
                />
              </div>
            )}
          </div>
        </main>
      )}

      {/* Studio Inspection Lightbox */}
      {lightboxIdx >= 0 && (
        <LightboxModal
          frames={frames}
          currentIdx={lightboxIdx}
          selectedIds={selectedIds}
          errorIds={errorIds}
          captions={captions}
          annotatedUrls={annotatedUrls}
          annotationsById={annotationsById}
          onClose={() => setLightboxIdx(-1)}
          onNavigate={(idx) => setLightboxIdx(idx)}
          onToggleSelect={toggleSelect}
          onToggleError={toggleError}
          onUpdateCaption={handleUpdateCaption}
          onSaveAnnotations={handleSaveAnnotations}
          onDownloadSingle={(frame) =>
            triggerBlobDownload(
              annotatedAssets[frame.id]?.blob ?? frame.blob,
              frame.filename
            )
          }
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-[95] rounded-xl border border-[var(--accent-primary)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
