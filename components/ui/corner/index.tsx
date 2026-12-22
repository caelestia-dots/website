import styles from './corner.module.scss';

interface CornerProps {
  fill: 'tl' | 'tr' | 'bl' | 'br';
  className?: string;
}

export const Corner = ({ fill, className = '' }: CornerProps) => (
  <span
    aria-hidden
    data-corner
    className={`${styles.corner} ${styles[fill]} ${className}`}
  />
);
