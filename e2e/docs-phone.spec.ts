import { expect, test, type Page } from '@playwright/test';
import { pixels } from './pixels';

const INSTALL = '/docs/getting-started/install';

test.use({ viewport: { width: 412, height: 917 } });

const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu' });
const menu = (page: Page) => page.getByRole('dialog', { name: 'Docs pages' });
const contents = (page: Page) => page.getByRole('main').locator('summary', { hasText: 'On this' });
const list = (page: Page) => page.getByRole('navigation', { name: 'On this page' });

const openMenu = async (page: Page) => {
    await page.goto(INSTALL);
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
};

test('the menu lists every page and closes on Escape', async ({ page }) => {
    await openMenu(page);
    await expect(menu(page).getByRole('link')).toHaveCount(17);
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
});

for (const [area, y] of [
    ['page', 500],
    ['nav', 30],
] as const)
    test(`a tap on the ${area} closes the menu`, async ({ page }) => {
        await openMenu(page);
        await page.mouse.click(390, y);
        await expect(menu(page)).toBeHidden();
    });

test('choosing a page closes the menu', async ({ page }) => {
    await openMenu(page);
    await menu(page).getByRole('link', { name: 'Updating' }).click();
    await expect(page).toHaveURL('/docs/getting-started/updating');
    await expect(menu(page)).toBeHidden();
});

test('choosing the current page closes the menu', async ({ page }) => {
    await openMenu(page);
    await menu(page).getByRole('link', { name: 'Install', exact: true }).click();
    await expect(menu(page)).toBeHidden();
});

test('focus stays out of the page behind the menu', async ({ page }) => {
    await openMenu(page);
    for (let i = 0; i < 20; i++) {
        await page.keyboard.press('Tab');
        expect(
            await page.evaluate(
                () =>
                    document.activeElement === document.body ||
                    !!document.activeElement!.closest('dialog')
            )
        ).toBe(true);
    }
});

test('the menu joins the nav and the left edge', async ({ page }) => {
    await openMenu(page);
    await expect
        .poll(() => menu(page).getByRole('navigation').boundingBox())
        .toMatchObject({ x: 0, y: 76, width: 312 });
});

test('widening the window closes the menu and frees the page', async ({ page }) => {
    await openMenu(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(page.locator('dialog[open]')).toHaveCount(0);
    await page.mouse.move(700, 500);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test('the page behind the menu does not scroll', async ({ page }) => {
    await openMenu(page);
    await page.mouse.move(390, 500);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('the toolbar stays below the nav', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => scrollTo(0, 900));
    await expect.poll(async () => (await menuButton(page).boundingBox())!.y).toBe(84);
});

test('"On this page" jumps to a heading and closes', async ({ page }) => {
    await page.goto(INSTALL);
    await contents(page).click();
    await expect(list(page).getByRole('link')).toHaveCount(3);
    await list(page).getByRole('link', { name: 'Shell only' }).click();
    await expect(list(page)).toBeHidden();
    const heading = page.getByRole('heading', { name: 'Shell only' });
    await expect(heading).toBeInViewport();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(132);
    await contents(page).click();
    await expect(list(page).locator('[aria-current="location"]')).toHaveText(['Shell only']);
});

test('"On this page" closes on Escape and on an outside tap', async ({ page }) => {
    await page.goto(INSTALL);
    await contents(page).click();
    await expect(list(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(list(page)).toBeHidden();
    await contents(page).click();
    await page.mouse.click(60, 700);
    await expect(list(page)).toBeHidden();
});

test('a page without headings only offers the menu', async ({ page }) => {
    await page.goto('/docs/getting-started/updating');
    await expect(menuButton(page)).toBeVisible();
    await expect(contents(page)).toHaveCount(0);
});

test.describe('with touch', () => {
    test.use({ hasTouch: true });

    test('a tap beside the menu does not reach the link under it', async ({ page }) => {
        await page.goto('/docs/getting-started/updating');
        const next = page.getByRole('main').getByRole('link', { name: /^Next/ });
        const { y, height } = (await next.boundingBox())!;
        await menuButton(page).click();
        await expect(menu(page)).toBeVisible();
        await page.touchscreen.tap(360, y + height / 2);
        await expect(menu(page)).toBeHidden();
        await page.waitForTimeout(500);
        await expect(page).toHaveURL('/docs/getting-started/updating');
    });
});

test('the menu and the strip below cast a shadow on the page', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/docs/getting-started/updating');
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
    await page.waitForTimeout(700);
    const [besideMenu, aboveStrip, open] = await pixels(page, [
        [313, 800],
        [360, 907],
        [360, 800],
    ]);
    expect(besideMenu[0]).toBeLessThan(open[0]);
    expect(aboveStrip[0]).toBeLessThan(open[0]);
});

test('the toolbar buttons cast the same shadow as the nav', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(INSTALL);
    const [belowMenu, belowContents, open] = await pixels(page, [
        [100, 141],
        [300, 141],
        [100, 160],
    ]);
    expect(belowMenu[0]).toBeLessThan(open[0]);
    expect(belowContents).toEqual(belowMenu);
});
