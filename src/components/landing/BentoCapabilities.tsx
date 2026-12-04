'use client';

import { motion } from 'framer-motion';
import {
  Camera,
  FileSpreadsheet,
  Grid,
  ListOrdered,
  ShieldCheck,
} from 'lucide-react';
import { useLocale } from '@/components/Providers';

const HEATMAP_CELLS = [
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 1, 1, 0, 0, 0, 0,
  0, 0, 1, 2, 1, 0, 0, 0,
  0, 0, 0, 2, 2, 0, 0, 0,
  0, 0, 0, 1, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0,
];

export function BentoCapabilities() {
  const { t } = useLocale();
  const cards = t.landing.bento.cards;

  return (
    <section
      id="capabilities"
      className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-20 sm:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-12">
          <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[var(--accent-primary)]">
            {t.landing.bento.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] max-w-2xl">
            {t.landing.bento.title}
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* Card 0: 8x8 Local-Aware Dedup (7 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col justify-between gap-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono-code text-[11px] font-semibold text-[var(--accent-primary)]">
                  {cards[0].tag}
                </span>
                <h3 className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)]">
                  {cards[0].title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)] max-w-lg">
                  {cards[0].desc}
                </p>
              </div>
              <span className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-primary)]">
                <Grid className="h-5 w-5" />
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              <div className="grid grid-cols-8 gap-1">
                {HEATMAP_CELLS.map((lvl, idx) => (
                  <span
                    key={idx}
                    className={`h-2.5 w-2.5 rounded-[2px] ${
                      lvl === 2
                        ? 'bg-[var(--accent-primary)]'
                        : lvl === 1
                        ? 'bg-[var(--accent-primary)]/45'
                        : 'bg-[var(--bg-subtle)]'
                    }`}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5 font-mono-code text-[11px]">
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[var(--text-muted)]">
                  Low
                </span>
                <span className="rounded-md border border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 px-2.5 py-1 font-bold text-[var(--accent-primary)]">
                  Medium
                </span>
                <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[var(--text-muted)]">
                  High
                </span>
              </div>
            </div>
          </motion.div>

          {/* Card 1: Click-Order & Drag Reorder (5 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex flex-col justify-between gap-6 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="font-mono-code text-[11px] font-semibold text-[var(--accent-primary)]">
                  {cards[1].tag}
                </span>
                <h3 className="mt-1.5 font-display text-2xl font-bold text-[var(--text-primary)]">
                  {cards[1].title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  {cards[1].desc}
                </p>
              </div>
              <span className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-primary)]">
                <ListOrdered className="h-5 w-5" />
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
              {['#1', '#2', '#3'].map((num, i) => (
                <div
                  key={num}
                  className="flex flex-1 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--accent-primary)] font-mono-code text-xs font-bold text-[var(--accent-ink)]">
                    {num}
                  </span>
                  <div className="h-2 flex-1 rounded bg-[var(--bg-subtle)]" />
                  {i < 2 && (
                    <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                      →
                    </span>
                  )}
                </div>
              ))}
            </div>
          </motion.div>

          {/* Card 2: Manual Frame Snap (4 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-4 flex flex-col justify-between gap-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6"
          >
            <div>
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-primary)]">
                <Camera className="h-5 w-5" />
              </div>
              <div className="font-mono-code text-[11px] font-semibold text-[var(--accent-primary)]">
                {cards[2].tag}
              </div>
              <h3 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
                {cards[2].title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                {cards[2].desc}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono-code text-[11px] text-[var(--text-muted)]">
              Zoom 200% · Compare · Capture
            </div>
          </motion.div>

          {/* Card 3: Large Excel & A4 Word (4 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-4 flex flex-col justify-between gap-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6"
          >
            <div>
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--accent-primary)]">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div className="font-mono-code text-[11px] font-semibold text-[var(--accent-primary)]">
                {cards[3].tag}
              </div>
              <h3 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
                {cards[3].title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                {cards[3].desc}
              </p>
            </div>
            <div className="flex gap-2 font-mono-code text-[11px]">
              <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-primary)]">
                .ZIP
              </span>
              <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-primary)]">
                .XLSX
              </span>
              <span className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[var(--text-primary)]">
                .DOCX
              </span>
            </div>
          </motion.div>

          {/* Card 4: 100% Private in Browser (4 cols) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.5, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-4 flex flex-col justify-between gap-5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6"
          >
            <div>
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="font-mono-code text-[11px] font-semibold text-[var(--accent-primary)]">
                {cards[4].tag}
              </div>
              <h3 className="mt-1 font-display text-xl font-bold text-[var(--text-primary)]">
                {cards[4].title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                {cards[4].desc}
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-mono-code text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
              0 KB UPLOADED
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
