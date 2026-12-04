'use client';

import { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { Check, X } from 'lucide-react';
import { useLocale } from '@/components/Providers';

const RULER_TICKS = ['00:00', '00:06', '00:12', '00:18', '00:24'];

export function ScrollScrubReel() {
  const { t } = useLocale();
  const trackRef = useRef<HTMLDivElement>(null);
  const keyframes = t.landing.scrub.keyframes;

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ['start start', 'end end'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  const playheadLeft = useTransform(smooth, [0, 1], ['0%', '100%']);
  const [activeIdx, setActiveIdx] = useState(0);

  useMotionValueEvent(smooth, 'change', (v) => {
    const clamped = Math.max(0, Math.min(1, v));
    const next = Math.min(keyframes.length - 1, Math.floor(clamped * keyframes.length));
    setActiveIdx(next);
  });

  const jumpToKeyframe = (idx: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const docTop = window.scrollY + rect.top;
    const scrollable = Math.max(1, rect.height - window.innerHeight);
    const targetY = docTop + ((idx + 0.15) / keyframes.length) * scrollable;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  const active = keyframes[activeIdx];
  const sampledCount = (activeIdx + 1) * 12;
  const keptUpToNow = keyframes
    .slice(0, activeIdx + 1)
    .filter((k) => k.status === 'kept');
  const droppedCount = sampledCount - keptUpToNow.length;

  return (
    <section
      id="scrub-reel"
      className="relative border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]"
    >
      {/* Desktop Sticky Scroll-Scrubbed Deck */}
      <div ref={trackRef} className="hidden md:block relative h-[260vh]">
        <div className="sticky top-0 flex h-screen flex-col justify-center px-10 lg:px-16 pt-12">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
            {/* Section Title + Counters */}
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[var(--accent-primary)]">
                  {t.landing.scrub.eyebrow}
                </p>
                <h2 className="mt-1.5 font-display text-3xl lg:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
                  {t.landing.scrub.title}
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
                  {t.landing.scrub.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 font-mono-code text-xs">
                <span>
                  {t.landing.scrub.sampledLabel}:{' '}
                  <strong className="text-[var(--text-primary)]">
                    {sampledCount}
                  </strong>
                </span>
                <span className="h-3 w-px bg-[var(--border-subtle)]" />
                <span className="text-emerald-600 dark:text-emerald-400">
                  {t.landing.scrub.keptLabel}: <strong>{keptUpToNow.length}</strong>
                </span>
                <span className="h-3 w-px bg-[var(--border-subtle)]" />
                <span className="text-[var(--text-muted)]">
                  {t.landing.scrub.droppedLabel}: <strong>{droppedCount}</strong>
                </span>
              </div>
            </div>

            {/* Horizontal Timeline Scrubber */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-4">
              <div className="mb-2 flex items-center justify-between font-mono-code text-[11px] text-[var(--text-muted)]">
                {RULER_TICKS.map((tick) => (
                  <span key={tick}>{tick}</span>
                ))}
              </div>

              <div className="relative h-8 flex items-center">
                {/* Base Track */}
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)]" />

                {/* Keyframe Markers */}
                {keyframes.map((kf, idx) => {
                  const posPct = ((idx + 0.5) / keyframes.length) * 100;
                  const isCurrent = idx === activeIdx;
                  return (
                    <button
                      key={kf.id}
                      type="button"
                      onClick={() => jumpToKeyframe(idx)}
                      style={{ left: `${posPct}%` }}
                      className={`absolute -translate-x-1/2 flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono-code text-[10px] font-bold transition-all ${
                        isCurrent
                          ? 'z-20 scale-110 border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)] shadow-md'
                          : 'z-10 border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:border-[var(--accent-primary)]'
                      }`}
                    >
                      <span>{kf.num}</span>
                      <span className="hidden lg:inline">· {kf.ts}</span>
                    </button>
                  );
                })}

                {/* Scrubbing Playhead Needle */}
                <motion.div
                  style={{ left: playheadLeft }}
                  className="pointer-events-none absolute top-0 bottom-0 z-30 -translate-x-1/2 flex flex-col items-center"
                >
                  <div className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)] ring-4 ring-[var(--accent-primary)]/20" />
                  <div className="w-[2px] flex-1 bg-[var(--accent-primary)]" />
                </motion.div>
              </div>
            </div>

            {/* Split Deck: Source Monitor vs Contact Sheet */}
            <div className="grid grid-cols-12 gap-5">
              {/* Left 7 Cols: Source Video Monitor */}
              <div className="col-span-7 flex flex-col justify-between rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono-code text-[11px] font-semibold tracking-wider text-[var(--text-muted)]">
                    {t.landing.scrub.sourceLabel} · {active.ts}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-mono-code text-[11px] font-bold ${
                      active.status === 'kept'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                        : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                    }`}
                  >
                    {active.status === 'kept' ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <X className="h-3 w-3" />
                    )}
                    <span>
                      {active.status === 'kept'
                        ? t.landing.stage.diffDemo.kept
                        : t.landing.stage.diffDemo.skipped}
                    </span>
                  </span>
                </div>

                {/* Animated Simulated UI Screen */}
                <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <div className="flex h-full flex-col gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-3">
                    <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                      <div className="h-2.5 w-24 rounded bg-[var(--border-subtle)]" />
                      <div className="h-2.5 w-16 rounded bg-[var(--accent-primary)]/40" />
                    </div>
                    <div className="grid flex-1 grid-cols-4 gap-3">
                      <div className="col-span-1 rounded-lg bg-[var(--bg-surface)] p-2 flex flex-col gap-1.5">
                        <div className="h-2 w-full rounded bg-[var(--bg-subtle)]" />
                        <div className="h-2 w-3/4 rounded bg-[var(--bg-subtle)]" />
                      </div>
                      <div className="col-span-3 relative rounded-lg bg-[var(--bg-surface)] p-3">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={active.id}
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.25 }}
                            className="h-full w-full flex flex-col justify-between"
                          >
                            <div className="font-display text-sm font-bold text-[var(--text-primary)]">
                              {active.title}
                            </div>
                            {activeIdx === 2 && (
                              <div className="self-end w-36 rounded-lg border border-[var(--accent-primary)] bg-[var(--bg-canvas)] p-2 shadow-md flex flex-col gap-1.5">
                                <div className="h-2 w-full rounded bg-[var(--accent-primary)]/25" />
                                <div className="h-2 w-4/5 rounded bg-[var(--bg-subtle)]" />
                                <div className="h-2 w-3/4 rounded bg-[var(--bg-subtle)]" />
                              </div>
                            )}
                            {activeIdx === 3 && (
                              <div className="self-end rounded-lg bg-emerald-600 px-3 py-1.5 font-mono-code text-[11px] font-semibold text-white">
                                Saved successfully
                              </div>
                            )}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* 8x8 Grid Overlay Highlight on Keyframe 3 */}
                  {activeIdx === 2 && (
                    <div className="pointer-events-none absolute inset-0 grid grid-cols-8 grid-rows-8 p-4">
                      {Array.from({ length: 64 }, (_, cell) => {
                        const hit = [21, 22, 29, 30, 37, 38].includes(cell);
                        return (
                          <div
                            key={cell}
                            className={`border border-[var(--border-subtle)]/25 ${
                              hit
                                ? 'bg-[var(--accent-primary)]/25 border-[var(--accent-primary)]/70'
                                : ''
                            }`}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Telemetry Footer */}
                <div className="mt-3 flex items-center justify-between gap-4 text-xs">
                  <p className="text-[var(--text-muted)] line-clamp-1">
                    {active.desc}
                  </p>
                  <div className="flex shrink-0 items-center gap-3 font-mono-code">
                    <span className="text-[var(--text-muted)]">
                      Global:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {active.globalPct.toFixed(2)}%
                      </strong>
                    </span>
                    <span className="text-[var(--text-muted)]">
                      {t.landing.scrub.localLabel}:{' '}
                      <strong className="text-[var(--accent-primary)]">
                        {active.tilePct.toFixed(1)}%
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Right 5 Cols: Live Extracted Contact Sheet */}
              <div className="col-span-5 flex flex-col rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono-code text-[11px] font-semibold tracking-wider text-[var(--text-muted)]">
                    {t.landing.scrub.outputLabel}
                  </span>
                  <span className="font-mono-code text-[11px] font-bold text-[var(--accent-primary)]">
                    {keptUpToNow.length} PNG
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-2.5">
                  <AnimatePresence initial={false}>
                    {keptUpToNow.map((kf, orderIdx) => (
                      <motion.div
                        key={kf.id}
                        layout
                        initial={{ opacity: 0, y: 12, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.94 }}
                        transition={{
                          type: 'spring',
                          stiffness: 360,
                          damping: 28,
                        }}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] font-mono-code text-xs font-bold text-[var(--accent-ink)]">
                            #{orderIdx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                              {kf.title}
                            </div>
                            <div className="font-mono-code text-[11px] text-[var(--text-muted)]">
                              {kf.ts} · {t.landing.scrub.localLabel} {kf.tilePct.toFixed(1)}%
                            </div>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono-code text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                          PNG
                        </span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Stacked Timeline */}
      <div className="md:hidden px-5 py-16">
        <p className="font-mono-code text-xs uppercase tracking-[0.2em] text-[var(--accent-primary)]">
          {t.landing.scrub.eyebrow}
        </p>
        <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          {t.landing.scrub.title}
        </h2>
        <div className="mt-6 flex flex-col gap-3">
          {keyframes.map((kf) => (
            <div
              key={kf.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono-code text-xs font-bold text-[var(--accent-primary)]">
                  {kf.num} · {kf.ts}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono-code text-[10px] font-bold ${
                    kf.status === 'kept'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                  }`}
                >
                  {kf.status === 'kept'
                    ? t.landing.stage.diffDemo.kept
                    : t.landing.stage.diffDemo.skipped}
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                {kf.title}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{kf.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
