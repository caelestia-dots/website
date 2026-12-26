import type { CSSProperties } from 'react';
import Link from 'next/link';
import styles from './group-card.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import type { DocsSection } from '@/lib/docs/pages';

interface GroupCardProps {
  section: DocsSection;
  featured: boolean;
}

export const GroupCard = ({ section, featured }: GroupCardProps) => (
  <li
    className={styles.card}
    data-featured={featured}
    style={
      {
        '--width': `${section.width}px`,
        '--shape': `url('/shapes/${section.shape}.svg')`,
      } as CSSProperties
    }
  >
    <div className={styles.about}>
      <span
        className={styles.shape}
        data-testid="card-shape"
      >
        <MaskIcon
          src={`/icons/${section.icon}-fill.svg`}
          className={styles.icon}
        />
      </span>
      <div>
        <h2 className={styles.title}>{section.title}</h2>
        <p className={styles.description}>{section.description}</p>
      </div>
    </div>
    {/* Repeats the first page link, so it is hidden from keyboards and screen readers. */}
    <Link
      href={section.pages[0].href}
      className={styles.cover}
      tabIndex={-1}
      aria-hidden
    >
      <Ripple />
    </Link>
    <div className={styles.pages}>
      {section.pages.map(({ href, title }) => (
        <Link
          key={href}
          href={href}
          className={styles.page}
        >
          {title}
          <Ripple />
        </Link>
      ))}
    </div>
  </li>
);
