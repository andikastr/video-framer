export type SensitivityKey = 'low' | 'medium' | 'high';

export interface SensitivityPreset {
  pixelThreshold: number;
  globalPct: number;
  tilePct: number;
}

export const SENSITIVITY_PRESETS: Record<SensitivityKey, SensitivityPreset> = {
  high: { pixelThreshold: 15, globalPct: 0.25, tilePct: 3.5 },
  medium: { pixelThreshold: 18, globalPct: 0.6, tilePct: 7.0 },
  low: { pixelThreshold: 22, globalPct: 2.0, tilePct: 18.0 },
};

export const COMPARE_MAX_WIDTH = 640;
export const GRID_SIZE = 8;

export interface ExtractedFrame {
  id: string;
  index: number;
  filename: string;
  timestampSec: number;
  timestampDisplay: string;
  globalPct: number;
  tilePct: number;
  width: number;
  height: number;
  blob: Blob;
  objectUrl: string;
  isManual?: boolean;
}

export interface ExtractionProgress {
  sampledCount: number;
  totalEstimated: number;
  keptCount: number;
  skippedCount: number;
  currentSec: number;
  lastGlobalPct: number;
  lastTilePct: number;
  lastDecision: 'kept' | 'dropped';
  previewDataUrl?: string;
}

export interface ExtractFramesOptions {
  videoUrl: string;
  fps: number;
  startSec?: number | null;
  endSec?: number | null;
  sensitivity: SensitivityKey;
  signal?: AbortSignal;
  onProgress?: (progress: ExtractionProgress) => void;
  onFrameKept?: (frame: ExtractedFrame) => void;
}

export interface ExtractFramesResult {
  frames: ExtractedFrame[];
  sampledCount: number;
  keptCount: number;
  skippedCount: number;
  width: number;
  height: number;
  duration: number;
}

/**
 * Parse a time string ('HH:MM:SS', 'MM:SS', 'SS', or numeric value) into seconds.
 * Returns null for empty/null/undefined input; throws Error for invalid or negative formats.
 */
export function parseTimeToSeconds(
  timeValue: string | number | null | undefined
): number | null {
  if (timeValue === null || timeValue === undefined) {
    return null;
  }
  if (typeof timeValue === 'number') {
    if (!Number.isFinite(timeValue) || timeValue < 0) {
      throw new Error('INVALID_TIME');
    }
    return timeValue;
  }

  const text = String(timeValue).trim();
  if (!text) {
    return null;
  }

  const parts = text.split(':');
  let seconds = 0;

  if (parts.length === 1) {
    seconds = Number(parts[0]);
    if (!Number.isFinite(seconds)) {
      throw new Error('INVALID_TIME');
    }
  } else if (parts.length === 2) {
    const minutes = Number(parts[0]);
    const sec = Number(parts[1]);
    if (
      !Number.isInteger(minutes) ||
      !Number.isFinite(sec) ||
      minutes < 0 ||
      sec < 0 ||
      sec >= 60
    ) {
      throw new Error('INVALID_TIME');
    }
    seconds = minutes * 60 + sec;
  } else if (parts.length === 3) {
    const hours = Number(parts[0]);
    const minutes = Number(parts[1]);
    const sec = Number(parts[2]);
    if (
      !Number.isInteger(hours) ||
      !Number.isInteger(minutes) ||
      !Number.isFinite(sec) ||
      hours < 0 ||
      minutes < 0 ||
      minutes >= 60 ||
      sec < 0 ||
      sec >= 60
    ) {
      throw new Error('INVALID_TIME');
    }
    seconds = hours * 3600 + minutes * 60 + sec;
  } else {
    throw new Error('INVALID_TIME');
  }

  if (seconds < 0) {
    throw new Error('INVALID_TIME');
  }

  return seconds;
}

function splitTenths(seconds: number): [number, number, number, number] {
  const totalTenths = Math.max(0, Math.round(seconds * 10));
  const hours = Math.floor(totalTenths / 36000);
  let rem = totalTenths % 36000;
  const minutes = Math.floor(rem / 600);
  rem = rem % 600;
  const secs = Math.floor(rem / 10);
  const tenth = rem % 10;
  return [hours, minutes, secs, tenth];
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatTimestampFilename(seconds: number): string {
  const [hours, minutes, secs, tenth] = splitTenths(seconds);
  return `${pad2(hours)}-${pad2(minutes)}-${pad2(secs)}.${tenth}`;
}

export function formatTimestampDisplay(seconds: number): string {
  const [hours, minutes, secs, tenth] = splitTenths(seconds);
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(secs)}.${tenth}`;
}

/**
 * Convert RGBA pixel buffer to grayscale Int16Array matching Pillow's ITU-R 601-2 luma transform.
 */
export function rgbaToGrayInt16(rgba: Uint8ClampedArray): Int16Array {
  const len = rgba.length >> 2;
  const gray = new Int16Array(len);
  for (let i = 0, j = 0; i < len; i++, j += 4) {
    gray[i] = Math.round(
      0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]
    );
  }
  return gray;
}

/**
 * Compute global changed pixel percentage and maximum 8x8 tile changed percentage.
 */
export function computeFrameDiff(
  prevGray: Int16Array,
  currGray: Int16Array,
  width: number,
  height: number,
  pixelThreshold: number,
  gridSize: number = GRID_SIZE
): { globalPct: number; tilePct: number } {
  const totalPixels = width * height;
  if (totalPixels === 0) {
    return { globalPct: 0, tilePct: 0 };
  }

  const gridH = Math.min(gridSize, height);
  const gridW = Math.min(gridSize, width);
  const cellH = Math.floor(height / gridH);
  const cellW = Math.floor(width / gridW);
  const trimmedH = gridH * cellH;
  const trimmedW = gridW * cellW;
  const tileCounts = new Uint32Array(gridH * gridW);

  let changedGlobal = 0;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    const gy = y < trimmedH ? Math.floor(y / cellH) : -1;

    for (let x = 0; x < width; x++) {
      const idx = rowOffset + x;
      const diff = currGray[idx] - prevGray[idx];
      if (diff >= pixelThreshold || diff <= -pixelThreshold) {
        changedGlobal++;
        if (gy >= 0 && x < trimmedW) {
          const gx = Math.floor(x / cellW);
          tileCounts[gy * gridW + gx]++;
        }
      }
    }
  }

  const globalPct = (changedGlobal / totalPixels) * 100;
  const cellArea = cellH * cellW;
  let maxTileCount = 0;
  for (let t = 0; t < tileCounts.length; t++) {
    if (tileCounts[t] > maxTileCount) {
      maxTileCount = tileCounts[t];
    }
  }
  const tilePct = cellArea > 0 ? (maxTileCount / cellArea) * 100 : 0;

  return { globalPct, tilePct };
}

function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG frame'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

function waitForVideoReady(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve, reject) => {
    if (video.readyState >= 2 && video.videoWidth > 0) {
      resolve();
      return;
    }

    const onReady = () => {
      cleanup();
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        reject(new Error('UNSUPPORTED_VIDEO'));
        return;
      }
      resolve();
    };

    const onError = () => {
      cleanup();
      reject(new Error('UNSUPPORTED_VIDEO'));
    };

    const cleanup = () => {
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('error', onError);
    };

    video.addEventListener('loadeddata', onReady);
    video.addEventListener('error', onError);
  });
}

function seekVideo(
  video: HTMLVideoElement,
  targetTime: number,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    if (
      Math.abs(video.currentTime - targetTime) < 0.0005 &&
      video.readyState >= 2
    ) {
      resolve();
      return;
    }

    let settled = false;

    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
      signal?.removeEventListener('abort', onAbort);
    };

    const onSeeked = () => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve();
    };

    const onError = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('VIDEO_SEEK_ERROR'));
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    video.addEventListener('seeked', onSeeked);
    video.addEventListener('error', onError);
    signal?.addEventListener('abort', onAbort, { once: true });

    video.currentTime = targetTime;
  });
}

export async function extractFramesFromVideo(
  options: ExtractFramesOptions
): Promise<ExtractFramesResult> {
  const {
    videoUrl,
    fps,
    startSec = null,
    endSec = null,
    sensitivity,
    signal,
    onProgress,
    onFrameKept,
  } = options;

  if (!Number.isFinite(fps) || fps <= 0) {
    throw new Error('INVALID_FPS');
  }

  const preset = SENSITIVITY_PRESETS[sensitivity];
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = videoUrl;

  try {
    await waitForVideoReady(video);

    const width = video.videoWidth;
    const height = video.videoHeight;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;

    const effectiveStart = Math.max(0, startSec ?? 0);
    const effectiveEnd =
      endSec !== null && endSec !== undefined
        ? Math.min(duration, endSec)
        : duration;

    if (effectiveStart >= effectiveEnd) {
      throw new Error('INVALID_RANGE');
    }

    const compareW = Math.min(COMPARE_MAX_WIDTH, width);
    const compareH = Math.max(1, Math.round(height * (compareW / width)));

    const compareCanvas = document.createElement('canvas');
    compareCanvas.width = compareW;
    compareCanvas.height = compareH;
    const compareCtx = compareCanvas.getContext('2d', {
      willReadFrequently: true,
    });

    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = width;
    captureCanvas.height = height;
    const captureCtx = captureCanvas.getContext('2d');

    if (!compareCtx || !captureCtx) {
      throw new Error('CANVAS_UNAVAILABLE');
    }

    const totalEstimated = Math.max(
      1,
      Math.floor((effectiveEnd - effectiveStart) * fps) + 1
    );

    let sampledCount = 0;
    const keptFrames: ExtractedFrame[] = [];
    let lastKeptGray: Int16Array | null = null;
    const maxSeekable = Math.max(0, duration - 0.001);
    let lastPreviewEmitAt = 0;
    let cachedPreviewUrl: string | undefined;

    while (true) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      const timestampSec = effectiveStart + sampledCount / fps;
      if (timestampSec > effectiveEnd + 1e-6) {
        break;
      }

      const seekTarget = Math.min(timestampSec, maxSeekable);
      await seekVideo(video, seekTarget, signal);

      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      compareCtx.drawImage(video, 0, 0, compareW, compareH);
      const imageData = compareCtx.getImageData(0, 0, compareW, compareH);
      const currGray = rgbaToGrayInt16(imageData.data);

      sampledCount++;

      let globalPct = 100;
      let tilePct = 100;
      let shouldKeep = false;

      if (lastKeptGray === null) {
        shouldKeep = true;
      } else {
        const diff = computeFrameDiff(
          lastKeptGray,
          currGray,
          compareW,
          compareH,
          preset.pixelThreshold
        );
        globalPct = diff.globalPct;
        tilePct = diff.tilePct;
        shouldKeep =
          globalPct >= preset.globalPct || tilePct >= preset.tilePct;
      }

      if (shouldKeep) {
        captureCtx.drawImage(video, 0, 0, width, height);
        const blob = await canvasToPngBlob(captureCanvas);
        const objectUrl = URL.createObjectURL(blob);
        const keptIdx = keptFrames.length + 1;
        const tsFile = formatTimestampFilename(timestampSec);
        const tsDisplay = formatTimestampDisplay(timestampSec);
        const filename = `${String(keptIdx).padStart(4, '0')}_${tsFile}.png`;

        const frame: ExtractedFrame = {
          id: `frame-${Date.now()}-${keptIdx}-${Math.random().toString(36).slice(2, 7)}`,
          index: keptIdx,
          filename,
          timestampSec: Number(timestampSec.toFixed(3)),
          timestampDisplay: tsDisplay,
          globalPct: Number(globalPct.toFixed(2)),
          tilePct: Number(tilePct.toFixed(2)),
          width,
          height,
          blob,
          objectUrl,
        };

        lastKeptGray = currGray;
        keptFrames.push(frame);
        onFrameKept?.(frame);
      }

      const now = performance.now();
      if (shouldKeep || now - lastPreviewEmitAt >= 90 || sampledCount === 1) {
        cachedPreviewUrl = compareCanvas.toDataURL('image/jpeg', 0.65);
        lastPreviewEmitAt = now;
      }

      onProgress?.({
        sampledCount,
        totalEstimated,
        keptCount: keptFrames.length,
        skippedCount: sampledCount - keptFrames.length,
        currentSec: timestampSec,
        lastGlobalPct: Number(globalPct.toFixed(2)),
        lastTilePct: Number(tilePct.toFixed(2)),
        lastDecision: shouldKeep ? 'kept' : 'dropped',
        previewDataUrl: cachedPreviewUrl,
      });

      // Yield to browser event loop so UI updates & Cancel remain responsive
      await new Promise((r) => setTimeout(r, 0));
    }

    return {
      frames: keptFrames,
      sampledCount,
      keptCount: keptFrames.length,
      skippedCount: sampledCount - keptFrames.length,
      width,
      height,
      duration,
    };
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

export async function generateFilmstripThumbnails(
  videoUrl: string,
  count: number = 10,
  signal?: AbortSignal,
  onThumbnail?: (index: number, dataUrl: string) => void
): Promise<string[]> {
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';
  video.src = videoUrl;

  const results: string[] = [];

  try {
    await waitForVideoReady(video);

    const width = video.videoWidth;
    const height = video.videoHeight;
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    if (width <= 0 || height <= 0 || duration <= 0 || count <= 0) {
      return results;
    }

    const thumbW = 160;
    const thumbH = Math.max(1, Math.round(thumbW * (height / width)));
    const canvas = document.createElement('canvas');
    canvas.width = thumbW;
    canvas.height = thumbH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return results;

    const maxSeekable = Math.max(0, duration - 0.01);

    for (let i = 0; i < count; i++) {
      if (signal?.aborted) break;
      const targetSec = Math.min(maxSeekable, ((i + 0.5) / count) * duration);
      await seekVideo(video, targetSec, signal);
      if (signal?.aborted) break;

      ctx.drawImage(video, 0, 0, thumbW, thumbH);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.6);
      results.push(dataUrl);
      onThumbnail?.(i, dataUrl);

      await new Promise((r) => setTimeout(r, 0));
    }

    return results;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return results;
    }
    return results;
  } finally {
    video.removeAttribute('src');
    video.load();
  }
}

export async function captureManualFrame(
  video: HTMLVideoElement,
  nextIndex: number
): Promise<ExtractedFrame> {
  if (!video.videoWidth || !video.videoHeight) {
    throw new Error('VIDEO_NOT_READY');
  }

  const width = video.videoWidth;
  const height = video.videoHeight;
  const timestampSec = video.currentTime;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_UNAVAILABLE');
  }

  ctx.drawImage(video, 0, 0, width, height);
  const blob = await canvasToPngBlob(canvas);
  const objectUrl = URL.createObjectURL(blob);
  const tsFile = formatTimestampFilename(timestampSec);
  const tsDisplay = formatTimestampDisplay(timestampSec);

  return {
    id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    index: nextIndex,
    filename: `${String(nextIndex).padStart(4, '0')}_${tsFile}_manual.png`,
    timestampSec: Number(timestampSec.toFixed(3)),
    timestampDisplay: tsDisplay,
    globalPct: 100,
    tilePct: 100,
    width,
    height,
    blob,
    objectUrl,
    isManual: true,
  };
}
