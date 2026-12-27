import styles from './modules.module.scss';
import { getTranslations } from 'next-intl/server';
import { ScrollFade } from '@/components/ui/scroll-fade';
import { AllModulesTile } from './all-modules-tile';
import { ModuleCard } from './module-card';

const ROWS = [
  [
    { id: 'nexus', docs: 'nexus', shape: 'sunny', icon: 'nexus', radius: 32, anchor: 'left' },
    {
      id: 'launcher',
      docs: 'launcher',
      shape: 'cookie-9',
      icon: 'launcher',
      radius: 24,
      maxWidth: 600,
    },
    {
      id: 'utilities',
      docs: 'utilities',
      shape: 'cookie-4',
      icon: 'build',
      radius: 24,
      maxWidth: 500,
    },
  ],
  [
    { id: 'dashboard', docs: 'dashboard', shape: 'cookie-6', icon: 'dashboard', radius: 40 },
    { id: 'lock', docs: 'lock-screen', shape: 'pentagon', icon: 'lock', radius: 32, maxWidth: 783 },
  ],
  [
    {
      id: 'screenshot',
      docs: 'screenshots',
      shape: 'clover-4',
      icon: 'screenshot_region',
      radius: 36,
    },
    {
      id: 'session',
      docs: 'osd-session',
      shape: 'cookie-9',
      icon: 'power_settings_new',
      radius: 24,
      maxWidth: 700,
      anchor: 'right',
    },
  ],
] as const;

export const Modules = async () => {
  const t = await getTranslations('Modules');

  return (
    <section className={styles.modules}>
      <ScrollFade className={styles.content}>
        <div
          className={styles.text}
          data-fade="heading"
        >
          <h2 className={styles.title}>{t('title')}</h2>
          <p className={styles.subtitle}>{t('subtitle')}</p>
        </div>
        <div className={styles.grid}>
          {ROWS.map((row, i) => (
            <div
              key={row[0].id}
              className={styles.row}
            >
              {row.map(({ docs, ...module }, column) => (
                <ModuleCard
                  key={module.id}
                  {...module}
                  href={`/docs/modules/${docs}`}
                  order={ROWS.slice(0, i).flat().length + column}
                  title={t(`${module.id}.title`)}
                  description={t(`${module.id}.description`)}
                />
              ))}
              {i === ROWS.length - 1 && (
                <AllModulesTile
                  order={ROWS.flat().length}
                  title={t('all.title')}
                  description={t('all.description')}
                />
              )}
            </div>
          ))}
        </div>
      </ScrollFade>
    </section>
  );
};
