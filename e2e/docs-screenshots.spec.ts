import { expect, test } from '@playwright/test';

const PAGES = [
    'taskbar',
    'sidebar-notifications',
    'background',
    'launcher',
    'dashboard',
    'utilities',
    'osd-session',
    'lock-screen',
    'nexus',
    'screenshots',
];

test('module pages open with a screenshot in the current mode', async ({ page }) => {
    for (const name of PAGES) {
        await page.goto(`/docs/modules/${name}`);
        const shot = page.locator('main article').getByRole('img');
        await expect(shot, name).toHaveCount(1);
        await expect(shot, name).toHaveAccessibleName(/.+/);
        const box = (await shot.boundingBox())!;
        const heading = (await page.locator('main article h2').first().boundingBox())!;
        expect(box.y + box.height, name).toBeLessThan(heading.y);
        const opacities = () =>
            shot
                .locator('img')
                .evaluateAll((all) => all.map((image) => getComputedStyle(image).opacity));
        expect(await opacities(), name).toEqual(['1', '0']);
        for (const image of await shot.locator('img').all())
            await expect
                .poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth), name)
                .toBeGreaterThan(0);
    }
});

test('module screenshots follow the light mode', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/docs/modules/launcher');
    const images = page.locator('main article').getByRole('img').locator('img');
    await expect(images.first()).toHaveCSS('opacity', '0');
    await expect(images.last()).toHaveCSS('opacity', '1');
});

test('module screenshots keep their shape on a narrow phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/docs/modules/dashboard');
    const { width, height } = (await page.locator('main article').getByRole('img').boundingBox())!;
    expect(width).toBeLessThanOrEqual(328);
    expect(width / height).toBeCloseTo(2173 / 766, 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
