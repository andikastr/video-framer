'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Film } from 'lucide-react';
import { useLocale } from '@/components/Providers';
import { TopControls } from '@/components/TopControls';

export function FooterCta() {
  const { t } = useLocale();
  const ctaRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: ctaRef,
    offset: ['start end', 'center center'],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [0.94, 1]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [0.55, 1]);

  return (
    <>
      {/* Scroll-Linked Optical Aperture CTA */}
      <section className="bg-[var(--bg-canvas)] px-5 py-20 sm:px-10 lg:px-16">
        <motion.div
          ref={ctaRef}
          style={{ scale, opacity }}
          className="mx-auto max-w-5xl overflow-hidden rounded-[32px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 sm:p-14 text-center shadow-xl"
        >
          <p className="font-mono-code text-xs uppercase tracking-[0.22em] text-[var(--accent-primary)]">
            {t.landing.cta.eyebrow}
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.08]">
            {t.landing.cta.title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base text-[var(--text-muted)]">
            {t.landing.cta.subtitle}
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              href="/studio"
              className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-[var(--accent-primary)] px-8 py-4 text-sm font-bold text-[var(--accent-ink)] shadow-lg shadow-[var(--accent-primary)]/25 hover:bg-[var(--accent-hover)] transition-colors"
            >
              <span>{t.landing.cta.button}</span>
              <span className="relative flex h-4 w-4 items-center justify-center overflow-hidden">
                <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-craft group-hover:translate-x-5" />
                <ArrowRight className="absolute h-4 w-4 -translate-x-5 transition-transform duration-300 ease-craft group-hover:translate-x-0" />
              </span>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Editorial Footer */}
      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-10 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
              <Film className="h-4 w-4 text-[var(--accent-primary)]" />
              <span>{t.brand}</span>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {t.landing.footer.note}
            </p>
          </div>

          <div className="flex items-center gap-4">
            <TopControls />
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors"
            >
              <span>{t.landing.footer.studioLink}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </footer>
    </>
  );
}
