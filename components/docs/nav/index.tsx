'use client';

import { useId, useState, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import styles from './nav.module.scss';
import { PageList } from '@/components/docs/page-list';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import type { DocsSection } from '@/lib/docs/pages';

export const DocsNav = ({ sections }: { sections: DocsSection[] }) => {
  const path = usePathname();
  const prefix = useId();
  const current = sections.find(({ pages }) => pages.some(({ href }) => href === path))?.id;
  const [open, setOpen] = useState([current]);
  const [lastCurrent, setLastCurrent] = useState(current);

  if (current !== lastCurrent) {
    setLastCurrent(current);
    if (!open.includes(current)) setOpen([...open, current]);
  }

  const toggle = (id: string) =>
    setOpen(open.includes(id) ? open.filter((other) => other !== id) : [...open, id]);

  return (
    <ul className={styles.sections}>
      {sections.map(({ id, title, pages }) => (
        <li
          key={id}
          className={styles.section}
        >
          <button
            type="button"
            id={`${prefix}-${id}`}
            className={styles.title}
            aria-expanded={open.includes(id)}
            aria-controls={`${prefix}-${id}-pages`}
            data-current={id === current}
            onClick={() => toggle(id)}
          >
            {title}
            <MaskIcon
              src="/icons/keyboard_arrow_down.svg"
              className={styles.arrow}
            />
            <Ripple />
          </button>
          <div
            id={`${prefix}-${id}-pages`}
            className={styles.fold}
            style={{ '--count': pages.length } as CSSProperties}
          >
            <div className={styles.pages}>
              <PageList
                pages={pages}
                labelledBy={`${prefix}-${id}`}
              />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
};
