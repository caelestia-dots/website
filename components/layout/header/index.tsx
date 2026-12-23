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

export const Header = async () => {
  const t = await getTranslations('Nav');

  return (
    <header
      className={styles.header}
      data-blob-root
    >
      <BorderTracker />
      <BlobCanvas className={styles.canvas} />
      <span
        aria-hidden
        className={styles.frame}
        data-blob-frame
      />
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
          <div className={styles.buttons}>
            <a
              href={LINKS.install}
              className={`${styles.button} ${styles.install}`}
              aria-label={t('install')}
            >
              <MaskIcon
                src="/icons/download_2-fill.svg"
                className={styles.icon}
              />
              <span className={styles.label}>{t('install')}</span>
              <Ripple />
            </a>
            <a
              href={LINKS.docs}
              className={`${styles.button} ${styles.docs}`}
              aria-label={t('docs')}
            >
              <MaskIcon
                src="/icons/description.svg"
                className={styles.icon}
              />
              <span className={styles.label}>{t('docs')}</span>
              <Ripple />
            </a>
          </div>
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
