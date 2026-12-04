'use client';

import { useEffect } from 'react';
import { ReactLenis, useLenis } from 'lenis/react';
import { usePathname } from 'next/navigation';

function ScrollHelper() {
  const lenis = useLenis();
  const pathname = usePathname();

  useEffect(() => {
    if (!lenis || typeof lenis.scrollTo !== 'function') return;
    lenis.scrollTo(0, { immediate: true });
  }, [pathname, lenis]);

  return null;
}

export default function SmoothScroll({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.1,
        duration: 1.5,
        smoothWheel: true,
        prevent: (node) => {
          if (!node || typeof node.closest !== 'function') return false;
          return Boolean(node.closest('[data-lenis-prevent]'));
        },
      }}
    >
      <ScrollHelper />
      {children}
    </ReactLenis>
  );
}
