import { expect, test } from '@playwright/test';

test('rows match the design', async ({ page }) => {
    await page.goto('/');
    const widths = await page
        .getByTestId('module-card')
        .evaluateAll((cards) =>
            cards.map((card) => Math.round(card.getBoundingClientRect().width))
        );
    expect(widths).toEqual([720, 600, 500, 1047, 783, 880, 700]);
});

test('hover zooms the preview', async ({ page }) => {
    await page.goto('/');
    const card = page.getByTestId('module-card').first();
    await card.hover();
    await expect(card.locator('img')).toHaveCSS('scale', '1.1');
});

test('the all modules tile morphs on hover', async ({ page }) => {
    await page.goto('/');
    const tile = page.getByRole('link', { name: 'All modules' });
    await expect(tile).toHaveAttribute('href', /\/tree\/main\/modules$/);
    const shape = tile.getByTestId('tile-shape');
    const outline = () => shape.evaluate((element) => getComputedStyle(element).clipPath);
    const resting = await outline();
    await tile.hover();
    await expect(shape).toHaveCSS('rotate', '90deg');
    const hovered = await outline();
    expect(hovered).not.toBe(resting);
    const commands = (path: string) => path.replace(/[^A-Z]/g, '');
    expect(commands(resting)).toMatch(/^MC+Z$/);
    expect(commands(hovered)).toBe(commands(resting));
});

test('reduced motion skips transitions', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByTestId('module-card').first().locator('img')).toHaveCSS(
        'transition-duration',
        '0s'
    );
});

test('the session preview keeps its controls in view on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    const card = page.getByTestId('module-card').filter({ hasText: 'Session & OSD' });
    await expect(card.locator('img')).toHaveCSS('object-position', '100% 50%');
});
