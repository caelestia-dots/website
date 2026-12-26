'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './page-list.module.scss';
import { Toc } from '@/components/docs/toc';
import { Ripple } from '@/components/ui/ripple';
import type { DocsPage } from '@/lib/docs/pages';

interface PageListProps {
  pages: DocsPage[];
  /** The id of the element that names the list. */
  labelledBy: string;
  /** Lists the headings of the current page under its link. */
  showHeadings?: boolean;
}

export const PageList = ({ pages, labelledBy, showHeadings = false }: PageListProps) => {
  const path = usePathname();

  return (
    <ul
      className={styles.pages}
      aria-labelledby={labelledBy}
    >
      {pages.map(({ href, title, headings }) => (
        <li key={href}>
          <Link
            href={href}
            className={styles.page}
            aria-current={href === path ? 'page' : undefined}
          >
            {title}
            <Ripple />
          </Link>
          {showHeadings && href === path && headings.length > 0 && (
            <div className={styles.headings}>
              <Toc headings={headings} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
};
