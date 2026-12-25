import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { GROUPS, type DocsGroup } from './groups';
import { parseHeadings, type Heading } from './headings';

export interface DocsPage {
    href: string;
    title: string;
    description: string;
    headings: Heading[];
}

export interface DocsSection extends Omit<DocsGroup, 'pages'> {
    pages: DocsPage[];
}

const loadPage = async (group: string, page: string): Promise<DocsPage> => {
    const { metadata } = await import(`@/content/docs/${group}/${page}.mdx`);
    const source = await readFile(
        path.join(process.cwd(), 'content/docs', group, `${page}.mdx`),
        'utf8'
    );
    return { href: `/docs/${group}/${page}`, ...metadata, headings: parseHeadings(source) };
};

export const loadSections = (): Promise<DocsSection[]> =>
    Promise.all(
        GROUPS.map(async ({ pages, ...group }) => ({
            ...group,
            pages: await Promise.all(pages.map((page) => loadPage(group.id, page))),
        }))
    );

export const nextPage = (sections: DocsSection[], href: string): DocsPage | undefined => {
    const pages = sections.flatMap((section) => section.pages);
    return pages[pages.findIndex((page) => page.href === href) + 1];
};
