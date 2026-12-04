'use client';

import Link from 'next/link';
import { MotionConfig } from 'framer-motion';
import { ArrowRight, Film } from 'lucide-react';
import SmoothScroll from '@/components/landing/SmoothScroll';
import { TimecodeScrollRail } from '@/components/landing/TimecodeScrollRail';
import { HeroSection } from '@/components/landing/HeroSection';
import { ScrollScrubReel } from '@/components/landing/ScrollScrubReel';
import { InteractiveStage } from '@/components/landing/InteractiveStage';
import { BentoCapabilities } from '@/components/landing/BentoCapabilities';
import { FooterCta } from '@/components/landing/FooterCta';
import { TopControls } from '@/components/TopControls';
import { useLocale } from '@/components/Providers';

export default function LandingPage() {
  const { t } = useLocale();

  return (
    <SmoothScroll>
      <MotionConfig reducedMotion="user">
        {/* Top Sticky Navbar */}
        <header className="fixed top-0 left-0 right-0 z-50 border-b border-[var(--border-subtle)]/80 bg-[var(--bg-canvas)]/88 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-10">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-display text-base font-bold tracking-tight text-[var(--text-primary)]"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-[var(--accent-ink)]">
                <Film className="h-4 w-4" />
              </span>
              <span>{t.brand}</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-[var(--text-muted)]">
              <a
                href="#scrub-reel"
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {t.nav.scrubber}
              </a>
              <a
                href="#optical-lab"
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {t.nav.lab}
              </a>
              <a
                href="#capabilities"
                className="hover:text-[var(--text-primary)] transition-colors"
              >
                {t.nav.specs}
              </a>
            </nav>

            <div className="flex items-center gap-2.5">
              <TopControls compact />
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-[var(--accent-ink)] hover:bg-[var(--accent-hover)] transition-colors"
              >
                <span>{t.nav.openStudio}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </header>

        <TimecodeScrollRail />

        <main className="relative">
          <HeroSection />
          <ScrollScrubReel />
          <InteractiveStage />
          <BentoCapabilities />
          <FooterCta />
        </main>
      </MotionConfig>
    </SmoothScroll>
  );
}
