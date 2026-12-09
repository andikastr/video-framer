'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Download,
  Eraser,
  EyeOff,
  Hand,
  Highlighter,
  Paintbrush,
  PanelRight,
  Pencil,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Square,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useLocale } from '@/components/Providers';
import { ExtractedFrame } from '@/lib/frame-extractor';
import {
  ANNOTATION_COLORS,
  AnnotationShape,
  AnnotationTool,
  STROKE_PRESETS,
  drawAnnotationsOnContext,
  findHitShapeIndex,
} from '@/lib/annotations';

interface LightboxModalProps {
  frames: ExtractedFrame[];
  currentIdx: number;
  selectedIds: string[];
  errorIds: string[];
  captions: Record<string, string>;
  annotatedUrls: Record<string, string>;
  annotationsById: Record<string, AnnotationShape[]>;
  onClose: () => void;
  onNavigate: (nextIdx: number) => void;
  onToggleSelect: (id: string) => void;
  onToggleError: (id: string) => void;
  onUpdateCaption: (id: string, value: string) => void;
  onSaveAnnotations: (frameId: string, shapes: AnnotationShape[]) => void;
  onDownloadSingle: (frame: ExtractedFrame) => void;
}

type ZoomLevel = 'fit' | '100' | '200';
type CompareMode = 'off' | 'wipe' | 'side';

const ZOOM_SCALE: Record<ZoomLevel, number> = {
  fit: 1,
  '100': 1.65,
  '200': 2.6,
};

function makeShapeId(): string {
  return `ann-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function Tip({
  label,
  shortcut,
  align = 'center',
  side = 'bottom',
  children,
}: {
  label: string;
  shortcut?: string;
  align?: 'center' | 'right' | 'left';
  side?: 'bottom' | 'right' | 'left';
  children: React.ReactNode;
}) {
  const posClass =
    side === 'right'
      ? 'left-full top-1/2 -translate-y-1/2 ml-2'
      : side === 'left'
      ? 'right-full top-1/2 -translate-y-1/2 mr-2'
      : align === 'right'
      ? 'top-full right-0 mt-2'
      : align === 'left'
      ? 'top-full left-0 mt-2'
      : 'top-full left-1/2 -translate-x-1/2 mt-2';

  return (
    <span className="relative group/tip inline-flex">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute z-[95] flex items-center gap-1.5 whitespace-nowrap rounded-md border border-white/15 bg-slate-950/95 px-2 py-1 text-[11px] font-medium text-slate-100 shadow-xl opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100 group-focus-within/tip:opacity-100 ${posClass}`}
      >
        <span>{label}</span>
        {shortcut && (
          <kbd className="rounded bg-white/15 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-white">
            {shortcut}
          </kbd>
        )}
      </span>
    </span>
  );
}

export function LightboxModal({
  frames,
  currentIdx,
  selectedIds,
  errorIds,
  captions,
  annotatedUrls,
  annotationsById,
  onClose,
  onNavigate,
  onToggleSelect,
  onToggleError,
  onUpdateCaption,
  onSaveAnnotations,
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

  // Annotation state
  const [annotateOpen, setAnnotateOpen] = useState<boolean>(false);
  const [activeTool, setActiveTool] = useState<AnnotationTool>('rect');
  const [activeColor, setActiveColor] = useState<string>(ANNOTATION_COLORS[0]);
  const [strokeWidth, setStrokeWidth] = useState<number>(STROKE_PRESETS[1].value);
  const [draftShape, setDraftShape] = useState<AnnotationShape | null>(null);
  const [undoStacks, setUndoStacks] = useState<
    Record<string, AnnotationShape[][]>
  >({});
  const [redoStacks, setRedoStacks] = useState<
    Record<string, AnnotationShape[][]>
  >({});
  const [pendingText, setPendingText] = useState<{
    x: number;
    y: number;
    value: string;
  } | null>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);
  const erasingRef = useRef<{ active: boolean; snapshotPushed: boolean }>({
    active: false,
    snapshotPushed: false,
  });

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

  const frameShapes = useMemo(
    () => (frame ? annotationsById[frame.id] ?? [] : []),
    [annotationsById, frame]
  );
  const frameUndo = useMemo(
    () => (frame ? undoStacks[frame.id] ?? [] : []),
    [undoStacks, frame]
  );
  const frameRedo = useMemo(
    () => (frame ? redoStacks[frame.id] ?? [] : []),
    [redoStacks, frame]
  );

  // Exact pixel-locked dimensions for the image + annotation canvas (zero object-contain letterbox)
  const { fitW, fitH } = useMemo(() => {
    if (!frame || stageSize.width <= 0 || stageSize.height <= 0) {
      return { fitW: 0, fitH: 0 };
    }
    const imgRatio = frame.width / Math.max(1, frame.height);
    const availW = Math.max(1, stageSize.width - 16);
    const availH = Math.max(1, stageSize.height - 16);
    let w = availW;
    let h = availW / imgRatio;
    if (h > availH) {
      h = availH;
      w = availH * imgRatio;
    }
    return { fitW: Math.floor(w), fitH: Math.floor(h) };
  }, [frame, stageSize.height, stageSize.width]);

  const resetZoomPan = useCallback(() => {
    setZoom('fit');
    setPan({ x: 0, y: 0 });
  }, []);

  const navigateTo = useCallback(
    (nextIdx: number) => {
      if (nextIdx < 0 || nextIdx >= frames.length) return;
      resetZoomPan();
      setDraftShape(null);
      setPendingText(null);
      if (nextIdx === 0) setCompare('off');
      onNavigate(nextIdx);
    },
    [frames.length, onNavigate, resetZoomPan]
  );

  const commitShapes = useCallback(
    (frameId: string, prevShapes: AnnotationShape[], nextShapes: AnnotationShape[]) => {
      setUndoStacks((prev) => ({
        ...prev,
        [frameId]: [...(prev[frameId] ?? []), prevShapes],
      }));
      setRedoStacks((prev) => ({ ...prev, [frameId]: [] }));
      onSaveAnnotations(frameId, nextShapes);
    },
    [onSaveAnnotations]
  );

  const handleUndo = useCallback(() => {
    if (!frame || frameUndo.length === 0) return;
    const prevSnapshot = frameUndo[frameUndo.length - 1];
    setUndoStacks((prev) => ({
      ...prev,
      [frame.id]: frameUndo.slice(0, -1),
    }));
    setRedoStacks((prev) => ({
      ...prev,
      [frame.id]: [...(prev[frame.id] ?? []), frameShapes],
    }));
    onSaveAnnotations(frame.id, prevSnapshot);
  }, [frame, frameShapes, frameUndo, onSaveAnnotations]);

  const handleRedo = useCallback(() => {
    if (!frame || frameRedo.length === 0) return;
    const nextSnapshot = frameRedo[frameRedo.length - 1];
    setRedoStacks((prev) => ({
      ...prev,
      [frame.id]: frameRedo.slice(0, -1),
    }));
    setUndoStacks((prev) => ({
      ...prev,
      [frame.id]: [...(prev[frame.id] ?? []), frameShapes],
    }));
    onSaveAnnotations(frame.id, nextSnapshot);
  }, [frame, frameRedo, frameShapes, onSaveAnnotations]);

  const handleResetAnnotations = useCallback(() => {
    if (!frame || frameShapes.length === 0) return;
    commitShapes(frame.id, frameShapes, []);
  }, [commitShapes, frame, frameShapes]);

  // Observe outer stage size so fitW/fitH stays locked to image aspect ratio
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const { width, height } = entry.contentRect;
      setStageSize({ width, height });
    });
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [compare, frame?.id]);

  // Redraw annotation canvas overlay whenever shapes, draftShape, or fitW/fitH changes
  const redrawCanvas = useCallback(() => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || fitW <= 0 || fitH <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(fitW * dpr);
    const targetH = Math.round(fitH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, fitW, fitH);

    const list = draftShape ? [...frameShapes, draftShape] : frameShapes;
    if (list.length > 0) {
      drawAnnotationsOnContext(ctx, fitW, fitH, list, img);
    }
  }, [draftShape, fitH, fitW, frameShapes]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas, frame?.id]);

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

  // Focus inline text input when spawned
  useEffect(() => {
    if (pendingText) {
      textInputRef.current?.focus();
    }
  }, [pendingText]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!frame) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        if (pendingText) {
          setPendingText(null);
          return;
        }
        onClose();
        return;
      }

      if (isTyping) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key === 'ArrowLeft' && currentIdx > 0) {
        navigateTo(currentIdx - 1);
      } else if (e.key === 'ArrowRight' && currentIdx < frames.length - 1) {
        navigateTo(currentIdx + 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        onToggleSelect(frame.id);
      } else if (e.key.toLowerCase() === 'e') {
        onToggleError(frame.id);
      } else if (e.key.toLowerCase() === 'a') {
        setCompare('off');
        setAnnotateOpen((open) => {
          const next = !open;
          if (next && activeTool === 'pan') {
            setActiveTool('rect');
          }
          return next;
        });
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
        setAnnotateOpen(false);
        setCompare((c) => (c === 'off' ? 'wipe' : 'off'));
      } else if (e.key.toLowerCase() === 'i') {
        setInspectorOpen((o) => !o);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTool,
    currentIdx,
    frame,
    frames.length,
    handleRedo,
    handleUndo,
    navigateTo,
    onClose,
    onToggleError,
    onToggleSelect,
    pendingText,
    prevFrame,
    resetZoomPan,
  ]);

  const eraseAtPoint = useCallback(
    (pt: { x: number; y: number }) => {
      if (!frame || fitW <= 0 || fitH <= 0) return;
      const hitIdx = findHitShapeIndex(pt, frameShapes, fitW, fitH);
      if (hitIdx < 0) return;

      const nextShapes = frameShapes.filter((_, idx) => idx !== hitIdx);
      if (!erasingRef.current.snapshotPushed) {
        erasingRef.current.snapshotPushed = true;
        commitShapes(frame.id, frameShapes, nextShapes);
      } else {
        onSaveAnnotations(frame.id, nextShapes);
      }
    },
    [commitShapes, fitH, fitW, frame, frameShapes, onSaveAnnotations]
  );

  if (!frame) return null;

  const orderIdx = selectedIds.indexOf(frame.id);
  const isSelected = orderIdx >= 0;
  const isError = errorIds.includes(frame.id);
  const isEdited = frameShapes.length > 0;
  const scale = compare === 'off' ? ZOOM_SCALE[zoom] : 1;
  const isDrawingMode =
    compare === 'off' && annotateOpen && activeTool !== 'pan';

  const getNormCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingMode) return;
    e.stopPropagation();

    const pt = getNormCoords(e.clientX, e.clientY);

    if (activeTool === 'eraser') {
      e.currentTarget.setPointerCapture(e.pointerId);
      erasingRef.current = { active: true, snapshotPushed: false };
      eraseAtPoint(pt);
      return;
    }

    if (activeTool === 'text') {
      if (pendingText && pendingText.value.trim()) {
        commitShapes(frame.id, frameShapes, [
          ...frameShapes,
          {
            id: makeShapeId(),
            type: 'text',
            x: pendingText.x,
            y: pendingText.y,
            text: pendingText.value.trim(),
            color: activeColor,
            fontSize: 16 + strokeWidth * 2,
          },
        ]);
      }
      setPendingText({ x: pt.x, y: pt.y, value: '' });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);

    if (activeTool === 'rect') {
      setDraftShape({
        id: makeShapeId(),
        type: 'rect',
        x: pt.x,
        y: pt.y,
        w: 0,
        h: 0,
        color: activeColor,
        strokeWidth,
      });
    } else if (activeTool === 'arrow') {
      setDraftShape({
        id: makeShapeId(),
        type: 'arrow',
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
        color: activeColor,
        strokeWidth,
      });
    } else if (activeTool === 'pen' || activeTool === 'highlighter') {
      setDraftShape({
        id: makeShapeId(),
        type: activeTool,
        points: [pt],
        color: activeColor,
        strokeWidth,
      });
    } else if (activeTool === 'blur') {
      setDraftShape({
        id: makeShapeId(),
        type: 'blur',
        x: pt.x,
        y: pt.y,
        w: 0,
        h: 0,
        blockSize: Math.max(12, strokeWidth * 3),
      });
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (erasingRef.current.active && activeTool === 'eraser') {
      eraseAtPoint(getNormCoords(e.clientX, e.clientY));
      return;
    }
    if (!draftShape) return;
    const pt = getNormCoords(e.clientX, e.clientY);

    if (draftShape.type === 'rect' || draftShape.type === 'blur') {
      setDraftShape({
        ...draftShape,
        w: pt.x - draftShape.x,
        h: pt.y - draftShape.y,
      });
    } else if (draftShape.type === 'arrow') {
      setDraftShape({
        ...draftShape,
        x2: pt.x,
        y2: pt.y,
      });
    } else if (
      draftShape.type === 'pen' ||
      draftShape.type === 'highlighter'
    ) {
      const last = draftShape.points[draftShape.points.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.002) {
        setDraftShape({
          ...draftShape,
          points: [...draftShape.points, pt],
        });
      }
    }
  };

  const handleCanvasPointerUp = () => {
    if (erasingRef.current.active) {
      erasingRef.current = { active: false, snapshotPushed: false };
      return;
    }
    if (!draftShape) return;

    let valid = false;
    if (draftShape.type === 'rect' || draftShape.type === 'blur') {
      valid = Math.abs(draftShape.w) > 0.006 && Math.abs(draftShape.h) > 0.006;
    } else if (draftShape.type === 'arrow') {
      valid =
        Math.hypot(draftShape.x2 - draftShape.x1, draftShape.y2 - draftShape.y1) >
        0.01;
    } else if (
      draftShape.type === 'pen' ||
      draftShape.type === 'highlighter'
    ) {
      valid = draftShape.points.length >= 2;
    }

    if (valid) {
      commitShapes(frame.id, frameShapes, [...frameShapes, draftShape]);
    }
    setDraftShape(null);
  };

  const commitPendingText = () => {
    if (!pendingText) return;
    const trimmed = pendingText.value.trim();
    if (trimmed) {
      commitShapes(frame.id, frameShapes, [
        ...frameShapes,
        {
          id: makeShapeId(),
          type: 'text',
          x: pendingText.x,
          y: pendingText.y,
          text: trimmed,
          color: activeColor,
          fontSize: 16 + strokeWidth * 2,
        },
      ]);
    }
    setPendingText(null);
  };

  const updateWipeFromClientX = (clientX: number) => {
    const rect = wipeContainerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setWipePct(pct);
  };

  const toolButtons: Array<{
    id: AnnotationTool;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'pan', label: t.studio.lightbox.panTool, icon: <Hand className="h-3.5 w-3.5" /> },
    { id: 'rect', label: t.studio.lightbox.rectTool, icon: <Square className="h-3.5 w-3.5" /> },
    { id: 'arrow', label: t.studio.lightbox.arrowTool, icon: <ArrowUpRight className="h-3.5 w-3.5" /> },
    { id: 'pen', label: t.studio.lightbox.penTool, icon: <Pencil className="h-3.5 w-3.5" /> },
    { id: 'highlighter', label: t.studio.lightbox.highlighterTool, icon: <Highlighter className="h-3.5 w-3.5" /> },
    { id: 'text', label: t.studio.lightbox.textTool, icon: <Type className="h-3.5 w-3.5" /> },
    { id: 'blur', label: t.studio.lightbox.blurTool, icon: <EyeOff className="h-3.5 w-3.5" /> },
    { id: 'eraser', label: t.studio.lightbox.eraserTool, icon: <Eraser className="h-3.5 w-3.5" /> },
  ];

  return (
    <div
      data-lenis-prevent
      className="fixed inset-0 z-[90] flex flex-col bg-[#080B12]/96 text-slate-100 backdrop-blur-md select-none"
    >
      {/* Top Studio Inspection Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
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
          {isError && (
            <span className="rounded-md bg-rose-600 px-2 py-0.5 font-mono-code text-xs font-bold text-white">
              {t.studio.card.errorTag}
            </span>
          )}
          {isEdited && (
            <span className="rounded-md border border-sky-400/40 bg-sky-500/20 px-2 py-0.5 font-mono-code text-[11px] font-semibold text-sky-300">
              {t.studio.lightbox.editedBadge}
            </span>
          )}
        </div>

        {/* Center Controls: Zoom + Annotate + Compare */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Zoom Presets */}
          <div className="inline-flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5 font-mono-code text-xs">
            <Tip label={t.studio.lightbox.fitHint} shortcut="0">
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
            </Tip>
            <Tip label={t.studio.lightbox.zoomInHint} shortcut="+">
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
            </Tip>
            <Tip label="200%" shortcut="+ / -">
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
            </Tip>
          </div>

          {/* Annotate Mode Toggle */}
          <Tip label={t.studio.lightbox.annotate} shortcut="A">
            <button
              type="button"
              onClick={() => {
                setCompare('off');
                setAnnotateOpen((open) => {
                  const next = !open;
                  if (next && activeTool === 'pan') {
                    setActiveTool('rect');
                  }
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                annotateOpen && compare === 'off'
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Paintbrush className="h-3.5 w-3.5" />
              <span>{t.studio.lightbox.annotate}</span>
            </button>
          </Tip>

          {/* Compare Controls */}
          {prevFrame && (
            <div className="inline-flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5 text-xs">
              <Tip label={t.studio.lightbox.compare} shortcut="C">
                <button
                  type="button"
                  onClick={() => {
                    resetZoomPan();
                    setAnnotateOpen(false);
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
              </Tip>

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
          <Tip label={t.studio.lightbox.inspector} shortcut="I" align="right">
            <button
              type="button"
              onClick={() => setInspectorOpen((o) => !o)}
              aria-label={t.studio.lightbox.inspector}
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
          </Tip>

          <Tip label={t.studio.lightbox.download} align="right">
            <button
              type="button"
              onClick={() => onDownloadSingle(frame)}
              aria-label={t.studio.lightbox.download}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15"
            >
              <Download className="h-3.5 w-3.5" />
            </button>
          </Tip>

          <Tip label={t.studio.lightbox.close} shortcut="Esc" align="right">
            <button
              type="button"
              onClick={onClose}
              aria-label={t.studio.lightbox.close}
              className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </Tip>
        </div>
      </div>

      {/* Annotation Markup Toolbar */}
      {annotateOpen && compare === 'off' && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0E1420] px-4 py-2 sm:px-6">
          {/* Drawing Tools */}
          <div className="flex flex-wrap items-center gap-1">
            {toolButtons.map((tool) => {
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => {
                    setPendingText(null);
                    setActiveTool(tool.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)] font-semibold'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tool.icon}
                  <span className="hidden sm:inline">{tool.label}</span>
                </button>
              );
            })}
          </div>

          {/* Colors + Stroke Widths + Undo/Redo/Reset */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Color Swatches */}
            <div className="flex items-center gap-1.5">
              {ANNOTATION_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  onClick={() => setActiveColor(hex)}
                  style={{ backgroundColor: hex }}
                  className={`h-5 w-5 rounded-md border transition-transform ${
                    activeColor === hex
                      ? 'scale-115 border-white ring-2 ring-[var(--accent-primary)]'
                      : 'border-white/30 hover:scale-105'
                  }`}
                />
              ))}
            </div>

            <span className="h-4 w-px bg-white/15" />

            {/* Stroke Width */}
            <div className="inline-flex items-center rounded-md border border-white/15 bg-white/5 p-0.5 font-mono-code text-[11px]">
              {STROKE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setStrokeWidth(preset.value)}
                  className={`rounded px-2 py-0.5 transition-colors ${
                    strokeWidth === preset.value
                      ? 'bg-white/20 text-white font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <span className="h-4 w-px bg-white/15" />

            {/* Undo / Redo / Reset */}
            <div className="flex items-center gap-1">
              <Tip label={t.studio.lightbox.undo} shortcut="Ctrl+Z" align="right">
                <button
                  type="button"
                  disabled={frameUndo.length === 0}
                  onClick={handleUndo}
                  aria-label={t.studio.lightbox.undo}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-xs text-slate-200 hover:bg-white/15 disabled:opacity-35"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
              </Tip>
              <Tip label={t.studio.lightbox.redo} shortcut="Ctrl+Y" align="right">
                <button
                  type="button"
                  disabled={frameRedo.length === 0}
                  onClick={handleRedo}
                  aria-label={t.studio.lightbox.redo}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-xs text-slate-200 hover:bg-white/15 disabled:opacity-35"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>
              </Tip>
              <button
                type="button"
                disabled={frameShapes.length === 0}
                onClick={handleResetAnnotations}
                className="inline-flex items-center gap-1 rounded-md border border-rose-500/35 bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20 disabled:opacity-35"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden md:inline">
                  {t.studio.lightbox.resetAnnotations}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Inspection Workspace + Toggleable Inspector */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Main Image Stage */}
        <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-6">
          {/* Floating Prev / Next Arrows */}
          {currentIdx > 0 && (
            <div className="absolute left-3 top-1/2 z-20 -translate-y-1/2">
              <Tip label={t.studio.lightbox.prev} shortcut="←" side="right">
                <button
                  type="button"
                  onClick={() => navigateTo(currentIdx - 1)}
                  aria-label={t.studio.lightbox.prev}
                  className="rounded-lg border border-white/20 bg-black/70 p-2.5 text-white hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
              </Tip>
            </div>
          )}
          {currentIdx < frames.length - 1 && (
            <div className="absolute right-3 top-1/2 z-20 -translate-y-1/2">
              <Tip label={t.studio.lightbox.next} shortcut="→" side="left">
                <button
                  type="button"
                  onClick={() => navigateTo(currentIdx + 1)}
                  aria-label={t.studio.lightbox.next}
                  className="rounded-lg border border-white/20 bg-black/70 p-2.5 text-white hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </Tip>
            </div>
          )}

          {/* Mode 1: Normal Zoom & Pan + Non-Destructive Annotation Canvas */}
          {compare === 'off' && (
            <div
              ref={stageRef}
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
                if (isDrawingMode || scale <= 1) return;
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
                !isDrawingMode && scale > 1
                  ? 'cursor-grab active:cursor-grabbing'
                  : ''
              }`}
            >
              <div
                style={{
                  width: fitW > 0 ? fitW : undefined,
                  height: fitH > 0 ? fitH : undefined,
                  visibility: fitW > 0 ? 'visible' : 'hidden',
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
                }}
                className="relative shrink-0 transition-transform duration-150 ease-out"
              >
                {/* Base Original Image (exact pixel-locked container) */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  src={frame.objectUrl}
                  alt={frame.filename}
                  draggable={false}
                  onLoad={redrawCanvas}
                  className="block h-full w-full rounded-lg shadow-2xl select-none"
                />

                {/* Live Annotation Canvas Overlay */}
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerUp}
                  onPointerCancel={handleCanvasPointerUp}
                  className={`absolute inset-0 h-full w-full rounded-lg touch-none ${
                    isDrawingMode
                      ? activeTool === 'text'
                        ? 'cursor-text'
                        : activeTool === 'eraser'
                        ? 'cursor-cell'
                        : 'cursor-crosshair'
                      : 'pointer-events-none'
                  }`}
                />

                {/* Inline Text Label Input */}
                {pendingText && (
                  <input
                    ref={textInputRef}
                    type="text"
                    value={pendingText.value}
                    onChange={(e) =>
                      setPendingText((p) =>
                        p ? { ...p, value: e.target.value } : null
                      )
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        commitPendingText();
                      } else if (e.key === 'Escape') {
                        e.preventDefault();
                        setPendingText(null);
                      }
                    }}
                    onBlur={commitPendingText}
                    placeholder={t.studio.lightbox.textPlaceholder}
                    style={{
                      left: `${Math.min(82, pendingText.x * 100)}%`,
                      top: `${Math.min(88, pendingText.y * 100)}%`,
                      color: activeColor,
                    }}
                    className="absolute z-30 min-w-36 rounded-md border border-[var(--accent-primary)] bg-slate-900/90 px-2.5 py-1 text-xs font-bold shadow-xl focus:outline-none"
                  />
                )}
              </div>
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
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={annotatedUrls[frame.id] ?? frame.objectUrl}
                alt={frame.filename}
                draggable={false}
                className="max-h-full max-w-full object-contain"
              />

              <div
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{ clipPath: `inset(0 ${100 - wipePct}% 0 0)` }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={annotatedUrls[prevFrame.id] ?? prevFrame.objectUrl}
                  alt={prevFrame.filename}
                  draggable={false}
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              <span className="pointer-events-none absolute top-3 left-3 rounded bg-black/80 px-2 py-0.5 font-mono-code text-[10px] font-bold text-slate-200">
                {t.studio.lightbox.prevFrameLabel} #{prevFrame.index}
              </span>
              <span className="pointer-events-none absolute top-3 right-3 rounded bg-[var(--accent-primary)] px-2 py-0.5 font-mono-code text-[10px] font-bold text-[var(--accent-ink)]">
                {t.studio.lightbox.currFrameLabel} #{frame.index}
              </span>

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
                <div className="absolute flex h-8 w-8 items-center justify-center rounded-lg border-2 border-white bg-[var(--accent-primary)] text-[var(--accent-ink)] shadow-xl">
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
                  src={annotatedUrls[prevFrame.id] ?? prevFrame.objectUrl}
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
                  src={annotatedUrls[frame.id] ?? frame.objectUrl}
                  alt={frame.filename}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            </div>
          )}

          {/* Subtle Zoom Indicator */}
          {compare === 'off' && scale > 1 && (
            <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-md border border-white/15 bg-black/80 px-3 py-1 font-mono-code text-[11px] text-white">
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
            <div className="flex flex-col gap-3">
              {/* Select CTA */}
              <button
                type="button"
                onClick={() => onToggleSelect(frame.id)}
                className={`inline-flex w-full items-center justify-between gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-colors ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                    : 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Check className="h-4 w-4" />
                  <span>
                    {isSelected
                      ? `${t.studio.lightbox.unselect} (#${orderIdx + 1})`
                      : t.studio.lightbox.select}
                  </span>
                </span>
                <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold">
                  Space
                </kbd>
              </button>

              {/* Mark as Error CTA */}
              <button
                type="button"
                onClick={() => onToggleError(frame.id)}
                className={`inline-flex w-full items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-sm font-bold transition-colors ${
                  isError
                    ? 'border-rose-500 bg-rose-600 text-white hover:bg-rose-700'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span>
                    {isError
                      ? t.studio.lightbox.markedAsError
                      : t.studio.lightbox.markAsError}
                  </span>
                </span>
                <kbd className="rounded bg-black/25 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold">
                  E
                </kbd>
              </button>

              {/* Optional Frame Notes */}
              <div className="pt-1">
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  {t.studio.lightbox.captionLabel}
                </label>
                <textarea
                  rows={3}
                  value={captions[frame.id] ?? ''}
                  onChange={(e) => onUpdateCaption(frame.id, e.target.value)}
                  placeholder={t.studio.selectedPanel.captionPlaceholder}
                  className="w-full resize-none rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              {/* Technical Telemetry */}
              <div className="rounded-lg border border-white/10 bg-white/5 p-3.5 flex flex-col gap-2.5">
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
                        {t.studio.card.tile}
                      </span>
                      <span className="text-[var(--accent-primary)]">
                        {frame.tilePct.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 text-[11px] text-slate-400">
              <div className="font-mono-code text-[10px] font-semibold uppercase tracking-wider text-slate-300 mb-2">
                {t.studio.lightbox.shortcutsTitle}
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{t.studio.lightbox.prev}/{t.studio.lightbox.next}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-200">← →</kbd>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{t.studio.lightbox.select}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-200">Space</kbd>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{t.studio.lightbox.markAsError}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-200">E</kbd>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{t.studio.lightbox.annotate}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-200">A</kbd>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{t.studio.lightbox.compare}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-200">C</kbd>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{t.studio.lightbox.inspector}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-200">I</kbd>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">Zoom</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-200">+ - 0</kbd>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate">{t.studio.lightbox.undo}</span>
                  <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-200">Ctrl+Z</kbd>
                </div>
              </div>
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
            const itemErr = errorIds.includes(item.id);
            const itemEdited = (annotationsById[item.id]?.length ?? 0) > 0;

            return (
              <button
                key={item.id}
                data-film-idx={idx}
                type="button"
                onClick={() => navigateTo(idx)}
                className={`relative aspect-video h-12 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                  isCurrent
                    ? 'border-[var(--accent-primary)] scale-105 shadow-md'
                    : itemErr
                    ? 'border-rose-500/80 opacity-85 hover:opacity-100'
                    : 'border-white/15 opacity-60 hover:opacity-100'
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={annotatedUrls[item.id] ?? item.objectUrl}
                  alt={item.filename}
                  className="h-full w-full object-cover"
                />
                {itemErr && (
                  <span className="absolute top-0.5 left-0.5 rounded bg-rose-600 px-1 font-mono-code text-[8px] font-bold text-white">
                    ERR
                  </span>
                )}
                {itemEdited && !itemErr && (
                  <span className="absolute bottom-0.5 left-0.5 h-2 w-2 rounded-full bg-sky-400 ring-1 ring-black" />
                )}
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
