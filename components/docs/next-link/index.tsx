import Link from 'next/link';
import styles from './next-link.module.scss';
import { getTranslations } from 'next-intl/server';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import type { DocsPage } from '@/lib/docs/pages';

export const NextLink = async ({ page }: { page: DocsPage }) => {
  const t = await getTranslations('Docs');

  return (
    <Link
      href={page.href}
      className={styles.link}
    >
      <span>
        <span className={styles.label}>{t('next')}</span>{' '}
        <span className={styles.title}>{page.title}</span>
      </span>
      <span
        className={styles.arrow}
        data-testid="next-shape"
      >
        <MaskIcon src="/icons/arrow_forward-fill.svg" />
      </span>
      <Ripple />
    </Link>
  );
};
