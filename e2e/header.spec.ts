import { expect, test, type Page } from '@playwright/test';

const navBox = (page: Page) => page.getByRole('navigation').boundingBox();

test('nav holds still at full height as the border scrolls away', async ({ page }) => {
    await page.goto('/');
    const resting = { x: 240, y: 0, width: 1440, height: 76 };
    expect(await navBox(page)).toEqual(resting);
    for (const scroll of [4, 900, 1200]) {
        await page.evaluate((y) => scrollTo(0, y), scroll);
        await page.waitForTimeout(400);
        expect(await navBox(page)).toEqual(resting);
    }
});

test('nav fills the width when narrow', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto('/');
    expect(await navBox(page)).toMatchObject({ x: 0, width: 800 });
});

test('scheme button mirrors the logo inset when joined to the nav', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto('/');
    const insets = async () => {
        const logo = await page.getByRole('link', { name: 'Caelestia' }).first().boundingBox();
        const toggle = await page.getByRole('button', { name: 'Colour scheme' }).boundingBox();
        return [logo!.x, 800 - toggle!.x - toggle!.width];
    };
    expect(await insets()).toEqual([20, 20]);
    await page.evaluate(() => scrollTo(0, 1200));
    await expect(page.locator('[data-past-hero]')).toHaveAttribute('data-past-hero', 'true');
    await expect
        .poll(async () => (await page.getByTestId('scheme-tab').boundingBox())!.width)
        .toBe(78);
    expect(await insets()).toEqual([20, 20]);
});

test('icon-only links keep their names on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    const nav = page.getByRole('navigation');
    for (const name of ['Caelestia', 'Install', 'Docs']) {
        await expect(nav.getByRole('link', { name })).toBeVisible();
    }
    await expect(nav.getByRole('link')).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('the discord button morphs on hover without turning', async ({ page }) => {
    await page.goto('/');
    const discord = page.getByRole('navigation').getByRole('link', { name: 'Discord' });
    const shape = discord.getByTestId('discord-shape');
    const outline = () => shape.evaluate((element) => getComputedStyle(element).clipPath);
    const commands = (path: string) => path.replace(/[^A-Z]/g, '');
    const resting = await outline();
    await discord.hover();
    await expect.poll(outline).not.toBe(resting);
    expect(commands(resting)).toMatch(/^MC+Z$/);
    expect(commands(await outline())).toBe(commands(resting));
    await expect(shape).toHaveCSS('rotate', 'none');
});
