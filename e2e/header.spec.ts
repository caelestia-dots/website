import { expect, test, type Page } from '@playwright/test';

const navBox = (page: Page) => page.getByRole('navigation').boundingBox();

test('nav sticks after the border scrolls away', async ({ page }) => {
    await page.goto('/');
    expect(await navBox(page)).toMatchObject({ x: 240, y: 0, width: 1440 });
    await page.evaluate(() => scrollTo(0, 900));
    await expect.poll(async () => (await navBox(page))!.y).toBe(-8);
});

test('nav fills the width when narrow', async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto('/');
    expect(await navBox(page)).toMatchObject({ x: 0, width: 800 });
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
