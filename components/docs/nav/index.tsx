'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './nav.module.scss';
import type { DocsSection } from '@/lib/docs/pages';

export const DocsNav = ({ sections }: { sections: DocsSection[] }) => {
  const path = usePathname();

  return (
    <ul className={styles.sections}>
      {sections.map(({ id, title, pages }) => (
        <li key={id}>
          <span
            className={styles.title}
            id={`docs-${id}`}
          >
            {title}
          </span>
          <ul
            className={styles.pages}
            aria-labelledby={`docs-${id}`}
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
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
};
