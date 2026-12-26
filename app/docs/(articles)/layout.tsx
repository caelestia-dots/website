import type { ReactNode } from 'react';
import styles from './layout.module.scss';
import { getTranslations } from 'next-intl/server';
import { DocsNav } from '@/components/docs/nav';
import { loadSections } from '@/lib/docs/pages';

export default async function ArticlesLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('Docs');

  return (
    <div className={styles.columns}>
      <nav
        className={styles.sidebar}
        data-swap
        aria-label={t('pages')}
      >
        <DocsNav sections={await loadSections()} />
      </nav>
      {children}
    </div>
  );
}
