'use client';

import { useRef } from 'react';
import Link from 'next/link';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowDown, ArrowRight, Check, Layers } from 'lucide-react';
import { useLocale } from '@/components/Providers';

const FILMSTRIP_TOP = [
  { ts: '00:01.0', kept: true, order: 1, pct: '100%' },
  { ts: '00:01.5', kept: false, order: null, pct: '0.04%' },
  { ts: '00:02.0', kept: false, order: null, pct: '0.09%' },
  { ts: '00:04.5', kept: true, order: 2, pct: '9.4%' },
  { ts: '00:05.0', kept: false, order: null, pct: '0.12%' },
  { ts: '00:08.5', kept: true, order: 3, pct: '42.1%' },
  { ts: '00:09.0', kept: false, order: null, pct: '0.05%' },
  { ts: '00:12.0', kept: true, order: 4, pct: '14.8%' },
];

const FILMSTRIP_BOTTOM = [
  { ts: '00:14.0', kept: false, order: null, pct: '0.06%' },
  { ts: '00:16.5', kept: true, order: 5, pct: '18.2%' },
  { ts: '00:17.0', kept: false, order: null, pct: '0.11%' },
  { ts: '00:19.5', kept: true, order: 6, pct: '64.0%' },
  { ts: '00:20.0', kept: false, order: null, pct: '0.03%' },
  { ts: '00:22.0', kept: false, order: null, pct: '0.07%' },
  { ts: '00:23.5', kept: true, order: 7, pct: '11.5%' },
  { ts: '00:24.0', kept: false, order: null, pct: '0.02%' },
];

export function HeroSection() {
  const { t } = useLocale();
  const heroRef = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  // Scroll-scrubbed filmstrips & parallax stack
  const topStripX = useTransform(scrollYProgress, [0, 1], ['0%', '-18%']);
  const bottomStripX = useTransform(scrollYProgress, [0, 1], ['-12%', '6%']);
  const stackY = useTransform(scrollYProgress, [0, 1], [0, -56]);
  const cardSpread = useTransform(scrollYProgress, [0, 1], [0, 18]);

  // Pointer 3D tilt for Contact Sheet stack
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 200, damping: 24 });
  const tiltY = useSpring(rawTiltY, { stiffness: 200, damping: 24 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    rawTiltX.set(-ny * 10);
    rawTiltY.set(nx * 12);
  };

  const handlePointerLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  return (
    <section
      ref={heroRef}
      className="relative overflow-x-clip border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] pt-28 pb-12 sm:pt-32 sm:pb-16"
    >
      {/* Subtle Architectural Lightbox Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-optical-grid opacity-[0.45]"
        style={{
          maskImage:
            'radial-gradient(ellipse 75% 65% at 50% 35%, black 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 75% 65% at 50% 35%, black 35%, transparent 100%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-5 sm:px-10">
        {/* Main 12-Col Split */}
        <div className="grid items-center gap-12 lg:grid-cols-12">
          {/* Left: Kinetic Masked Headline & CTA */}
          <div className="lg:col-span-7 flex flex-col items-start gap-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-mono-code text-[11px] font-medium uppercase tracking-[0.18em] text-[var(--accent-primary)] shadow-xs"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{t.landing.hero.eyebrow}</span>
            </motion.div>

            <h1 className="font-display text-4xl sm:text-6xl lg:text-[64px] font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.02]">
              {t.landing.hero.headlineLines.map((line, i) => (
                <span key={line} className="block overflow-hidden pb-1">
                  <motion.span
                    className="block"
                    initial={{ y: '108%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{
                      duration: 0.72,
                      delay: 0.08 + i * 0.09,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: 0.35,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="max-w-xl text-base sm:text-lg leading-relaxed text-[var(--text-muted)]"
            >
              {t.landing.hero.subheadline}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.6,
                delay: 0.45,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <Link
                href="/studio"
                className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-[var(--accent-primary)] px-7 py-3.5 text-sm font-bold text-[var(--accent-ink)] shadow-lg shadow-[var(--accent-primary)]/25 hover:bg-[var(--accent-hover)] transition-colors"
              >
                <span>{t.landing.hero.ctaPrimary}</span>
                <span className="relative flex h-4 w-4 items-center justify-center overflow-hidden">
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-craft group-hover:translate-x-5" />
                  <ArrowRight className="absolute h-4 w-4 -translate-x-5 transition-transform duration-300 ease-craft group-hover:translate-x-0" />
                </span>
              </Link>

              <a
                href="#optical-lab"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-3.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
              >
                <span>{t.landing.hero.ctaSecondary}</span>
              </a>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="flex items-center gap-2.5 pt-2 font-mono-code text-xs text-[var(--text-muted)]"
            >
              <motion.span
                animate={{ y: [0, 4, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ArrowDown className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              </motion.span>
              <span>{t.landing.hero.scrollHint}</span>
            </motion.div>
          </div>

          {/* Right: Interactive 3D Parallax Contact-Sheet Stack */}
          <div
            className="lg:col-span-5"
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
            style={{ perspective: 1100 }}
          >
            <motion.div
              style={{
                y: stackY,
                rotateX: tiltX,
                rotateY: tiltY,
                transformStyle: 'preserve-3d',
              }}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.75, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative mx-auto w-full max-w-md rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-2xl"
            >
              {/* Lightbox Header Bar */}
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                  CONTACT SHEET · 4 SELECTED
                </span>
              </div>

              {/* 2x2 Contact Sheet Cards */}
              <div className="grid grid-cols-2 gap-3">
                {t.landing.hero.cardTitles.map((label, idx) => (
                  <motion.div
                    key={label}
                    style={{
                      y: idx % 2 === 1 ? cardSpread : 0,
                    }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                    className="group relative overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                        00:0{idx * 5 + 2}.0
                      </span>
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[var(--accent-primary)] px-1.5 font-mono-code text-[10px] font-bold text-[var(--accent-ink)]">
                        #{idx + 1}
                      </span>
                    </div>

                    {/* Stylized UI Miniature */}
                    <div className="aspect-video rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <div className="h-1.5 w-10 rounded bg-[var(--border-subtle)]" />
                        <div className="h-1.5 w-4 rounded bg-[var(--accent-primary)]/50" />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 flex-1 my-1.5">
                        <div className="rounded bg-[var(--bg-subtle)]" />
                        <div className="col-span-2 rounded bg-[var(--bg-subtle)] relative">
                          {idx === 1 && (
                            <div className="absolute right-1 top-1 h-4 w-8 rounded border border-[var(--accent-primary)] bg-[var(--bg-surface)] shadow-xs" />
                          )}
                          {idx === 2 && (
                            <div className="absolute inset-1.5 rounded border border-[var(--accent-primary)]/70 bg-[var(--bg-surface)]" />
                          )}
                          {idx === 3 && (
                            <div className="absolute bottom-1 right-1 h-2.5 w-10 rounded bg-emerald-500/80" />
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 truncate font-sans text-[11px] font-semibold text-[var(--text-primary)]">
                      {label}
                    </div>
                  </motion.div>
                ))}
              </div>

              {/* Bottom Export Pill */}
              <div className="mt-4 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 px-3.5 py-2.5 font-mono-code text-[11px]">
                <span className="flex items-center gap-1.5 text-[var(--text-primary)]">
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>01_00-02.0.png → .xlsx / .docx</span>
                </span>
                <span className="text-[var(--accent-primary)] font-semibold">
                  READY
                </span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Scroll-Linked Dual Filmstrip Ribbon */}
      <div className="relative z-10 mt-14 flex flex-col gap-3 border-y border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 py-4 overflow-x-clip">
        <motion.div
          style={{ x: topStripX }}
          className="flex w-max items-center gap-3 px-4"
        >
          {[...FILMSTRIP_TOP, ...FILMSTRIP_TOP].map((item, i) => (
            <div
              key={`top-${i}`}
              className={`flex w-44 shrink-0 flex-col gap-1.5 rounded-xl border p-2.5 ${
                item.kept
                  ? 'border-[var(--accent-primary)]/70 bg-[var(--bg-canvas)] shadow-xs'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 opacity-55'
              }`}
            >
              <div className="flex items-center justify-between font-mono-code text-[10px]">
                <span className="text-[var(--text-muted)]">{item.ts}</span>
                {item.kept ? (
                  <span className="rounded bg-[var(--accent-primary)] px-1.5 py-0.5 font-bold text-[var(--accent-ink)]">
                    {t.landing.hero.stripKeptLabel} #{item.order}
                  </span>
                ) : (
                  <span className="text-[var(--text-muted)]">
                    {t.landing.hero.stripDupLabel} · {item.pct}
                  </span>
                )}
              </div>
              <div className="h-10 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
            </div>
          ))}
        </motion.div>

        <motion.div
          style={{ x: bottomStripX }}
          className="flex w-max items-center gap-3 px-4"
        >
          {[...FILMSTRIP_BOTTOM, ...FILMSTRIP_BOTTOM].map((item, i) => (
            <div
              key={`bot-${i}`}
              className={`flex w-44 shrink-0 flex-col gap-1.5 rounded-xl border p-2.5 ${
                item.kept
                  ? 'border-[var(--accent-primary)]/70 bg-[var(--bg-canvas)] shadow-xs'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 opacity-55'
              }`}
            >
              <div className="flex items-center justify-between font-mono-code text-[10px]">
                <span className="text-[var(--text-muted)]">{item.ts}</span>
                {item.kept ? (
                  <span className="rounded bg-[var(--accent-primary)] px-1.5 py-0.5 font-bold text-[var(--accent-ink)]">
                    {t.landing.hero.stripKeptLabel} #{item.order}
                  </span>
                ) : (
                  <span className="text-[var(--text-muted)]">
                    {t.landing.hero.stripDupLabel} · {item.pct}
                  </span>
                )}
              </div>
              <div className="h-10 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
