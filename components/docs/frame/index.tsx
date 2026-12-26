import type { ReactNode } from 'react';
import styles from './frame.module.scss';
import { PageSwap } from '@/components/docs/page-swap';

export const DocsFrame = ({ children }: { children: ReactNode }) => (
  <main className={styles.frame}>
    <div
      aria-hidden
      className={styles.shapes}
    >
      <span />
      <span />
      <span />
    </div>
    <PageSwap>{children}</PageSwap>
  </main>
);
