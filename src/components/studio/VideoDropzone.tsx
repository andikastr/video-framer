'use client';

import { useRef, useState } from 'react';
import { Film, ShieldCheck, Upload } from 'lucide-react';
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
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center justify-center py-12 sm:py-20">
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
        className={`group flex w-full cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed p-10 sm:p-16 text-center transition-all ${
          dragging
            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10 scale-[1.01]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)]/70'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime,video/*"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />

        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--accent-primary)] shadow-inner transition-transform group-hover:scale-105">
          {dragging ? (
            <Film className="h-7 w-7" />
          ) : (
            <Upload className="h-7 w-7" />
          )}
        </div>

        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          {t.studio.dropzone.title}
        </h2>
        <p className="mt-2 max-w-md text-sm text-[var(--text-muted)]">
          {t.studio.dropzone.subtitle}
        </p>

        <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-bold text-[var(--accent-ink)] group-hover:bg-[var(--accent-hover)] transition-colors">
          {t.studio.dropzone.browse}
        </span>

        <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-1.5 text-xs text-[var(--text-muted)]">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          <span>{t.studio.dropzone.privacy}</span>
        </div>
      </div>

      {error && (
        <div className="mt-4 w-full rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}
    </div>
  );
}
