'use client';

import { useState } from 'react';
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
} from 'framer-motion';
import { useLocale } from '@/components/Providers';

function formatTimecode(progress: number): string {
  const totalTenths = Math.round(progress * 240); // 00:00.0 -> 00:24.0
  const mins = Math.floor(totalTenths / 600);
  const rem = totalTenths % 600;
  const secs = Math.floor(rem / 10);
  const tenth = rem % 10;
  return `00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenth}`;
}

export function TimecodeScrollRail() {
  const { t } = useLocale();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  const [hudState, setHudState] = useState({
    tc: '00:00:00.0',
    frame: '001',
    reelIdx: 0,
  });

  useMotionValueEvent(smoothProgress, 'change', (latest) => {
    const clamped = Math.max(0, Math.min(1, latest));
    const frameNum = Math.max(1, Math.min(240, Math.round(clamped * 239) + 1));
    const reelIdx = Math.min(4, Math.floor(clamped * 4.99));
    setHudState({
      tc: formatTimecode(clamped),
      frame: String(frameNum).padStart(3, '0'),
      reelIdx,
    });
  });

  const reelLabel = t.landing.hud.reels[hudState.reelIdx] ?? 'HERO';

  return (
    <>
      {/* 2px Scroll Progress Bar pinned under Navbar */}
      <div className="pointer-events-none fixed top-[57px] left-0 right-0 z-40 h-[2px] bg-[var(--border-subtle)]/40">
        <motion.div
          style={{ scaleX: smoothProgress }}
          className="h-full origin-left bg-[var(--accent-primary)]"
        />
      </div>

      {/* Floating SMPTE Timecode HUD Pill */}
      <aside
        aria-hidden="true"
        className="pointer-events-none fixed bottom-5 left-5 z-40 hidden lg:flex items-center gap-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-3.5 py-2 font-mono-code text-[11px] shadow-lg backdrop-blur-md"
      >
        <span className="flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
          <span>{reelLabel}</span>
        </span>
        <span className="h-3 w-px bg-[var(--border-subtle)]" />
        <span className="tabular-nums text-[var(--text-primary)]">
          {t.landing.hud.timecodePrefix} {hudState.tc}
        </span>
        <span className="h-3 w-px bg-[var(--border-subtle)]" />
        <span className="tabular-nums text-[var(--text-muted)]">
          {t.landing.hud.framePrefix} {hudState.frame}/240
        </span>
      </aside>
    </>
  );
}
