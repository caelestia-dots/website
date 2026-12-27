import Image from 'next/image';
import Link from 'next/link';
import styles from './modules.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { fadeOrder } from '@/components/ui/scroll-fade/order';

export interface Module {
  id: string;
  shape: string;
  icon: string;
  radius: number;
  maxWidth?: number;
  anchor?: 'left' | 'right';
}

const MODES = ['dark', 'light'] as const;

interface ModuleCardProps extends Module {
  href: string;
  order: number;
  title: string;
  description: string;
}

export const ModuleCard = ({
  id,
  shape,
  icon,
  radius,
  maxWidth,
  anchor,
  href,
  order,
  title,
  description,
}: ModuleCardProps) => (
  <Link
    href={href}
    className={styles.card}
    style={{ borderRadius: radius, maxWidth, ...fadeOrder(order) }}
    data-testid="module-card"
    data-fade="content"
  >
    <div className={styles.preview}>
      {MODES.map((mode) => (
        <Image
          key={mode}
          src={`/images/modules/${id}-${mode}.webp`}
          alt=""
          fill
          sizes={`(width < 800px) 100vw, ${maxWidth ?? 1050}px`}
          className={styles.image}
          style={{ objectPosition: anchor }}
          data-mode={mode}
        />
      ))}
    </div>
    <div className={styles.info}>
      <span className={styles.badge}>
        <MaskIcon
          src={`/shapes/${shape}.svg`}
          className={styles.badgeShape}
        />
        <MaskIcon
          src={`/icons/${icon}.svg`}
          className={styles.badgeIcon}
        />
      </span>
      <div>
        <h3 className={styles.cardTitle}>{title}</h3>
        <p className={styles.cardText}>{description}</p>
      </div>
    </div>
    <Ripple />
  </Link>
);
