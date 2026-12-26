import type { Metadata } from 'next';
import styles from './page.module.scss';
import { getTranslations } from 'next-intl/server';
import prose from '@/components/docs/mdx/prose.module.scss';
import { NextLink } from '@/components/docs/next-link';
import { Toc } from '@/components/docs/toc';
import { GROUPS } from '@/lib/docs/groups';
import { nextPage } from '@/lib/docs/next-page';
import { loadSections } from '@/lib/docs/pages';

interface ArticleProps {
  params: Promise<{ group: string; page: string }>;
}

const load = async ({ params }: ArticleProps) => {
  const { group, page } = await params;
  return import(`@/content/docs/${group}/${page}.mdx`);
};

export const dynamicParams = false;

export const generateStaticParams = () =>
  GROUPS.flatMap(({ id, pages }) => pages.map((page) => ({ group: id, page })));

export const generateMetadata = async (props: ArticleProps): Promise<Metadata> =>
  (await load(props)).metadata;

export default async function Article(props: ArticleProps) {
  const { group, page } = await props.params;
  const { default: Content, metadata } = await load(props);
  const t = await getTranslations('Docs');
  const sections = await loadSections();
  const section = sections.find(({ id }) => id === group)!;
  const href = `/docs/${group}/${page}`;
  const { headings } = section.pages.find((entry) => entry.href === href)!;
  const next = nextPage(sections, href);

  return (
    <>
      <span
        aria-hidden
        className={styles.top}
      />
      <article data-swap>
        <p className={styles.group}>{section.title}</p>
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
          data-swap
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
