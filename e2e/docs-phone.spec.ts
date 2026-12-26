import { expect, test, type Page } from '@playwright/test';
import { pixels } from './pixels';

const INSTALL = '/docs/getting-started/install';

test.use({ viewport: { width: 412, height: 917 } });

const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu' });
const menu = (page: Page) => page.getByRole('dialog', { name: 'Docs pages' });

const openMenu = async (page: Page) => {
    await page.goto(INSTALL);
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
};

test('the menu lists every page and closes on Escape', async ({ page }) => {
    await openMenu(page);
    await expect(menu(page).locator('a[href^="/docs/"]')).toHaveCount(17);
    await page.keyboard.press('Escape');
    await expect(menu(page)).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
});

test('a tap on the page closes the menu', async ({ page }) => {
    await openMenu(page);
    await page.mouse.click(390, 500);
    await expect(menu(page)).toBeHidden();
});

test('a tap on the nav leaves the menu open', async ({ page }) => {
    await openMenu(page);
    await page.mouse.click(340, 70);
    await page.waitForTimeout(700);
    await expect(menu(page)).toBeVisible();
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

test('the nav works and leaves the menu open', async ({ page }) => {
    await page.goto('/docs/getting-started/updating');
    await menuButton(page).click();
    await page.getByRole('button', { name: 'Colour scheme' }).click();
    await page.getByRole('button', { name: 'Light' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    const main = page.getByRole('navigation', { name: 'Main', exact: true });
    await main.getByRole('link', { name: 'Install' }).click();
    await expect(page).toHaveURL(INSTALL);
    await page.waitForTimeout(700);
    await expect(menu(page)).toBeVisible();
});

test('the menu button closes the open menu', async ({ page }) => {
    await openMenu(page);
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
    await menuButton(page).click();
    await expect(menu(page)).toBeHidden();
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
});

test('moving focus into the page closes the menu', async ({ page }) => {
    await openMenu(page);
    await page.getByRole('main').getByRole('link').first().focus();
    await expect(menu(page)).toBeHidden();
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
    await expect(menu(page)).toBeHidden();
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

test('the menu button stays in the nav', async ({ page }) => {
    await page.goto(INSTALL);
    const resting = await menuButton(page).boundingBox();
    expect(resting).toMatchObject({ y: 18, height: 40 });
    await page.evaluate(() => scrollTo(0, 900));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
    expect(await menuButton(page).boundingBox()).toEqual(resting);
});

test('the menu lists the sections of the current page only', async ({ page }) => {
    await openMenu(page);
    const sections = menu(page).locator('a[href^="#"]');
    await expect(sections).toHaveText(['Full desktop', 'Shell only', 'Start the shell']);
    await sections.nth(1).click();
    await expect(menu(page)).toBeHidden();
    const heading = page.getByRole('heading', { name: 'Shell only' });
    await expect(heading).toBeInViewport();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(76);
    await menuButton(page).click();
    await expect(menu(page).locator('[aria-current="location"]')).toHaveText(['Shell only']);
    await menu(page).getByRole('link', { name: 'Updating' }).click();
    await expect(page).toHaveURL('/docs/getting-started/updating');
    await menuButton(page).click();
    await expect(sections).toHaveCount(0);
});

test('going back closes the menu', async ({ page }) => {
    await page.goto('/docs');
    await page.getByRole('main').getByRole('link', { name: 'Install', exact: true }).click();
    await expect(page).toHaveURL(INSTALL);
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL('/docs');
    await expect(menu(page)).toBeHidden();
});

test('the menu runs to the bottom of the window and casts a shadow', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/docs/getting-started/updating');
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
    await page.waitForTimeout(700);
    const [beside, open, bottom] = await pixels(page, [
        [313, 700],
        [380, 700],
        [380, 916],
    ]);
    expect(beside[0]).toBeLessThan(open[0]);
    expect(bottom[0]).toBeLessThan(120);
});

for (const width of [899, 640, 360])
    test(`the nav fits the menu button at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(INSTALL);
        const right = async (locator: ReturnType<Page['locator']>) => {
            const box = (await locator.boundingBox())!;
            return box.x + box.width;
        };
        const nav = page.getByRole('navigation', { name: 'Main', exact: true });
        const logo = nav.getByRole('link', { name: 'Caelestia' });
        const install = nav.getByRole('link', { name: 'Install' });
        expect(await right(menuButton(page))).toBeLessThanOrEqual((await logo.boundingBox())!.x);
        expect(await right(logo)).toBeLessThanOrEqual((await install.boundingBox())!.x);
        const last = nav.getByRole('link').filter({ visible: true }).last();
        expect(await right(last)).toBeLessThanOrEqual(
            (await page.getByRole('button', { name: 'Colour scheme' }).boundingBox())!.x
        );
    });

test('the landing page has no menu button', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Caelestia' }).first()).toBeVisible();
    await expect(menuButton(page)).toHaveCount(0);
});

for (const how of ['Escape', 'a link'])
    test(`the menu slides out before closing on ${how}`, async ({ page }) => {
        await openMenu(page);
        await page.waitForTimeout(700);
        await page.evaluate(() => {
            const dialog = document.querySelector('[role="dialog"]')!;
            const panel = dialog.querySelector('nav')!;
            const seen: number[] = [];
            Object.assign(window, { seen });
            const sample = () => {
                if (getComputedStyle(dialog).visibility === 'visible')
                    seen.push(panel.getBoundingClientRect().x);
                requestAnimationFrame(sample);
            };
            sample();
        });
        if (how === 'Escape') await page.keyboard.press('Escape');
        else await menu(page).getByRole('link', { name: 'Shell only' }).click();
        await expect(menu(page)).toBeHidden();
        const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
        expect(seen.filter((x) => x < -5 && x > -300).length).toBeGreaterThan(2);
    });
