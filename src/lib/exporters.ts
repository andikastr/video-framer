import { ExtractedFrame, formatTimestampFilename } from '@/lib/frame-extractor';
import type { Locale } from '@/lib/i18n';

export interface ExportFrameItem {
  frame: ExtractedFrame;
  blob: Blob;
  caption: string;
  order: number;
  isError?: boolean;
}

export function sanitizeBaseName(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, '_');
  return cleaned || 'video_frames';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Export selected frames as lossless original-resolution PNGs inside a .zip archive,
 * prefixed with their click/custom order and suffixed with _ERROR when marked as error.
 */
export async function exportToZip(
  items: ExportFrameItem[],
  baseName: string
): Promise<void> {
  if (!items.length) return;
  const JSZip = (await import('jszip')).default;
  const zip = new JSZip();
  const pad = Math.max(2, String(items.length).length);

  items.forEach((item, idx) => {
    const prefix = String(idx + 1).padStart(pad, '0');
    const tsPart = formatTimestampFilename(item.frame.timestampSec);
    const errorSuffix = item.isError ? '_ERROR' : '';
    const filename = `${prefix}_${tsPart}${errorSuffix}.png`;
    zip.file(filename, item.blob);
  });

  const zipBlob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 3 },
  });

  triggerBlobDownload(zipBlob, `${sanitizeBaseName(baseName)}_frames.zip`);
}

/**
 * Export selected frames into an Excel (.xlsx) sheet with 4 columns:
 * No | Screenshot (large proportional image) | Status (blank or ERROR) | Keterangan / Notes.
 */
export async function exportToExcel(
  items: ExportFrameItem[],
  baseName: string,
  locale: Locale
): Promise<void> {
  if (!items.length) return;
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Video Framer';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Screenshots', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  const notesHeader = locale === 'id' ? 'Keterangan' : 'Notes';

  sheet.columns = [
    { header: 'No', key: 'no', width: 8 },
    { header: 'Screenshot', key: 'screenshot', width: 112 },
    { header: 'Status', key: 'status', width: 14 },
    { header: notesHeader, key: 'notes', width: 44 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF1E293B' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF334155' } },
      bottom: { style: 'thin', color: { argb: 'FF334155' } },
      left: { style: 'thin', color: { argb: 'FF334155' } },
      right: { style: 'thin', color: { argb: 'FF334155' } },
    };
  });

  const MAX_DISPLAY_WIDTH = 760;
  const MAX_DISPLAY_HEIGHT = 500; // Keeps Excel row height safely below 409.5 pt limit

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const { frame, blob, caption, isError } = item;
    const rowNumber = i + 2;

    let displayWidth = MAX_DISPLAY_WIDTH;
    let displayHeight = Math.round(
      MAX_DISPLAY_WIDTH * (frame.height / Math.max(1, frame.width))
    );

    if (displayHeight > MAX_DISPLAY_HEIGHT) {
      displayHeight = MAX_DISPLAY_HEIGHT;
      displayWidth = Math.round(
        MAX_DISPLAY_HEIGHT * (frame.width / Math.max(1, frame.height))
      );
    }

    const row = sheet.getRow(rowNumber);
    row.height = Math.min(
      405,
      Math.max(84, Math.ceil((displayHeight + 20) * 0.75))
    );

    const noCell = row.getCell(1);
    noCell.value = i + 1;
    noCell.alignment = { vertical: 'middle', horizontal: 'center' };
    noCell.font = { bold: true, size: 11 };

    const statusCell = row.getCell(3);
    statusCell.value = isError ? 'ERROR' : '';
    statusCell.alignment = { vertical: 'middle', horizontal: 'center' };
    if (isError) {
      statusCell.font = { bold: true, size: 11, color: { argb: 'FFB91C1C' } };
      statusCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFEE2E2' },
      };
    }

    const noteCell = row.getCell(4);
    noteCell.value = caption.trim();
    noteCell.alignment = {
      vertical: 'middle',
      horizontal: 'left',
      wrapText: true,
    };
    noteCell.font = { size: 11 };

    if (isError) {
      noCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFEF2F2' },
      };
      noteCell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFEF2F2' },
      };
    }

    [1, 2, 3, 4].forEach((colIdx) => {
      row.getCell(colIdx).border = {
        top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });

    const buffer = await blob.arrayBuffer();
    const imageId = workbook.addImage({
      buffer,
      extension: 'png',
    });

    sheet.addImage(imageId, {
      tl: { col: 1.02, row: rowNumber - 1 + 0.04 },
      ext: { width: displayWidth, height: displayHeight },
      editAs: 'oneCell',
    });
  }

  const outBuffer = await workbook.xlsx.writeBuffer();
  const excelBlob = new Blob([outBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  triggerBlobDownload(excelBlob, `${sanitizeBaseName(baseName)}.xlsx`);
}

/**
 * Export selected frames into a Word (.docx) document with A4 layout,
 * vertical step headings (prefixed with red [ERROR] when marked), and full-width screenshots.
 */
export async function exportToDocx(
  items: ExportFrameItem[],
  documentTitle: string,
  baseName: string,
  locale: Locale
): Promise<void> {
  if (!items.length) return;
  const docx = await import('docx');
  const {
    Document,
    Packer,
    Paragraph,
    TextRun,
    ImageRun,
    HeadingLevel,
  } = docx;

  const A4_WIDTH_TWIPS = 11906;
  const A4_HEIGHT_TWIPS = 16838;
  const MARGIN_TWIPS = 1080; // 0.75 in
  const CONTENT_MAX_WIDTH_PX = 648;
  const CONTENT_MAX_HEIGHT_PX = 760;

  const dateLabel = new Date().toISOString().slice(0, 10);
  const subtitleText =
    locale === 'id'
      ? `${items.length} frame terpilih · Diekspor ${dateLabel}`
      : `${items.length} selected frames · Exported ${dateLabel}`;

  const children: InstanceType<typeof Paragraph>[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: documentTitle.trim() || baseName,
          bold: true,
          size: 36,
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 320 },
      children: [
        new TextRun({
          text: subtitleText,
          color: '64748B',
          size: 20,
        }),
      ],
    }),
  ];

  const defaultStepPrefix = locale === 'id' ? 'Langkah' : 'Step';

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const { frame, blob, caption, isError } = item;
    const cleanCaption = caption.trim();
    const labelText = cleanCaption || `${defaultStepPrefix} ${i + 1}`;

    let targetW = CONTENT_MAX_WIDTH_PX;
    let targetH = Math.round(
      targetW * (frame.height / Math.max(1, frame.width))
    );

    if (targetH > CONTENT_MAX_HEIGHT_PX) {
      targetH = CONTENT_MAX_HEIGHT_PX;
      targetW = Math.round(
        targetH * (frame.width / Math.max(1, frame.height))
      );
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());

    const headingRuns: InstanceType<typeof TextRun>[] = [
      new TextRun({
        text: `${i + 1}. `,
        bold: true,
        size: 24,
      }),
    ];

    if (isError) {
      headingRuns.push(
        new TextRun({
          text: '[ERROR] ',
          bold: true,
          color: 'DC2626',
          size: 24,
        })
      );
    }

    headingRuns.push(
      new TextRun({
        text: labelText,
        bold: true,
        size: 24,
      })
    );

    children.push(
      new Paragraph({
        keepNext: true,
        spacing: { before: 260, after: 120 },
        children: headingRuns,
      }),
      new Paragraph({
        spacing: { after: 220 },
        children: [
          new ImageRun({
            type: 'png',
            data: bytes,
            transformation: {
              width: targetW,
              height: targetH,
            },
          }),
        ],
      })
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              width: A4_WIDTH_TWIPS,
              height: A4_HEIGHT_TWIPS,
            },
            margin: {
              top: MARGIN_TWIPS,
              right: MARGIN_TWIPS,
              bottom: MARGIN_TWIPS,
              left: MARGIN_TWIPS,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, `${sanitizeBaseName(baseName)}.docx`);
}
