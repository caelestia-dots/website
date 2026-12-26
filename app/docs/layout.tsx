import type { ReactNode } from 'react';
import styles from './layout.module.scss';
import { DocsBar } from '@/components/docs/bar';
import { DocsFrame } from '@/components/docs/frame';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { loadSections } from '@/lib/docs/pages';

export default async function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className={styles.layout}>
      <Header borderless />
      <DocsBar sections={await loadSections()} />
      <DocsFrame>{children}</DocsFrame>
      <Footer flush />
    </div>
  );
}
