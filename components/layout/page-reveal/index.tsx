'use client';

import { ViewTransition, type ReactNode, type ViewTransitionInstance } from 'react';
import { OUTLINES } from '@/components/home/hero/outlines';

const TIMING = { duration: 600, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };
const TURN = -Math.PI / 4;
/** Enough for the turn to look round between straight steps. */
const STEPS = 16;
/** From the centre of the outline to its notches, as a part of its size. */
const NOTCH = 0.43;

interface Point {
  x: number;
  y: number;
}

/** The centre of the last link followed. Unset if that was before the page had loaded. */
let followed: Point | undefined;

const trackLink = ({ target }: MouseEvent) => {
  const link = (target as Element).closest('a');
  if (!link) return;
  const { x, y, width, height } = link.getBoundingClientRect();
  followed = { x: x + width / 2, y: y + height / 2 };
};

// Outside the component, to catch links followed while the first page is still hydrating.
if (typeof window !== 'undefined') addEventListener('click', trackLink, { capture: true });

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

const reveal = ({ new: page }: ViewTransitionInstance) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const origin = followed ?? { x: innerWidth / 2, y: innerHeight / 2 };
  const reach = Math.hypot(
    Math.max(origin.x, innerWidth - origin.x),
    Math.max(origin.y, innerHeight - origin.y)
  );
  // The clip moves with the page, so scrolling has to shift it back into place.
  const clipInView = () => ({
    clipPath: Array.from({ length: STEPS + 1 }, (_, i) =>
      outlineAt(
        { x: origin.x, y: origin.y + scrollY },
        (reach / NOTCH) * (i / STEPS),
        TURN * (1 - i / STEPS)
      )
    ),
  });
  const animation = page.animate(clipInView(), { ...TIMING, fill: 'both' });
  const followScroll = () => (animation.effect as KeyframeEffect).setKeyframes(clipInView());
  addEventListener('scroll', followScroll, { passive: true });
  return () => {
    removeEventListener('scroll', followScroll);
    animation.cancel();
  };
};

/** Reveals a page through a shape that grows from the link that led to it. */
export const PageReveal = ({ children }: { children: ReactNode }) => (
  <ViewTransition
    enter="page"
    exit="page"
    default="none"
    onEnter={reveal}
  >
    {children}
  </ViewTransition>
);
