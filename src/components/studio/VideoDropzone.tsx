'use client';

import { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Film,
  FolderArchive,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { useLocale } from '@/components/Providers';

export function VideoDropzone({
  onFileSelected,
  error,
}: {
  onFileSelected: (file: File) => void;
  error?: string | null;
}) {
  const { t } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onFileSelected(files[0]);
  };

  return (
    <div className="mx-auto w-full max-w-5xl py-8 sm:py-14">
      <div className="grid gap-5 lg:grid-cols-12 items-stretch">
        {/* Left: Precision Intake Dropzone Card */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <span className="font-mono-code text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent-primary)]">
              {t.studio.dropzone.intakeEyebrow}
            </span>
            <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
              {t.studio.dropzone.formatsValue}
            </span>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            className={`group relative flex flex-1 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 sm:p-12 text-center transition-all ${
              dragging
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 hover:border-[var(--accent-primary)]/70'
            }`}
          >
            {/* Corner Viewfinder Brackets */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 border-t-2 border-l-2 transition-colors ${
                dragging
                  ? 'border-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] group-hover:border-[var(--accent-primary)]'
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-2.5 right-2.5 h-3.5 w-3.5 border-t-2 border-r-2 transition-colors ${
                dragging
                  ? 'border-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] group-hover:border-[var(--accent-primary)]'
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b-2 border-l-2 transition-colors ${
                dragging
                  ? 'border-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] group-hover:border-[var(--accent-primary)]'
              }`}
            />
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b-2 border-r-2 transition-colors ${
                dragging
                  ? 'border-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] group-hover:border-[var(--accent-primary)]'
              }`}
            />

            <input
              ref={inputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime,video/*"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />

            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-xs transition-transform group-hover:scale-105">
              {dragging ? (
                <Film className="h-6 w-6" />
              ) : (
                <Upload className="h-6 w-6" />
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              {dragging
                ? t.studio.dropzone.dropActiveTitle
                : t.studio.dropzone.title}
            </h1>
            <p className="mt-2 max-w-md text-sm text-[var(--text-muted)]">
              {t.studio.dropzone.subtitle}
            </p>

            <span className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-bold text-[var(--accent-ink)] group-hover:bg-[var(--accent-hover)] transition-colors">
              {t.studio.dropzone.browse}
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{t.studio.dropzone.privacy}</span>
            </span>
          </div>

          {error && (
            <div className="mt-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}
        </div>

        {/* Right: Studio Pre-Flight Guide & Output Summary */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Workflow Steps Card */}
          <div className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              {t.studio.dropzone.workflowTitle}
            </h2>

            <div className="mt-4 flex flex-col gap-4">
              {t.studio.dropzone.steps.map((step) => (
                <div key={step.num} className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[var(--bg-subtle)] font-mono-code text-xs font-bold text-[var(--accent-primary)]">
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-[var(--text-primary)]">
                      {step.title}
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--text-muted)]">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Default Preset & Export Formats Card */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-sm flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>{t.studio.dropzone.defaultsTitle}</span>
              </span>
              <span className="font-mono-code text-xs font-semibold text-[var(--text-primary)]">
                {t.studio.dropzone.defaultsValue}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 font-mono-code text-xs font-semibold text-[var(--text-primary)]">
                <FolderArchive className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>.ZIP</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 font-mono-code text-xs font-semibold text-[var(--text-primary)]">
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>.XLSX</span>
              </div>
              <div className="flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 font-mono-code text-xs font-semibold text-[var(--text-primary)]">
                <FileText className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" />
                <span>.DOCX</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
