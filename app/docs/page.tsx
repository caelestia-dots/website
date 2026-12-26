import type { Metadata } from 'next';
import styles from './page.module.scss';
import { getTranslations } from 'next-intl/server';
import { GroupCard } from '@/components/docs/group-card';
import { loadSections } from '@/lib/docs/pages';

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations('Docs');
  return { title: t('title'), description: t('intro') };
};

export default async function DocsLanding() {
  const t = await getTranslations('Docs');
  const sections = await loadSections();

  return (
    <div
      className={styles.landing}
      data-swap
    >
      <h1 className={styles.title}>{t('title')}</h1>
      <p className={styles.intro}>{t('intro')}</p>
      <ul className={styles.cards}>
        {sections.map((section, i) => (
          <GroupCard
            key={section.id}
            section={section}
            featured={i === 0}
          />
        ))}
      </ul>
    </div>
  );
}
