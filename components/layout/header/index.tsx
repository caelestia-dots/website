import type { ReactNode } from 'react';
import styles from './header.module.scss';
import { getTranslations } from 'next-intl/server';
import { SchemePicker } from '@/components/layout/scheme-picker';
import { BlobCanvas } from '@/components/ui/blob';
import { Brand } from '@/components/ui/brand';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { LINKS } from '@/lib/links';
import { BorderTracker } from './border-tracker';
import { NavLinks } from './nav-links';

interface HeaderProps {
  /** Joins the window edges instead of a page border. */
  borderless?: boolean;
  /** A phone menu button, shown before the logo. */
  menu?: ReactNode;
}

export const Header = async ({ borderless = false, menu }: HeaderProps) => {
  const t = await getTranslations('Nav');

  return (
    <header
      className={styles.header}
      data-blob-root
      data-borderless={borderless}
      data-menu={!!menu}
    >
      {!borderless && <BorderTracker />}
      <BlobCanvas className={styles.canvas} />
      <span
        aria-hidden
        className={styles.frame}
        data-blob-frame
      />
      {menu}
      <nav
        className={styles.nav}
        aria-label={t('label')}
        data-blob-shape="nav"
        data-blob-exclude="tab"
      >
        <Corner
          fill="tr"
          className={styles.cornerLeft}
        />
        <Brand />
        <div className={styles.actions}>
          <NavLinks
            install={LINKS.install}
            docs={LINKS.docs}
          />
          <div className={styles.socials}>
            <a
              href={LINKS.github}
              className={`${styles.social} ${styles.github}`}
              aria-label={t('github')}
            >
              <MaskIcon
                src="/icons/github.svg"
                className={styles.icon}
              />
              <Ripple />
            </a>
            <a
              href={LINKS.discord}
              className={`${styles.social} ${styles.discord}`}
              aria-label={t('discord')}
            >
              <span
                className={styles.discordShape}
                data-testid="discord-shape"
              />
              <MaskIcon
                src="/icons/discord.svg"
                className={`${styles.icon} ${styles.discordIcon}`}
              />
            </a>
          </div>
        </div>
        <Corner
          fill="tl"
          className={styles.cornerRight}
        />
      </nav>
      <Corner
        fill="tl"
        className={styles.cornerBelow}
      />
      <SchemePicker />
    </header>
  );
};
