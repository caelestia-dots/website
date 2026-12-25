import type { Metadata } from 'next';
import { GROUPS } from '@/lib/docs/groups';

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
  const { default: Content, metadata } = await load(props);

  return (
    <article>
      <h1>{metadata.title}</h1>
      <Content />
    </article>
  );
}
