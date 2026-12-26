'use client';

import { useLayoutEffect, useRef } from 'react';
import styles from './blob.module.scss';
import { mountSurface } from './surface';

interface BlobCanvasProps {
  drawFrame?: boolean;
  className?: string;
}

export const BlobCanvas = ({ drawFrame = false, className = '' }: BlobCanvasProps) => {
  const canvas = useRef<HTMLCanvasElement>(null);

  // Draws before a page transition shows the page.
  useLayoutEffect(() => mountSurface(canvas.current!, drawFrame), [drawFrame]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={`${styles.canvas} ${className}`}
    />
  );
};
