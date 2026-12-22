import { expect, test } from '@playwright/test';

for (const width of [1920, 1280, 899, 640, 360]) {
    test(`no sideways scroll at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        expect(extra).toBeLessThanOrEqual(0);
    });
}

test('every link has a name and a destination', async ({ page }) => {
    await page.goto('/');
    for (const link of await page.getByRole('link').all()) {
        await expect(link).toHaveAccessibleName(/.+/);
        await expect(link).toHaveAttribute('href', /^(\/$|https:\/\/)/);
    }
});

test('console stays clean', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(errors).toEqual([]);
});

test('footer lists every destination', async ({ page }) => {
    await page.goto('/');
    const footer = page.getByRole('contentinfo');
    for (const name of [
        'Install',
        'Docs',
        'Contributing',
        'Contributors',
        'Support',
        'GitHub',
        'Discord',
        'Ko-fi',
    ]) {
        await expect(footer.getByRole('link', { name, exact: true })).toBeVisible();
    }
});
