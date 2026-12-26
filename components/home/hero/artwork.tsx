'use client';

import { useLayoutEffect, useRef } from 'react';
import { startScene } from './scene';

export const Artwork = ({ className }: { className?: string }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  // Draws before a page transition shows the page.
  useLayoutEffect(() => startScene(ref.current!), []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      data-testid="hero-artwork"
      className={className}
    />
  );
};
