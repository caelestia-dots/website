import { expect, test } from '@playwright/test';
import { GROUPS } from '../lib/docs/groups';
import { parseHeadings } from '../lib/docs/headings';

test('headings skip code and drop formatting', () => {
    const source = '## Full desktop\n```sh\n## no\n```\n### Deep\n## Use `qs`';
    expect(parseHeadings(source)).toEqual([
        { id: 'full-desktop', text: 'Full desktop' },
        { id: 'use-qs', text: 'Use qs' },
    ]);
});

test('repeated headings are rejected', () => {
    expect(() => parseHeadings('## A\n## A')).toThrow(/A/);
});

for (const { id, pages } of GROUPS)
    test(`every ${id} page opens with its title`, async ({ page }) => {
        for (const name of pages) {
            const response = await page.goto(`/docs/${id}/${name}`);
            expect(response!.status()).toBe(200);
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(/.+/);
        }
    });

test('unknown docs pages are not found', async ({ page }) => {
    for (const path of ['nope/install', 'getting-started/nope'])
        expect((await page.goto(`/docs/${path}`))!.status()).toBe(404);
});
