import type { ReactNode } from 'react';
import styles from './layout.module.scss';
import { DocsBar } from '@/components/docs/bar';
import { DocsFrame } from '@/components/docs/frame';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { PageReveal } from '@/components/layout/page-reveal';
import { loadSections } from '@/lib/docs/pages';

export default async function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <PageReveal>
      <div className={styles.layout}>
        <Header borderless />
        <DocsBar sections={await loadSections()} />
        <DocsFrame>{children}</DocsFrame>
        <Footer flush />
      </div>
    </PageReveal>
  );
}
