import type { ReactNode } from 'react';
import styles from './layout.module.scss';
import { DocsFrame } from '@/components/docs/frame';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.layout}>
      <Header borderless />
      <DocsFrame>{children}</DocsFrame>
      <Footer flush />
    </div>
  );
}
