import type { CSSProperties } from 'react';
import styles from './planet.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { setScheme } from '@/components/ui/scheme/use-scheme';
import type { Scheme } from '@/lib/schemes';
import { ORBITS } from './orbits';

interface PlanetProps {
  scheme: Scheme;
  label: string;
  picked: boolean;
}

export const Planet = ({ scheme, label, picked }: PlanetProps) => {
  const { orbit, angle } = ORBITS[scheme];

  return (
    <button
      type="button"
      className={styles.planet}
      style={{ '--orbit': orbit, '--angle': `${angle}deg` } as CSSProperties}
      aria-pressed={picked}
      onClick={() => setScheme(scheme)}
    >
      <span
        aria-hidden
        className={styles.body}
        data-scheme={scheme}
      >
        <span className={styles.globe}>
          <MaskIcon
            src="/icons/check.svg"
            className={styles.check}
          />
        </span>
        <span className={styles.moon} />
      </span>
      <span className={styles.label}>{label}</span>
    </button>
  );
};
