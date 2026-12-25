import { expect, test, type Page } from '@playwright/test';
import { GROUPS } from '../lib/docs/groups';

const INSTALL = '/docs/getting-started/install';
const UPDATING = '/docs/getting-started/updating';
const CONTRIBUTING = '/docs/help/contributing';
const HREFS = GROUPS.flatMap(({ id, pages }) => pages.map((page) => `/docs/${id}/${page}`));

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Docs pages' });
const toc = (page: Page) => page.getByRole('navigation', { name: 'On this page' });
const next = (page: Page) => page.getByRole('main').getByRole('link', { name: /^Next/ });

const spaceOutHeadings = (page: Page) =>
    page.addStyleTag({ content: 'article h2 { margin-bottom: 1200px !important; }' });

test('sidebar lists every page and marks the current one', async ({ page }) => {
    await page.goto(INSTALL);
    const links = sidebar(page).getByRole('link');
    await expect(links).toHaveCount(HREFS.length);
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(HREFS);
    await expect(sidebar(page).locator('[aria-current="page"]')).toHaveText(['Install']);
});

test('the article sits in the centre of the page', async ({ page }) => {
    await page.goto(INSTALL);
    expect(await page.getByRole('article').boundingBox()).toMatchObject({ x: 580, width: 760 });
});

test('heading links land clear of the nav and are marked', async ({ page }) => {
    await page.goto(INSTALL);
    await spaceOutHeadings(page);
    await toc(page).getByRole('link', { name: 'Shell only' }).click();
    await expect(page).toHaveURL(/#shell-only$/);
    const heading = page.getByRole('heading', { name: 'Shell only' });
    await expect(heading).toBeInViewport();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(76);
    await expect(toc(page).locator('[aria-current="location"]')).toHaveText(['Shell only']);
});

test('the first and last headings are marked at the ends of the page', async ({ page }) => {
    await page.goto(INSTALL);
    await spaceOutHeadings(page);
    const current = toc(page).locator('[aria-current="location"]');
    await expect(current).toHaveText(['Full desktop']);
    await page.addStyleTag({ content: 'article h2:last-of-type { margin-bottom: 0 !important; }' });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(current).toHaveText(['Start the shell']);
});

test('side columns stay in place while the article scrolls', async ({ page }) => {
    await page.goto(INSTALL);
    await spaceOutHeadings(page);
    const tops = async (scroll: number) => {
        await page.evaluate((y) => scrollTo(0, y), scroll);
        return Promise.all(
            [sidebar(page), toc(page)].map(async (column) => (await column.boundingBox())!.y)
        );
    };
    expect(await tops(300)).toEqual([100, 100]);
    expect(await tops(1500)).toEqual([100, 100]);
});

test('the end of the sidebar can be reached in a short window', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 500 });
    await page.goto(INSTALL);
    await spaceOutHeadings(page);
    await page.evaluate(() => scrollTo(0, 600));
    const link = sidebar(page).getByRole('link', { name: 'Contributing' });
    await link.hover();
    expect(await page.evaluate(() => scrollY)).toBe(600);
    await link.click();
    await expect(page).toHaveURL(CONTRIBUTING);
});

test('the next page continues into the following group', async ({ page }) => {
    await page.goto(UPDATING);
    await expect(next(page)).toHaveAttribute('href', '/docs/using-caelestia/keybinds');
    await page.goto(CONTRIBUTING);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contributing');
    await expect(next(page)).toHaveCount(0);
});

test('"On this page" is left out when there are no headings', async ({ page }) => {
    await page.goto(UPDATING);
    await expect(sidebar(page)).toBeVisible();
    await expect(toc(page)).toHaveCount(0);
});

test('side columns drop away as the page narrows', async ({ page }) => {
    await page.goto(INSTALL);
    for (const [width, hasSidebar, hasToc] of [
        [1280, true, true],
        [1279, true, false],
        [900, true, false],
        [899, false, false],
    ] as const) {
        await page.setViewportSize({ width, height: 900 });
        await expect(sidebar(page)).toBeVisible({ visible: hasSidebar });
        await expect(toc(page)).toBeVisible({ visible: hasToc });
    }
});

test('the next page opens at its top', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await next(page).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('First steps');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test('going back returns to the same place', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => scrollTo(0, 700));
    await sidebar(page).getByRole('link', { name: 'Updating' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Updating');
    await page.goBack();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(700);
});

test('the sidebar keeps its place when the group changes', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 700 });
    await page.goto(INSTALL);
    const link = sidebar(page).getByRole('link', { name: 'FAQ' });
    await link.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('FAQ');
    await expect(link).toBeInViewport();
});

for (const from of ['/', '/docs', UPDATING])
    test(`Install opens from ${from} without a page load`, async ({ page }) => {
        const errors: Error[] = [];
        page.on('pageerror', (error) => errors.push(error));
        await page.goto(from);
        await page
            .getByRole('navigation', { name: 'Main', exact: true })
            .getByRole('link', { name: 'Install' })
            .click();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Install');
        await expect(toc(page).locator('[aria-current="location"]')).toHaveText(['Full desktop']);
        expect(errors).toEqual([]);
    });
