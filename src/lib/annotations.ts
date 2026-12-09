export type AnnotationTool =
  | 'pan'
  | 'rect'
  | 'arrow'
  | 'pen'
  | 'highlighter'
  | 'text'
  | 'blur'
  | 'eraser';

export interface NormPoint {
  x: number;
  y: number;
}

export type AnnotationShape =
  | {
      id: string;
      type: 'rect';
      x: number;
      y: number;
      w: number;
      h: number;
      color: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: 'arrow';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      color: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: 'pen';
      points: NormPoint[];
      color: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: 'highlighter';
      points: NormPoint[];
      color: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: 'text';
      x: number;
      y: number;
      text: string;
      color: string;
      fontSize: number;
    }
  | {
      id: string;
      type: 'blur';
      x: number;
      y: number;
      w: number;
      h: number;
      blockSize: number;
    };

export const ANNOTATION_COLORS = [
  '#EF4444', // Red
  '#FACC15', // Yellow
  '#2F80ED', // Blue
  '#22C55E', // Green
  '#FFFFFF', // White
  '#0F172A', // Ink Dark
] as const;

export const STROKE_PRESETS = [
  { id: 'sm' as const, label: 'S', value: 3 },
  { id: 'md' as const, label: 'M', value: 5 },
  { id: 'lg' as const, label: 'L', value: 8 },
] as const;

function isDarkHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luma = 0.299 * r + 0.587 * g + 0.114 * b;
  return luma < 120;
}

function normalizeBox(x: number, y: number, w: number, h: number) {
  const nx = w < 0 ? x + w : x;
  const ny = h < 0 ? y + h : y;
  return { x: nx, y: ny, w: Math.abs(w), h: Math.abs(h) };
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function findHitShapeIndex(
  point: NormPoint,
  shapes: AnnotationShape[],
  width: number,
  height: number
): number {
  if (width <= 0 || height <= 0 || shapes.length === 0) return -1;

  const px = point.x * width;
  const py = point.y * height;
  const scale = Math.max(width, height) / 1000;

  for (let i = shapes.length - 1; i >= 0; i--) {
    const s = shapes[i];

    if (s.type === 'rect') {
      const box = normalizeBox(s.x, s.y, s.w, s.h);
      const left = box.x * width;
      const top = box.y * height;
      const right = left + box.w * width;
      const bottom = top + box.h * height;
      const tol = Math.max(12, s.strokeWidth * scale + 6);

      const dTop = distToSegment(px, py, left, top, right, top);
      const dBottom = distToSegment(px, py, left, bottom, right, bottom);
      const dLeft = distToSegment(px, py, left, top, left, bottom);
      const dRight = distToSegment(px, py, right, top, right, bottom);
      if (Math.min(dTop, dBottom, dLeft, dRight) <= tol) {
        return i;
      }
    } else if (s.type === 'arrow') {
      const tol = Math.max(12, s.strokeWidth * scale + 6);
      const d = distToSegment(
        px,
        py,
        s.x1 * width,
        s.y1 * height,
        s.x2 * width,
        s.y2 * height
      );
      if (d <= tol) return i;
    } else if (s.type === 'pen' || s.type === 'highlighter') {
      const tol =
        s.type === 'highlighter'
          ? Math.max(16, (s.strokeWidth * 3.8 * scale) / 2 + 6)
          : Math.max(12, s.strokeWidth * scale + 6);
      for (let j = 1; j < s.points.length; j++) {
        const d = distToSegment(
          px,
          py,
          s.points[j - 1].x * width,
          s.points[j - 1].y * height,
          s.points[j].x * width,
          s.points[j].y * height
        );
        if (d <= tol) return i;
      }
    } else if (s.type === 'blur') {
      const box = normalizeBox(s.x, s.y, s.w, s.h);
      const left = box.x * width - 4;
      const top = box.y * height - 4;
      const right = left + box.w * width + 8;
      const bottom = top + box.h * height + 8;
      if (px >= left && px <= right && py >= top && py <= bottom) {
        return i;
      }
    } else if (s.type === 'text') {
      const fontPx = Math.max(14, Math.round(s.fontSize * scale));
      const padX = Math.max(6, Math.round(fontPx * 0.35));
      const padY = Math.max(4, Math.round(fontPx * 0.22));
      const estW = fontPx * 0.62 * s.text.trim().length + padX * 2;
      const estH = fontPx + padY * 2;
      const left = s.x * width - 6;
      const top = s.y * height - 6;
      if (
        px >= left &&
        px <= left + estW + 12 &&
        py >= top &&
        py <= top + estH + 12
      ) {
        return i;
      }
    }
  }

  return -1;
}

export function drawAnnotationsOnContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  shapes: AnnotationShape[],
  sourceImage: CanvasImageSource | null
): void {
  if (width <= 0 || height <= 0 || shapes.length === 0) return;

  const scale = Math.max(width, height) / 1000;

  for (const s of shapes) {
    ctx.save();

    if (s.type === 'rect') {
      const box = normalizeBox(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = Math.max(1.5, s.strokeWidth * scale);
      ctx.lineJoin = 'round';
      ctx.strokeRect(
        box.x * width,
        box.y * height,
        box.w * width,
        box.h * height
      );
    } else if (s.type === 'arrow') {
      const x1 = s.x1 * width;
      const y1 = s.y1 * height;
      const x2 = s.x2 * width;
      const y2 = s.y2 * height;
      const lw = Math.max(1.5, s.strokeWidth * scale);
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const headLen = Math.max(12, s.strokeWidth * 3.8 * scale);

      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';

      // Shorten line slightly so it meets arrowhead cleanly
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const lineEndX =
        dist > headLen * 0.6 ? x2 - Math.cos(angle) * (headLen * 0.55) : x2;
      const lineEndY =
        dist > headLen * 0.6 ? y2 - Math.sin(angle) * (headLen * 0.55) : y2;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(lineEndX, lineEndY);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(
        x2 - headLen * Math.cos(angle - Math.PI / 6),
        y2 - headLen * Math.sin(angle - Math.PI / 6)
      );
      ctx.lineTo(
        x2 - headLen * Math.cos(angle + Math.PI / 6),
        y2 - headLen * Math.sin(angle + Math.PI / 6)
      );
      ctx.closePath();
      ctx.fill();
    } else if (s.type === 'pen' || s.type === 'highlighter') {
      if (s.points.length < 2) {
        ctx.restore();
        continue;
      }
      ctx.strokeStyle = s.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (s.type === 'highlighter') {
        ctx.globalAlpha = 0.36;
        ctx.lineWidth = Math.max(8, s.strokeWidth * 3.8 * scale);
      } else {
        ctx.lineWidth = Math.max(1.5, s.strokeWidth * scale);
      }

      ctx.beginPath();
      ctx.moveTo(s.points[0].x * width, s.points[0].y * height);
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x * width, s.points[i].y * height);
      }
      ctx.stroke();
    } else if (s.type === 'text') {
      const content = s.text.trim();
      if (!content) {
        ctx.restore();
        continue;
      }
      const fontPx = Math.max(14, Math.round(s.fontSize * scale));
      ctx.font = `700 ${fontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textBaseline = 'top';

      const px = s.x * width;
      const py = s.y * height;
      const padX = Math.max(6, Math.round(fontPx * 0.35));
      const padY = Math.max(4, Math.round(fontPx * 0.22));
      const metrics = ctx.measureText(content);
      const boxW = metrics.width + padX * 2;
      const boxH = fontPx + padY * 2;

      ctx.fillStyle = isDarkHex(s.color)
        ? 'rgba(255, 255, 255, 0.9)'
        : 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(px, py, boxW, boxH, Math.max(4, Math.round(fontPx * 0.2)));
      } else {
        ctx.rect(px, py, boxW, boxH);
      }
      ctx.fill();

      ctx.fillStyle = s.color;
      ctx.fillText(content, px + padX, py + padY);
    } else if (s.type === 'blur') {
      const box = normalizeBox(s.x, s.y, s.w, s.h);
      const px = Math.max(0, Math.floor(box.x * width));
      const py = Math.max(0, Math.floor(box.y * height));
      const pw = Math.min(width - px, Math.ceil(box.w * width));
      const ph = Math.min(height - py, Math.ceil(box.h * height));

      if (pw > 2 && ph > 2) {
        if (sourceImage) {
          const cellPx = Math.max(8, Math.round(s.blockSize * scale));
          const smallW = Math.max(2, Math.round(pw / cellPx));
          const smallH = Math.max(2, Math.round(ph / cellPx));
          const off = document.createElement('canvas');
          off.width = smallW;
          off.height = smallH;
          const offCtx = off.getContext('2d');
          if (offCtx) {
            const natW =
              sourceImage instanceof HTMLVideoElement
                ? sourceImage.videoWidth
                : sourceImage instanceof HTMLImageElement
                ? sourceImage.naturalWidth || sourceImage.width
                : (sourceImage as ImageBitmap).width;
            const natH =
              sourceImage instanceof HTMLVideoElement
                ? sourceImage.videoHeight
                : sourceImage instanceof HTMLImageElement
                ? sourceImage.naturalHeight || sourceImage.height
                : (sourceImage as ImageBitmap).height;

            const sx = (px / width) * natW;
            const sy = (py / height) * natH;
            const sw = (pw / width) * natW;
            const sh = (ph / height) * natH;

            offCtx.drawImage(sourceImage, sx, sy, sw, sh, 0, 0, smallW, smallH);
            const prevSmooth = ctx.imageSmoothingEnabled;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(off, 0, 0, smallW, smallH, px, py, pw, ph);
            ctx.imageSmoothingEnabled = prevSmooth;
          }
        } else {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(px, py, pw, ph);
        }
      }
    }

    ctx.restore();
  }
}

async function loadImageFromBlob(
  blob: Blob
): Promise<{ image: CanvasImageSource; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      return {
        image: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      resolve({
        image: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image blob for annotation rendering'));
    };
    img.src = url;
  });
}

export async function renderAnnotatedPngBlob(
  originalBlob: Blob,
  shapes: AnnotationShape[]
): Promise<Blob> {
  if (shapes.length === 0) {
    return originalBlob;
  }

  const loaded = await loadImageFromBlob(originalBlob);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = loaded.width;
    canvas.height = loaded.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    ctx.drawImage(loaded.image, 0, 0, loaded.width, loaded.height);
    drawAnnotationsOnContext(ctx, loaded.width, loaded.height, shapes, loaded.image);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((out) => {
        if (!out) {
          reject(new Error('Failed to encode annotated PNG'));
          return;
        }
        resolve(out);
      }, 'image/png');
    });
  } finally {
    loaded.cleanup();
  }
}
