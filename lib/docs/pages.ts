import { GROUPS, type DocsGroup } from './groups';

export interface DocsPage {
    href: string;
    title: string;
    description: string;
}

export interface DocsSection extends Omit<DocsGroup, 'pages'> {
    pages: DocsPage[];
}

const loadPage = async (group: string, page: string): Promise<DocsPage> => {
    const { metadata } = await import(`@/content/docs/${group}/${page}.mdx`);
    return { href: `/docs/${group}/${page}`, ...metadata };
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
