import { useId, type ReactNode } from 'react';
import styles from './callout.module.scss';
import { useTranslations } from 'next-intl';
import { MaskIcon } from '@/components/ui/mask-icon';

interface CalloutProps {
  kind: 'note' | 'warning';
  children: ReactNode;
}

const ICONS = { note: 'info', warning: 'warning' };

export const Callout = ({ kind, children }: CalloutProps) => {
  const t = useTranslations('Docs');
  const title = useId();

  return (
    <div
      role="note"
      aria-labelledby={title}
      className={`${styles.callout} ${styles[kind]}`}
    >
      <span className={styles.icon}>
        <MaskIcon src={`/icons/${ICONS[kind]}-fill.svg`} />
      </span>
      <div className={styles.content}>
        <strong
          id={title}
          className={styles.title}
        >
          {t(kind)}
        </strong>
        {children}
      </div>
    </div>
  );
};
