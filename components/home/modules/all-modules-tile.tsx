import Link from 'next/link';
import styles from './modules.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { fadeOrder } from '@/components/ui/scroll-fade/order';
import { LINKS } from '@/lib/links';

interface AllModulesTileProps {
  order: number;
  title: string;
  description: string;
}

export const AllModulesTile = ({ order, title, description }: AllModulesTileProps) => (
  <Link
    href={LINKS.modules}
    className={styles.tile}
    data-fade="content"
    style={fadeOrder(order)}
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
  </Link>
);
