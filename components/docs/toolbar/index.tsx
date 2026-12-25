import styles from './toolbar.module.scss';
import type { Heading } from '@/lib/docs/headings';
import type { DocsSection } from '@/lib/docs/pages';
import { Contents } from './contents';
import { Menu } from './menu';

interface DocsToolbarProps {
  sections: DocsSection[];
  headings: Heading[];
}

export const DocsToolbar = ({ sections, headings }: DocsToolbarProps) => (
  <div className={styles.toolbar}>
    <Menu sections={sections} />
    {headings.length > 0 && <Contents headings={headings} />}
  </div>
);
