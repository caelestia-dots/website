'use client';

import { useSyncExternalStore } from 'react';
import styles from './toc.module.scss';
import { glideScroll, stopGlide } from '@/lib/docs/glide';
import type { Heading } from '@/lib/docs/headings';

const READING_LINE = 150;

const subscribe = (onChange: () => void) => {
  addEventListener('scroll', onChange, { passive: true });
  addEventListener('resize', onChange);
  return () => {
    removeEventListener('scroll', onChange);
    removeEventListener('resize', onChange);
  };
};

const currentHeading = (headings: Heading[]) => {
  const { scrollHeight, clientHeight } = document.documentElement;
  if (scrollY > 0 && scrollY + clientHeight >= scrollHeight - 1) return headings.at(-1)?.id;
  // Client navigation renders this list before the article is in the document.
  const top = (id: string) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
  const passed = headings.filter(({ id }) => top(id) <= READING_LINE);
  return (passed.at(-1) ?? headings[0])?.id;
};

/** Lets the link jump as usual, then eases there from the old position. */
const glideAfterJump = () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const from = scrollY;
  stopGlide();
  requestAnimationFrame(() => glideScroll(from));
};

export const Toc = ({ headings }: { headings: Heading[] }) => {
  const current = useSyncExternalStore(
    subscribe,
    () => currentHeading(headings),
    () => headings[0]?.id
  );

  return (
    <ul className={styles.toc}>
      {headings.map(({ id, text }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            className={styles.link}
            onClick={glideAfterJump}
            aria-current={id === current ? 'location' : undefined}
          >
            {text}
          </a>
        </li>
      ))}
    </ul>
  );
};
