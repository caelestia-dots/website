import Image from 'next/image';
import styles from './modules.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';

export interface Module {
  id: string;
  shape: string;
  icon: string;
  radius: number;
  maxWidth?: number;
  anchor?: 'left' | 'right';
}

interface ModuleCardProps extends Module {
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
  title,
  description,
}: ModuleCardProps) => (
  <article
    className={styles.card}
    style={{ borderRadius: radius, maxWidth }}
    data-testid="module-card"
    data-fade="content"
  >
    <div className={styles.preview}>
      <Image
        src={`/images/modules/${id}.webp`}
        alt=""
        fill
        sizes={`(width < 800px) 100vw, ${maxWidth ?? 1050}px`}
        className={styles.image}
        style={{ objectPosition: anchor }}
      />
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
  </article>
);
