import { expect, test, type Page } from '@playwright/test';

const INSTALL = '/docs/getting-started/install';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main', exact: true });

const expectPrimary = async (page: Page, primary: string, tonal: string) => {
    const role = (name: string) =>
        page.evaluate(
            (name) => getComputedStyle(document.documentElement).getPropertyValue(name),
            name
        );
    const link = (name: string) => nav(page).getByRole('link', { name, exact: true });
    await expect(link(primary)).toHaveCSS('background-color', await role('--m3primary'));
    await expect(link(tonal)).toHaveCSS('background-color', await role('--m3secondaryContainer'));
};

for (const [path, primary, tonal] of [
    ['/', 'Install', 'Docs'],
    [INSTALL, 'Install', 'Docs'],
    ['/docs', 'Docs', 'Install'],
    ['/docs/configuring/shell', 'Docs', 'Install'],
])
    test(`${primary} is the primary button on ${path}`, async ({ page }) => {
        await page.goto(path);
        await expectPrimary(page, primary, tonal);
    });

for (const [path, current] of [
    ['/', []],
    [INSTALL, ['Install']],
    ['/docs', ['Docs']],
    ['/docs/configuring/shell', []],
] as const)
    test(`nav marks the current page on ${path}`, async ({ page }) => {
        await page.goto(path);
        await expect(nav(page).getByRole('link', { name: 'Docs', exact: true })).toBeVisible();
        const marked = nav(page).locator('[aria-current="page"]');
        await expect(marked).toHaveText([...current]);
    });

test('the primary button swaps without a page load', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => (document.documentElement.dataset.kept = 'true'));
    await nav(page).getByRole('link', { name: 'Docs', exact: true }).click();
    await expect(page).toHaveURL('/docs');
    await expectPrimary(page, 'Docs', 'Install');
    await expect(page.locator('html')).toHaveAttribute('data-kept', 'true');
});
