import { expect, test } from '@playwright/test';

const cases = [
    ['dark', 'rgb(10, 15, 15)'],
    ['light', 'rgb(246, 250, 249)'],
    ['not-a-theme', 'rgb(10, 15, 15)'],
];
for (const [theme, surface] of cases) {
    test(`stored theme ${theme}`, async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
        await page.goto('/');
        await expect(page.locator('body')).toHaveCSS('background-color', surface);
    });
}

test('body uses Google Sans Flex', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toHaveCSS('font-family', /Google Sans/);
});

test('shapes keep their fill when text colours are overridden', async ({ page }) => {
    await page.goto('/');
    await page.addStyleTag({ content: '* { color: white !important; }' });
    const fills = (selector: string) =>
        page
            .locator(selector)
            .evaluateAll((shapes) => [
                ...new Set(shapes.map((shape) => getComputedStyle(shape).backgroundColor)),
            ]);
    expect(await fills('[data-testid="discord-shape"], article [style*="shapes/"]')).not.toContain(
        'rgb(255, 255, 255)'
    );
    expect(await fills('[data-corner]')).toEqual(['rgb(10, 15, 15)', 'rgb(19, 27, 26)']);
});
