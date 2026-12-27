'use client';

import {
  useLayoutEffect,
  ViewTransition,
  type ReactNode,
  type ViewTransitionInstance,
} from 'react';
import { useRouter } from 'next/navigation';
import { OUTLINES } from '@/components/home/hero/outlines';
import { animateTraversals, enterPage, type Point } from './traversal';

const TIMING = { duration: 600, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };
const TURN = -Math.PI / 4;
/** Enough for the turn to look round between straight steps. */
const STEPS = 16;
/** From the centre of the outline to its notches, as a part of its size. */
const NOTCH = 0.43;

/** Where the link to the next page was clicked, or its centre from the keyboard. Unset if unknown. */
let followed: Point | undefined;
/** How far the page was scrolled when going back from it. */
let leftAt = 0;

const trackLink = ({ target, detail, clientX, clientY }: MouseEvent) => {
  const link = (target as Element).closest('a');
  if (!link) return;
  if (detail > 0) {
    followed = { x: clientX, y: clientY };
    return;
  }
  const { x, y, width, height } = link.getBoundingClientRect();
  followed = { x: x + width / 2, y: y + height / 2 };
};

// Outside the component, to catch links followed while the first page is still hydrating.
if (typeof window !== 'undefined') {
  addEventListener('click', trackLink, { capture: true });
  animateTraversals((origin) => {
    followed = origin;
    leftAt = scrollY;
  });
}

const outlineAt = (origin: Point, size: number, angle: number) => {
  const cos = (Math.cos(angle) * size) / 100;
  const sin = (Math.sin(angle) * size) / 100;
  const path = OUTLINES.cookie9.replace(/([\d.]+) ([\d.]+)/g, (_, left, top) => {
    const [x, y] = [left - 50, top - 50];
    const placed = [origin.x + x * cos - y * sin, origin.y + x * sin + y * cos];
    return placed.map((value) => value.toFixed(1)).join(' ');
  });
  return `path('${path}')`;
};

/** Clips a page to the shape as it grows from a link, for a page scrolled this far. */
const clipsAt = (scroll: number) => {
  const { x, y } = followed ?? { x: innerWidth / 2, y: innerHeight / 2 };
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  return Array.from({ length: STEPS + 1 }, (_, i) =>
    outlineAt({ x, y: y + scroll }, (reach / NOTCH) * (i / STEPS), TURN * (1 - i / STEPS))
  );
};

const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const grow = ({ new: page }: ViewTransitionInstance, types: string[]) => {
  if (types.includes('back') || prefersReducedMotion()) return;
  const animation = page.animate({ clipPath: clipsAt(scrollY) }, { ...TIMING, fill: 'both' });
  // The clip moves with the page, so scrolling has to shift it back into place.
  const followScroll = () =>
    (animation.effect as KeyframeEffect).setKeyframes({ clipPath: clipsAt(scrollY) });
  addEventListener('scroll', followScroll, { passive: true });
  return () => {
    removeEventListener('scroll', followScroll);
    animation.cancel();
  };
};

const shrink = ({ old: page }: ViewTransitionInstance, types: string[]) => {
  if (!types.includes('back') || prefersReducedMotion()) return;
  const clipPath = clipsAt(leftAt).reverse();
  const animation = page.animate({ clipPath }, { ...TIMING, fill: 'both' });
  return () => animation.cancel();
};

/** Reveals a page through a shape that grows from the link that led to it, and shrinks when going back. */
export const PageReveal = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  useLayoutEffect(() => enterPage(router, followed), [router]);

  return (
    <ViewTransition
      enter={{ back: 'page-uncovered', default: 'page' }}
      exit={{ back: 'page-closing', default: 'page' }}
      default="none"
      onEnter={grow}
      onExit={shrink}
    >
      {children}
    </ViewTransition>
  );
};
