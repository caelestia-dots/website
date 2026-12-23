import styles from './hero.module.scss';
import { getTranslations } from 'next-intl/server';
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
    >
      <div className={styles.window}>
        <Artwork className={styles.artwork} />
        <div className={styles.content}>
          <h1 className={styles.title}>Caelestia</h1>
          <p className={styles.tagline}>{t('tagline')}</p>
          <div className={styles.actions}>
            <a
              href={LINKS.install}
              className={`${styles.button} ${styles.primary}`}
            >
              {t('getStarted')}
              <MaskIcon
                src="/icons/arrow_forward-fill.svg"
                className={styles.arrow}
              />
              <Ripple />
            </a>
            <a
              href={LINKS.docs}
              className={`${styles.button} ${styles.secondary}`}
            >
              <MaskIcon
                src="/icons/article.svg"
                className={styles.article}
              />
              {t('documentation')}
              <Ripple />
            </a>
          </div>
        </div>
      </div>
      <div className={styles.prompt}>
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
