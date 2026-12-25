import type { Metadata } from 'next';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import styles from './page.module.scss';
import { getTranslations } from 'next-intl/server';
import prose from '@/components/docs/mdx/prose.module.scss';
import { NextLink } from '@/components/docs/next-link';
import { Toc } from '@/components/docs/toc';
import { DocsToolbar } from '@/components/docs/toolbar';
import { GROUPS } from '@/lib/docs/groups';
import { parseHeadings } from '@/lib/docs/headings';
import { loadSections, nextPage } from '@/lib/docs/pages';

interface ArticleProps {
  params: Promise<{ group: string; page: string }>;
}

const load = async ({ params }: ArticleProps) => {
  const { group, page } = await params;
  return import(`@/content/docs/${group}/${page}.mdx`);
};

const loadHeadings = async (group: string, page: string) =>
  parseHeadings(
    await readFile(path.join(process.cwd(), 'content/docs', group, `${page}.mdx`), 'utf8')
  );

export const dynamicParams = false;

export const generateStaticParams = () =>
  GROUPS.flatMap(({ id, pages }) => pages.map((page) => ({ group: id, page })));

export const generateMetadata = async (props: ArticleProps): Promise<Metadata> =>
  (await load(props)).metadata;

export default async function Article(props: ArticleProps) {
  const { group, page } = await props.params;
  const { default: Content, metadata } = await load(props);
  const t = await getTranslations('Docs');
  const headings = await loadHeadings(group, page);
  const sections = await loadSections();
  const next = nextPage(sections, `/docs/${group}/${page}`);

  return (
    <>
      <span
        aria-hidden
        className={styles.top}
      />
      <DocsToolbar
        sections={sections}
        headings={headings}
      />
      <article>
        <p className={styles.group}>{GROUPS.find(({ id }) => id === group)!.title}</p>
        <h1 className={styles.title}>{metadata.title}</h1>
        <p className={styles.intro}>{metadata.description}</p>
        <div className={prose.prose}>
          <Content />
        </div>
        {next && <NextLink page={next} />}
      </article>
      {headings.length > 0 && (
        <nav
          className={styles.toc}
          aria-labelledby="on-this-page"
        >
          <p
            id="on-this-page"
            className={styles.tocTitle}
          >
            {t('onThisPage')}
          </p>
          <Toc headings={headings} />
        </nav>
      )}
    </>
  );
}
