'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  RotateCcw,
} from 'lucide-react';
import { useLocale } from '@/components/Providers';
import { SENSITIVITY_PRESETS, SensitivityKey } from '@/lib/frame-extractor';

type TabId = 'diff' | 'order' | 'export';
type ScenarioId = 'dropdown' | 'idle' | 'page';

const SCENARIO_METRICS: Record<
  ScenarioId,
  { globalPct: number; tilePct: number; activeCells: number[] }
> = {
  dropdown: {
    globalPct: 0.48,
    tilePct: 9.4,
    activeCells: [11, 12, 19, 20, 27, 28],
  },
  idle: {
    globalPct: 0.08,
    tilePct: 0.9,
    activeCells: [35],
  },
  page: {
    globalPct: 68.4,
    tilePct: 92.0,
    activeCells: Array.from({ length: 64 }, (_, i) => i),
  },
};

const DEMO_CARDS = [
  { id: 'f1', ts: '00:00:04.0', labelId: 'Halaman Login', labelEn: 'Login Screen' },
  { id: 'f2', ts: '00:00:11.5', labelId: 'Dashboard Utama', labelEn: 'Main Dashboard' },
  { id: 'f3', ts: '00:00:19.0', labelId: 'Modal Tambah Data', labelEn: 'Create Modal' },
  { id: 'f4', ts: '00:00:26.5', labelId: 'Notifikasi Sukses', labelEn: 'Success Toast' },
];

export function InteractiveStage() {
  const { t, locale } = useLocale();
  const [activeTab, setActiveTab] = useState<TabId>('diff');
  const [hoveredCell, setHoveredCell] = useState<number | null>(null);

  // Tab 1 state
  const [sensitivity, setSensitivity] = useState<SensitivityKey>('medium');
  const [scenario, setScenario] = useState<ScenarioId>('dropdown');

  // Tab 2 state
  const [clickedOrder, setClickedOrder] = useState<string[]>(['f1', 'f3', 'f4']);

  const preset = SENSITIVITY_PRESETS[sensitivity];
  const metrics = SCENARIO_METRICS[scenario];
  const isKept =
    metrics.globalPct >= preset.globalPct || metrics.tilePct >= preset.tilePct;

  const toggleDemoCard = (id: string) => {
    setClickedOrder((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const hoveredRow = hoveredCell !== null ? Math.floor(hoveredCell / 8) + 1 : null;
  const hoveredCol = hoveredCell !== null ? (hoveredCell % 8) + 1 : null;
  const hoveredHit =
    hoveredCell !== null && metrics.activeCells.includes(hoveredCell);

  return (
    <section
      id="optical-lab"
      className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-20 sm:px-10 lg:px-16"
    >
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[var(--accent-primary)]">
            {t.landing.stage.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)] max-w-2xl">
            {t.landing.stage.title}
          </h2>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm"
        >
          {/* Integrated Single-Row Workbench Tab Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-2 sm:px-4">
            {t.landing.stage.tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as TabId)}
                  className={`relative shrink-0 whitespace-nowrap rounded-md px-4 py-2 text-xs sm:text-sm font-semibold transition-colors ${
                    active
                      ? 'text-[var(--accent-ink)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="vf-lab-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-md bg-[var(--accent-primary)]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="p-6 sm:p-8">
          {activeTab === 'diff' && (
            <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7 flex flex-col gap-3">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  {/* Stylized UI Mockup */}
                  <div className="flex h-full flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3">
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <div className="flex gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-subtle)]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-subtle)]" />
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--border-subtle)]" />
                      </div>
                      <div className="h-2.5 w-32 rounded bg-[var(--border-subtle)]" />
                    </div>
                    <div className="grid flex-1 grid-cols-3 gap-3">
                      <div className="rounded-lg bg-[var(--bg-surface)]/80" />
                      <div className="col-span-2 rounded-lg bg-[var(--bg-surface)]/80 relative">
                        {scenario === 'dropdown' && (
                          <div className="absolute left-4 top-3 h-24 w-28 rounded-lg border border-[var(--accent-primary)]/60 bg-[var(--bg-surface)] shadow-md" />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Interactive 8x8 Grid Overlay */}
                  <div
                    onMouseLeave={() => setHoveredCell(null)}
                    className="absolute inset-0 grid grid-cols-8 grid-rows-8 p-4"
                  >
                    {Array.from({ length: 64 }, (_, idx) => {
                      const isChanged = metrics.activeCells.includes(idx);
                      const isHovered = hoveredCell === idx;
                      return (
                        <motion.div
                          key={`${scenario}-${idx}`}
                          onMouseEnter={() => setHoveredCell(idx)}
                          initial={false}
                          animate={{
                            scale: isHovered ? 1.06 : 1,
                          }}
                          transition={{ duration: 0.15 }}
                          className={`border transition-colors duration-200 ${
                            isHovered
                              ? 'z-10 border-[var(--accent-primary)] bg-[var(--accent-primary)]/35'
                              : isChanged
                              ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/20'
                              : 'border-[var(--border-subtle)]/35 bg-transparent'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Cell Telemetry Bar */}
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono-code text-[11px] text-[var(--text-muted)]">
                  <span>
                    {hoveredRow !== null
                      ? `(${hoveredRow}, ${hoveredCol}) · ${
                          hoveredHit
                            ? t.landing.stage.regionChanged
                            : t.landing.stage.regionStatic
                        }`
                      : t.landing.stage.tileHoverHint}
                  </span>
                  <span className="text-[var(--accent-primary)]">
                    {t.landing.stage.zonesLabel}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-5">
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  {t.landing.stage.diffDemo.caption}
                </p>

                <div>
                  <div className="mb-2 font-mono-code text-xs uppercase tracking-wider text-[var(--text-muted)]">
                    {t.landing.stage.diffDemo.scenarioLabel}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {t.landing.stage.diffDemo.scenarios.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setScenario(sc.id as ScenarioId)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          scenario === sc.id
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/12 text-[var(--accent-primary)] font-semibold'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {sc.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 font-mono-code text-xs uppercase tracking-wider text-[var(--text-muted)]">
                    {t.landing.stage.diffDemo.sensitivityLabel}
                  </div>
                  <div className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
                    {(['low', 'medium', 'high'] as SensitivityKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setSensitivity(key)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold uppercase transition-colors ${
                          sensitivity === key
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {key}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {t.landing.stage.diffDemo.globalLabel}
                    </div>
                    <div className="mt-1 font-mono-code text-xl font-semibold text-[var(--text-primary)]">
                      {metrics.globalPct.toFixed(2)}%
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <motion.div
                        animate={{
                          width: `${Math.min(100, (metrics.globalPct / 5) * 100)}%`,
                        }}
                        className="h-full bg-[var(--accent-secondary)]"
                      />
                    </div>
                    <div className="mt-1 font-mono-code text-[11px] text-[var(--text-muted)]">
                      {t.landing.stage.diffDemo.thresholdLabel} ≥{preset.globalPct}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {t.landing.stage.diffDemo.tileLabel}
                    </div>
                    <div className="mt-1 font-mono-code text-xl font-semibold text-[var(--text-primary)]">
                      {metrics.tilePct.toFixed(1)}%
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                      <motion.div
                        animate={{
                          width: `${Math.min(100, (metrics.tilePct / 25) * 100)}%`,
                        }}
                        className="h-full bg-[var(--accent-primary)]"
                      />
                    </div>
                    <div className="mt-1 font-mono-code text-[11px] text-[var(--text-muted)]">
                      {t.landing.stage.diffDemo.thresholdLabel} ≥{preset.tilePct}%
                    </div>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between">
                    <span className="font-mono-code text-xs text-[var(--text-muted)]">
                      {t.landing.stage.resultLabel}:
                    </span>
                    <span
                      className={`rounded-md px-2.5 py-1 font-mono-code text-xs font-bold ${
                        isKept
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                      }`}
                    >
                      {isKept
                        ? t.landing.stage.diffDemo.kept
                        : t.landing.stage.diffDemo.skipped}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'order' && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6 flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-[var(--text-muted)]">
                    {t.landing.stage.orderDemo.caption}
                  </p>
                  <button
                    type="button"
                    onClick={() => setClickedOrder([])}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t.landing.stage.orderDemo.reset}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {DEMO_CARDS.map((card) => {
                    const orderIdx = clickedOrder.indexOf(card.id);
                    const isSelected = orderIdx >= 0;
                    const label = locale === 'id' ? card.labelId : card.labelEn;

                    return (
                      <motion.button
                        key={card.id}
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => toggleDemoCard(card.id)}
                        className={`group relative flex flex-col overflow-hidden rounded-xl border-2 p-3 text-left transition-colors ${
                          isSelected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/10'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--text-muted)]'
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                            {card.ts}
                          </span>
                          <span
                            className={`flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 font-mono-code text-xs font-bold ${
                              isSelected
                                ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                                : 'border border-[var(--border-subtle)] text-transparent'
                            }`}
                          >
                            {isSelected ? `#${orderIdx + 1}` : <Check className="h-3 w-3" />}
                          </span>
                        </div>
                        <div className="h-14 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 flex items-end">
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {label}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  <div className="grid grid-cols-12 border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 font-mono-code text-xs font-semibold text-[var(--text-primary)]">
                    <div className="col-span-2">{t.landing.stage.orderDemo.excelHeaderNo}</div>
                    <div className="col-span-5">{t.landing.stage.orderDemo.excelHeaderImg}</div>
                    <div className="col-span-5">{t.landing.stage.orderDemo.excelHeaderNote}</div>
                  </div>
                  <div className="divide-y divide-[var(--border-subtle)] min-h-[212px]">
                    <AnimatePresence initial={false}>
                      {clickedOrder.length === 0 ? (
                        <div className="flex h-[212px] items-center justify-center px-4 text-center text-sm text-[var(--text-muted)]">
                          {t.landing.stage.orderDemo.emptyHint}
                        </div>
                      ) : (
                        clickedOrder.map((id, idx) => {
                          const card = DEMO_CARDS.find((c) => c.id === id);
                          if (!card) return null;
                          const label = locale === 'id' ? card.labelId : card.labelEn;
                          return (
                            <motion.div
                              key={id}
                              layout
                              initial={{ opacity: 0, x: -12 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 12 }}
                              transition={{
                                type: 'spring',
                                stiffness: 380,
                                damping: 28,
                              }}
                              className="grid grid-cols-12 items-center px-4 py-2.5 text-xs"
                            >
                              <div className="col-span-2 font-mono-code font-bold text-[var(--accent-primary)]">
                                {idx + 1}
                              </div>
                              <div className="col-span-5 pr-3">
                                <div className="h-9 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 flex items-center font-mono-code text-[11px] text-[var(--text-muted)]">
                                  PNG · {card.ts}
                                </div>
                              </div>
                              <div className="col-span-5 text-[var(--text-primary)] font-medium">
                                {label}
                              </div>
                            </motion.div>
                          );
                        })
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'export' && (
            <div className="flex flex-col gap-6">
              <p className="text-sm text-[var(--text-muted)]">
                {t.landing.stage.exportDemo.caption}
              </p>
              <div className="grid gap-4 md:grid-cols-3">
                {t.landing.stage.exportDemo.cards.map((card, i) => {
                  const Icon =
                    i === 0
                      ? FolderArchive
                      : i === 1
                      ? FileSpreadsheet
                      : FileText;
                  return (
                    <motion.div
                      key={card.ext}
                      whileHover={{ y: -4 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                      className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary)]/12 text-[var(--accent-primary)]">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="font-mono-code text-xs font-bold text-[var(--accent-primary)]">
                          {card.ext}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                        {card.title}
                      </h3>
                      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                        {card.desc}
                      </p>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
