import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

/**
 * jsdom lacks layout, ResizeObserver and matchMedia. These stubs give every element a fixed
 * size and report reduced motion, so D3 transitions resolve immediately in tests.
 */
export const TEST_SIZE = { width: 800, height: 400 } as const;

class ResizeObserverStub implements ResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe(target: Element): void {
    const entry = {
      target,
      contentRect: {
        ...TEST_SIZE,
        x: 0,
        y: 0,
        top: 0,
        left: 0,
        right: TEST_SIZE.width,
        bottom: TEST_SIZE.height,
      },
    } as unknown as ResizeObserverEntry;
    this.callback([entry], this);
  }
  unobserve = vi.fn();
  disconnect = vi.fn();
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub);

vi.stubGlobal(
  'matchMedia',
  (query: string): MediaQueryList =>
    ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }) as Partial<MediaQueryList> as MediaQueryList,
);

Element.prototype.getBoundingClientRect = function getBoundingClientRect(): DOMRect {
  return {
    ...TEST_SIZE,
    x: 0,
    y: 0,
    top: 0,
    left: 0,
    right: TEST_SIZE.width,
    bottom: TEST_SIZE.height,
    toJSON: () => ({}),
  };
};

/**
 * jsdom does not implement SVG transform lists, which d3-interpolate reads when a transition
 * animates a `transform` attribute. This minimal polyfill supports the translate/scale/rotate
 * forms the charts use.
 */
interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

const multiply = (m: Affine, n: Affine): Affine => ({
  a: m.a * n.a + m.c * n.b,
  b: m.b * n.a + m.d * n.b,
  c: m.a * n.c + m.c * n.d,
  d: m.b * n.c + m.d * n.d,
  e: m.a * n.e + m.c * n.f + m.e,
  f: m.b * n.e + m.d * n.f + m.f,
});

function parseTransform(value: string | null): Affine {
  let matrix: Affine = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  for (const [, name, rawArgs] of (value ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const args = (rawArgs ?? '')
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    const [p = 0, q] = args;
    if (name === 'translate') {
      matrix = multiply(matrix, { a: 1, b: 0, c: 0, d: 1, e: p, f: q ?? 0 });
    } else if (name === 'scale') {
      matrix = multiply(matrix, { a: p, b: 0, c: 0, d: q ?? p, e: 0, f: 0 });
    } else if (name === 'rotate') {
      const r = (p * Math.PI) / 180;
      matrix = multiply(matrix, {
        a: Math.cos(r),
        b: Math.sin(r),
        c: -Math.sin(r),
        d: Math.cos(r),
        e: 0,
        f: 0,
      });
    }
  }
  return matrix;
}

if (!('transform' in SVGElement.prototype)) {
  Object.defineProperty(SVGElement.prototype, 'transform', {
    get(this: SVGElement) {
      const matrix = parseTransform(this.getAttribute('transform'));
      return { baseVal: { consolidate: () => ({ matrix }) } };
    },
  });
}

afterEach(() => {
  cleanup();
});
