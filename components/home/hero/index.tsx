import Link from 'next/link';
import styles from './hero.module.scss';
import { getTranslations } from 'next-intl/server';
import { BlobCanvas } from '@/components/ui/blob';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { LINKS } from '@/lib/links';
import { Artwork } from './artwork';

export const Hero = async () => {
  const t = await getTranslations('Hero');

  return (
    <section
      id="hero"
      className={styles.hero}
      data-blob-root
    >
      <div
        className={styles.window}
        data-blob-frame
      >
        <Artwork className={styles.artwork} />
        <div className={styles.content}>
          <h1 className={styles.title}>Caelestia</h1>
          <p className={styles.tagline}>{t('tagline')}</p>
          <div className={styles.actions}>
            <Link
              href={LINKS.install}
              className={`${styles.button} ${styles.primary}`}
            >
              {t('getStarted')}
              <MaskIcon
                src="/icons/arrow_forward-fill.svg"
                className={styles.arrow}
              />
              <Ripple />
            </Link>
            <Link
              href={LINKS.docs}
              className={`${styles.button} ${styles.secondary}`}
            >
              <MaskIcon
                src="/icons/article.svg"
                className={styles.article}
              />
              {t('documentation')}
              <Ripple />
            </Link>
          </div>
        </div>
      </div>
      <div className={styles.surface}>
        <BlobCanvas
          drawFrame
          className={styles.canvas}
        />
      </div>
      <div
        className={styles.prompt}
        data-blob-shape="prompt"
      >
        <Corner
          fill="br"
          className={styles.promptLeft}
        />
        {t('scroll')}
        <Corner
          fill="bl"
          className={styles.promptRight}
        />
      </div>
    </section>
  );
};
