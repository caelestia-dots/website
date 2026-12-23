'use client';

import { useEffect, useRef } from 'react';
import styles from './ripple.module.scss';

const PRESSED_OPACITY = 0.1;
const END_RADIUS_SCALE = 1.3;
const GROW = { duration: 600, easing: 'cubic-bezier(0.2, 0, 0, 1)' };
const FADE = { duration: 300, easing: 'cubic-bezier(0.34, 0.88, 0.34, 1)' };
// When GROW's curve reaches 99% of the end radius, the earliest a ripple may fade.
const GROWN_AT = 501;

const start = (ripple: HTMLElement, host: Element, { clientX, clientY }: PointerEvent) => {
  const { left, top, width, height } = host.getBoundingClientRect();
  const x = clientX - left;
  const y = clientY - top;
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

export const Ripple = () => {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const ripple = ref.current!;
    const host = ripple.parentElement!;
    let release: (() => void) | null = null;

    const onPointerDown = (event: Event) => {
      if ((event as PointerEvent).button !== 0) return;
      release = start(ripple, host, event as PointerEvent);
    };
    const onPointerEnd = () => {
      release?.();
      release = null;
    };

    host.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerEnd);
    window.addEventListener('pointercancel', onPointerEnd);
    return () => {
      host.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerEnd);
      window.removeEventListener('pointercancel', onPointerEnd);
    };
  }, []);

  return (
    <span
      ref={ref}
      aria-hidden
      data-ripple
      className={styles.ripple}
    />
  );
};
