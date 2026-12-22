import styles from './modules.module.scss';
import { getTranslations } from 'next-intl/server';
import { AllModulesTile } from './all-modules-tile';
import { ModuleCard } from './module-card';

const ROWS = [
  [
    { id: 'nexus', shape: 'cookie-9', icon: 'nexus', radius: 32, anchor: 'left' },
    { id: 'launcher', shape: 'cookie-12', icon: 'launcher', radius: 24, maxWidth: 600 },
    { id: 'utilities', shape: 'cookie-12', icon: 'tune', radius: 24, maxWidth: 500 },
  ],
  [
    { id: 'dashboard', shape: 'cookie-6', icon: 'dashboard', radius: 40 },
    { id: 'lock', shape: 'lobed-5', icon: 'lock', radius: 32, maxWidth: 783 },
  ],
  [
    { id: 'screenshot', shape: 'cookie-12', icon: 'screenshot_region', radius: 36 },
    {
      id: 'session',
      shape: 'cookie-12',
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
      <div className={styles.text}>
        <h2 className={styles.title}>{t('title')}</h2>
        <p className={styles.subtitle}>{t('subtitle')}</p>
      </div>
      <div className={styles.grid}>
        {ROWS.map((row, i) => (
          <div
            key={row[0].id}
            className={styles.row}
          >
            {row.map((module) => (
              <ModuleCard
                key={module.id}
                {...module}
                title={t(`${module.id}.title`)}
                description={t(`${module.id}.description`)}
              />
            ))}
            {i === ROWS.length - 1 && (
              <AllModulesTile
                title={t('all.title')}
                description={t('all.description')}
              />
            )}
          </div>
        ))}
      </div>
    </section>
  );
};
