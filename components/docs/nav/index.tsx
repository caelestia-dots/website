'use client';

import { useId } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './nav.module.scss';
import { Toc } from '@/components/docs/toc';
import type { DocsSection } from '@/lib/docs/pages';

interface DocsNavProps {
  sections: DocsSection[];
  /** Lists the headings of the current page under its link. */
  showHeadings?: boolean;
}

export const DocsNav = ({ sections, showHeadings = false }: DocsNavProps) => {
  const path = usePathname();
  const prefix = useId();

  return (
    <ul className={styles.sections}>
      {sections.map(({ id, title, pages }) => (
        <li key={id}>
          <span
            className={styles.title}
            id={`${prefix}-${id}`}
          >
            {title}
          </span>
          <ul
            className={styles.pages}
            aria-labelledby={`${prefix}-${id}`}
          >
            {pages.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  className={styles.page}
                  aria-current={page.href === path ? 'page' : undefined}
                >
                  {page.title}
                </Link>
                {showHeadings && page.href === path && page.headings.length > 0 && (
                  <div className={styles.headings}>
                    <Toc headings={page.headings} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
};
