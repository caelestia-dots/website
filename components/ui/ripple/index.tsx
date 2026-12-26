'use client';

import { useEffect, useRef } from 'react';
import styles from './ripple.module.scss';

const PRESSED_OPACITY = 0.1;
const END_RADIUS_SCALE = 1.3;
const GROW = { duration: 600, easing: 'cubic-bezier(0.2, 0, 0, 1)' };
const FADE = { duration: 300, easing: 'cubic-bezier(0.34, 0.88, 0.34, 1)' };
// When GROW's curve reaches 99% of the end radius, the earliest a ripple may fade.
const GROWN_AT = 501;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** The point itself, or the closest one on the edge when it is outside the host. */
const pointWithin = (host: Element, { clientX, clientY }: PointerEvent) => {
  const { left, top, width, height } = host.getBoundingClientRect();
  const x = clientX - left;
  const y = clientY - top;
  const radius = Math.min(
    parseFloat(getComputedStyle(host).borderTopLeftRadius),
    width / 2,
    height / 2
  );
  const innerX = clamp(x, radius, width - radius);
  const innerY = clamp(y, radius, height - radius);
  const distance = Math.hypot(x - innerX, y - innerY);
  const scale = distance > radius ? radius / distance : 1;
  return { x: innerX + (x - innerX) * scale, y: innerY + (y - innerY) * scale };
};

const start = (ripple: HTMLElement, host: Element, event: PointerEvent) => {
  const { width, height } = host.getBoundingClientRect();
  const { x, y } = pointWithin(host, event);
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));

  ripple.getAnimations().forEach((animation) => animation.cancel());
  ripple.style.setProperty('--x', `${x}px`);
  ripple.style.setProperty('--y', `${y}px`);
  ripple.style.setProperty('--end-radius', `${reach * END_RADIUS_SCALE}px`);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const grow = ripple.animate(
    { '--grown': [0, 1], opacity: [PRESSED_OPACITY, PRESSED_OPACITY] },
    { ...GROW, duration: reducedMotion ? 0 : GROW.duration, fill: 'forwards' }
  );

  return () => {
    if (reducedMotion) {
      grow.cancel();
      return;
    }
    const fade = ripple.animate(
      { opacity: [PRESSED_OPACITY, 0] },
      { ...FADE, delay: Math.max(0, GROWN_AT - Number(grow.currentTime)), fill: 'both' }
    );
    fade.onfinish = () => {
      grow.cancel();
      fade.cancel();
    };
  };
};

interface RippleProps {
  /** Selector of an ancestor whose presses count, instead of only the parent's. */
  within?: string;
}

export const Ripple = ({ within }: RippleProps) => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ripple = ref.current!;
    const host = ripple.parentElement!;
    const target = within ? host.closest(within)! : host;
    let release: (() => void) | null = null;

    const onPointerDown = (event: Event) => {
      if ((event as PointerEvent).button !== 0) return;
      release = start(ripple, host, event as PointerEvent);
    };
    const onPointerEnd = () => {
      release?.();
      release = null;
    };

    target.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    return () => {
      target.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
    };
  }, [within]);

  return (
    <span
      ref={ref}
      aria-hidden
      data-ripple
      className={styles.ripple}
    />
  );
};
