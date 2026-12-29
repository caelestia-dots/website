import { expect, test, type Page } from '@playwright/test';

const PAGE = '/docs/getting-started/updating';

const role = (page: Page, name: string) =>
    page.evaluate(
        (name) => getComputedStyle(document.documentElement).getPropertyValue(name),
        `--m3${name}`
    );

test('nav matches the landing page and stays put', async ({ page }) => {
    await page.goto(PAGE);
    await page.addStyleTag({ content: 'main { min-height: 3000px; }' });
    const nav = page.getByRole('navigation', { name: 'Main', exact: true });
    const resting = { x: 240, y: 0, width: 1440, height: 76 };
    expect(await nav.boundingBox()).toEqual(resting);
    await page.evaluate(() => scrollTo(0, 900));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
    expect(await nav.boundingBox()).toEqual(resting);
});

test('border surfaces share the container colour', async ({ page }) => {
    await page.goto(PAGE);
    const container = await role(page, 'surfaceContainer');
    await expect(page.locator('header canvas')).toHaveCSS('color', container);
    await expect(page.locator('footer')).toHaveCSS('background-color', container);
    await expect(page.locator('main')).toHaveCSS('background-color', await role(page, 'surface'));
});

test('footer joins the border', async ({ page }) => {
    await page.goto(PAGE);
    const main = (await page.locator('main').boundingBox())!;
    const footer = (await page.locator('footer').boundingBox())!;
    expect(main.y + main.height).toBe(footer.y);
    expect(footer.y + footer.height).toBeGreaterThanOrEqual(1080);
});

test('scheme picker works without a hero', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.goto(PAGE);
    await page.getByRole('button', { name: 'Colour scheme' }).click();
    await page.getByRole('button', { name: 'Dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(errors).toEqual([]);
});

test('scheme picker follows the hero after leaving the docs', async ({ page }) => {
    await page.goto(PAGE);
    await page.getByRole('link', { name: 'Caelestia' }).first().click();
    await expect(page.locator('#hero')).toBeVisible();
    await expect(page.locator(':root:active-view-transition')).toHaveCount(0);
    await page.evaluate(() => scrollTo(0, 1200));
    await expect(page.locator('[data-past-hero]')).toHaveAttribute('data-past-hero', 'true');
});

for (const width of [1920, 1280, 899, 640, 360])
    test(`docs do not scroll sideways at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(PAGE);
        await expect(page.locator('main')).toHaveCSS('overflow', 'clip');
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });

for (const width of [1920, 412])
    test(`the page has no border at the top or sides at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(PAGE);
        expect(await page.getByRole('main').boundingBox()).toMatchObject({ x: 0, y: 0, width });
        const tab = (await page.getByTestId('scheme-tab').boundingBox())!;
        expect(tab.x + tab.width).toBe(width);
        await expect(page.locator('header')).toHaveCSS('--edge', '0px');
        await expect(page.locator('header')).toHaveCSS('--border-top', '0px');
    });
