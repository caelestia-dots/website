import type { DocsPage, DocsSection } from './pages';

export const nextPage = (sections: DocsSection[], href: string): DocsPage | undefined => {
    const pages = sections.flatMap((section) => section.pages);
    return pages[pages.findIndex((page) => page.href === href) + 1];
};
