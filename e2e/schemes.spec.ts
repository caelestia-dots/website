import { existsSync } from 'fs';
import { expect, test, type Page } from '@playwright/test';
import { SCHEMES } from '../lib/schemes';

const MODULES = [
    'background',
    'dashboard',
    'launcher',
    'lock',
    'nexus',
    'screenshot',
    'session',
    'sidebar',
    'taskbar',
    'utilities',
];
const CATPPUCCIN = { dark: 'rgb(30, 30, 46)', light: 'rgb(239, 241, 245)' };

const pick = async (page: Page, name: string) => {
    await page.getByRole('button', { name: 'Colour scheme' }).click();
    await page.getByRole('button', { name, exact: true }).click();
};

test('every scheme has every screenshot', () => {
    for (const scheme of SCHEMES)
        for (const name of MODULES)
            for (const mode of ['dark', 'light']) {
                const folder = scheme === 'caelestia' ? '' : `${scheme}/`;
                const file = `public/images/modules/${folder}${name}-${mode}.webp`;
                expect(existsSync(file), file).toBe(true);
            }
});

test('switches scheme and remembers it in both modes', async ({ page }) => {
    await page.goto('/');
    await pick(page, 'Catppuccin');
    const body = page.locator('body');
    await expect(body).toHaveCSS('background-color', CATPPUCCIN.dark);
    await expect(page.getByRole('button', { name: 'Catppuccin' })).toHaveAttribute(
        'aria-pressed',
        'true'
    );
    await page.getByRole('button', { name: 'Light' }).click();
    await expect(body).toHaveCSS('background-color', CATPPUCCIN.light);
    await page.reload();
    await expect(body).toHaveCSS('background-color', CATPPUCCIN.light);
    await pick(page, 'Caelestia');
    await expect(body).toHaveCSS('background-color', 'rgb(246, 250, 249)');
});

test('ignores a scheme it does not know', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('scheme', 'not-a-scheme'));
    await page.goto('/');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(10, 15, 15)');
});

test('every swatch shows its own scheme', async ({ page }) => {
    await page.goto('/');
    const swatches = page.locator('#scheme-drawer [data-scheme]');
    const colours = () =>
        swatches.evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundImage));
    const before = await colours();
    expect(new Set(before).size).toBe(SCHEMES.length);
    await pick(page, 'Gruvbox');
    await expect(page.locator('html')).toHaveAttribute('data-scheme', 'gruvbox');
    await expect.poll(colours).toEqual(before);
});

test('module previews follow the scheme', async ({ page }) => {
    await page.goto('/');
    const card = page.getByTestId('module-card').first();
    await card.scrollIntoViewIfNeeded();
    await pick(page, 'Dracula');
    const visible = () =>
        card
            .locator('img')
            .evaluateAll((all) =>
                all
                    .filter((image) => getComputedStyle(image).opacity === '1')
                    .map((image) => decodeURIComponent((image as HTMLImageElement).currentSrc))
            );
    await expect.poll(visible).toEqual([expect.stringContaining('/dracula/nexus-dark.webp')]);
});

test('module pages follow a stored scheme', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('scheme', 'rosepine'));
    await page.goto('/docs/modules/dashboard');
    const shown = page.locator('main article [role="img"] img[data-shown="true"]');
    await expect(shown.first()).toHaveAttribute('src', /rosepine/);
    await expect(shown.first()).toHaveCSS('opacity', '1');
});

for (const height of [1080, 420])
    test(`every scheme can be reached in a ${height}px tall window`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height });
        await page.goto('/');
        await pick(page, 'Tokyo Night');
        await expect(page.locator('html')).toHaveAttribute('data-scheme', 'tokyonight');
        await expect(page.getByRole('button', { name: 'Tokyo Night' })).toBeInViewport({
            ratio: 1,
        });
        const drawer = (await page.locator('#scheme-drawer').boundingBox())!;
        expect(drawer.y + drawer.height).toBeLessThanOrEqual(Math.min(height, 600));
    });
