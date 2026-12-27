import { useId, type ReactNode } from 'react';
import styles from './setting.module.scss';
import { useTranslations } from 'next-intl';
import { slugify } from '@/lib/docs/headings';

interface SettingProps {
  /** Full path. Fields of list items use `launcher.actions[].name`. */
  name: string;
  type: string;
  /** JSON source, such as `""` or `true`. Omit if shown in the text. */
  default?: string;
  /** Every allowed value, when the set is fixed. */
  values?: readonly (string | number)[];
  /** A real limit on a number, such as `0 to 1`. */
  range?: string;
  globalOnly?: boolean;
  children: ReactNode;
}

export const Setting = ({
  name,
  type,
  default: initial,
  values,
  range,
  globalOnly = false,
  children,
}: SettingProps) => {
  const t = useTranslations('Docs.setting');
  const label = useId();
  const id = slugify(name);

  return (
    <section
      className={styles.setting}
      aria-labelledby={label}
    >
      <div className={styles.header}>
        <h3
          id={id}
          className={styles.title}
        >
          <a
            id={label}
            href={`#${id}`}
            className={styles.link}
          >
            {name}
          </a>
        </h3>
        {globalOnly && (
          <p
            className={styles.global}
            title={t('globalOnlyHint')}
          >
            {t('globalOnly')}
          </p>
        )}
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>{t('type')}</dt>
          <dd>{type}</dd>
        </div>
        {initial !== undefined && (
          <div>
            <dt>{t('default')}</dt>
            <dd>
              <code>{initial}</code>
            </dd>
          </div>
        )}
        {values && (
          <div>
            <dt>{t('values')}</dt>
            <dd className={styles.values}>
              {values.map((value) => (
                <code key={value}>{JSON.stringify(value)}</code>
              ))}
            </dd>
          </div>
        )}
        {range && (
          <div>
            <dt>{t('range')}</dt>
            <dd>{range}</dd>
          </div>
        )}
      </dl>
      {children}
    </section>
  );
};
