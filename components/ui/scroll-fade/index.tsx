'use client';

import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import styles from './scroll-fade.module.scss';

const THRESHOLDS = { top: '20%', bottom: '20%' };

interface ScrollFadeProps {
  className: string;
  children: ReactNode;
}

export const ScrollFade = ({ className, children }: ScrollFadeProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const group = ref.current!;
    group
      .querySelectorAll<HTMLElement>('[data-fade="content"]')
      .forEach((item, i) => item.style.setProperty('--order', `${i}`));

    const observer = new IntersectionObserver(
      ([entry]) => group.toggleAttribute('data-faded', !entry.isIntersecting),
      { rootMargin: `-${THRESHOLDS.top} 0px -${THRESHOLDS.bottom}` }
    );
    observer.observe(group);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`${styles.group} ${className}`}
    >
      {children}
    </div>
  );
};
