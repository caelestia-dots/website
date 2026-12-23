import styles from './carousel.module.scss';
import { getTranslations } from 'next-intl/server';
import { ScrollFade } from '@/components/ui/scroll-fade';
import { Carousel } from './carousel';

const CLIPS = ['dashboard', 'wallpaper', 'nexus', 'media', 'schemes', 'notifications'] as const;

export const Showcase = async () => {
  const t = await getTranslations('Showcase');

  return (
    <section
      className={styles.panel}
      data-testid="showcase"
    >
      <ScrollFade className={styles.content}>
        <div
          className={styles.text}
          data-fade="heading"
        >
          <h2 className={styles.title}>{t('title')}</h2>
          <p className={styles.subtitle}>{t('subtitle')}</p>
        </div>
        <Carousel
          clips={CLIPS.map((id) => ({ id, label: t(`clips.${id}`) }))}
          label={t('label')}
          playLabel={t('play')}
          pauseLabel={t('pause')}
        />
      </ScrollFade>
    </section>
  );
};
