import { expect, test } from '@playwright/test';

test('hero fills the viewport and links out', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('#hero');
    expect(await hero.boundingBox()).toMatchObject({ x: 0, y: 0, width: 1920, height: 1080 });
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Caelestia');
    await expect(hero.getByRole('link', { name: 'Get started' })).toHaveAttribute(
        'href',
        /#installation-arch-linux$/
    );
    await expect(hero.getByRole('link', { name: 'Documentation' })).toHaveAttribute(
        'href',
        /#readme$/
    );
});

test('hero title fits a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    const box = await page.getByRole('heading', { name: 'Caelestia', exact: true }).boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(16);
    expect(box!.x + box!.width).toBeLessThanOrEqual(344);
});
