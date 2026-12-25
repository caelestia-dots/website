import Link from 'next/link';
import styles from './brand.module.scss';
import SVG from 'react-inlinesvg';

export const Brand = () => (
  <Link
    href="/"
    className={styles.brand}
    aria-label="Caelestia"
  >
    <span className={styles.logo}>
      <SVG src="/logo.svg" />
    </span>
    <span
      className={styles.wordmark}
      data-wordmark
    >
      Caelestia
    </span>
  </Link>
);
