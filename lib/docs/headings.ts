export interface Heading {
    id: string;
    text: string;
}

export const slugify = (text: string) =>
    text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, '-')
        .replace(/^-|-$/g, '');

/** Lists the second-level headings of an MDX source. */
export const parseHeadings = (source: string): Heading[] => {
    const prose = source.replace(/^\s*```[\s\S]*?^\s*```/gm, '');
    const headings = [...prose.matchAll(/^## (.+)$/gm)].map(([, raw]) => {
        const text = raw
            .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
            .replace(/[`*]/g, '')
            .trim();
        return { id: slugify(text), text };
    });
    const repeated = headings.find(({ id }, i) => headings.findIndex((h) => h.id === id) !== i);
    if (repeated) throw new Error(`Repeated docs heading: ${repeated.text}`);
    return headings;
};
