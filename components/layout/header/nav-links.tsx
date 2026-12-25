'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './header.module.scss';
import { useTranslations } from 'next-intl';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';

interface NavLinksProps {
  install: string;
  docs: string;
}

const BUTTONS = [
  { id: 'install', icon: 'download_2' },
  { id: 'docs', icon: 'description' },
] as const;

export const NavLinks = (hrefs: NavLinksProps) => {
  const t = useTranslations('Nav');
  const path = usePathname();
  const inDocs = path.startsWith(hrefs.docs) && path !== hrefs.install;
  const primary = inDocs ? 'docs' : 'install';

  return (
    <div className={styles.buttons}>
      {BUTTONS.map(({ id, icon }) => (
        <Link
          key={id}
          href={hrefs[id]}
          className={`${styles.button} ${id === primary ? styles.primary : styles.tonal}`}
          aria-label={t(id)}
          aria-current={path === hrefs[id] ? 'page' : undefined}
        >
          <MaskIcon
            src={`/icons/${icon}${id === primary ? '-fill' : ''}.svg`}
            className={styles.icon}
          />
          <span className={styles.label}>{t(id)}</span>
          <Ripple />
        </Link>
      ))}
    </div>
  );
};
