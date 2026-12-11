'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

const ScrollDeformedCanvas = dynamic(() => import('./ScrollDeformedCanvas'), {
  ssr: false,
});

const CursorShowcase = dynamic(() => import('./CursorShowcase'), {
  ssr: false,
});

/**
 * Defers loading and initialization of ScrollDeformedCanvas until the browser is idle,
 * keeping Three.js out of the critical initial hydration path.
 */
export function DeferredScrollDeformedCanvas() {
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(() => setShouldLoad(true), { timeout: 1500 });
      return () => win.cancelIdleCallback?.(id);
    }

    const timer = setTimeout(() => setShouldLoad(true), 400);
    return () => clearTimeout(timer);
  }, []);

  return shouldLoad ? <ScrollDeformedCanvas /> : null;
}

/**
 * Reserves exact layout height for CursorShowcase (CLS = 0) and only loads/mounts
 * the Three.js / R3F bundle when the section approaches the viewport.
 */
export function DeferredCursorShowcase() {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (shouldLoad) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '800px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  if (shouldLoad) {
    return <CursorShowcase />;
  }

  return <div ref={sentinelRef} className="relative h-[225vh] max-md:h-[150vh]" aria-hidden="true" />;
}
