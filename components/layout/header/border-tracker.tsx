'use client';

import { useEffect, useRef } from 'react';

const BORDER = 8;

/** Tells the header how much of the top border is still on screen. */
export const BorderTracker = () => {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const { style } = marker.current!.closest('header')!;
    const track = () =>
      style.setProperty('--border-top', `${Math.min(Math.max(BORDER - scrollY, 0), BORDER)}px`);
    track();
    addEventListener('scroll', track, { passive: true });
    return () => removeEventListener('scroll', track);
  }, []);

  return (
    <span
      ref={marker}
      hidden
    />
  );
};
