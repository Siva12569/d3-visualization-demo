import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Size } from '../charts/shared/dimensions';

const EMPTY_SIZE: Size = { width: 0, height: 0 };

function sameSize(a: Size, b: Size): boolean {
  return a.width === b.width && a.height === b.height;
}

/**
 * Measures an element's content box. The first measurement is synchronous (before paint),
 * later ones come from a ResizeObserver, batched to one per animation frame. The returned
 * object keeps its identity while the rounded size is unchanged, so effects that depend on
 * it re-run only on real resizes.
 */
export function useElementSize<T extends HTMLElement>(): [RefObject<T | null>, Size] {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<Size>(EMPTY_SIZE);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    const update = (next: Size) => {
      setSize((previous) => (sameSize(previous, next) ? previous : next));
    };

    const rect = element.getBoundingClientRect();
    update({ width: Math.round(rect.width), height: Math.round(rect.height) });

    if (typeof ResizeObserver === 'undefined') return undefined;

    let frame = 0;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const next = {
        width: Math.round(entry.contentRect.width),
        height: Math.round(entry.contentRect.height),
      };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        update(next);
      });
    });
    observer.observe(element);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return [ref, size];
}
