import type { CSSProperties } from 'react';
import styles from './mask-icon.module.scss';

interface MaskIconProps {
  src: string;
  className?: string;
}

export const MaskIcon = ({ src, className = '' }: MaskIconProps) => (
  <span
    aria-hidden
    className={`${styles.icon} ${className}`}
    style={{ '--src': `url('${src}')` } as CSSProperties}
  />
);
