import styles from './modules.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { LINKS } from '@/lib/links';

interface AllModulesTileProps {
  title: string;
  description: string;
}

export const AllModulesTile = ({ title, description }: AllModulesTileProps) => (
  <a
    href={LINKS.modules}
    className={styles.tile}
    data-fade="content"
  >
    <span className={styles.stage}>
      <span
        className={styles.tileShape}
        data-testid="tile-shape"
      />
      <MaskIcon
        src="/icons/arrow_forward.svg"
        className={styles.tileArrow}
      />
    </span>
    <span className={styles.cardTitle}>{title}</span>
    <span className={styles.cardText}>{description}</span>
    <Ripple />
  </a>
);
