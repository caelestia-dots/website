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
    await page.getByRole('button', { name: 'Dark mode' }).click();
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

test('every planet shows its own scheme', async ({ page }) => {
    await page.goto('/');
    const planets = page.locator('#scheme-menu [data-scheme] > :first-child');
    const colours = () =>
        planets.evaluateAll((all) => all.map((el) => getComputedStyle(el).backgroundImage));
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

const windows = [
    { width: 1920, height: 1080 },
    { width: 360, height: 740 },
    { width: 844, height: 390 },
];
for (const size of windows)
    test(`every planet fits a ${size.width}x${size.height} window`, async ({ page }) => {
        await page.setViewportSize(size);
        await page.goto('/');
        await page.getByRole('button', { name: 'Colour scheme' }).click();
        const planets = page.getByRole('group', { name: 'Scheme' }).getByRole('button');
        await expect(planets).toHaveCount(SCHEMES.length);
        await page.waitForTimeout(800);
        const boxes = await planets.evaluateAll((all) =>
            all.map((el) => {
                const { left, top, right, bottom } = el.getBoundingClientRect();
                return { left, top, right, bottom };
            })
        );
        const navContentBottom = 58;
        for (const { left, top, right, bottom } of boxes) {
            expect(left).toBeGreaterThanOrEqual(0);
            expect(top).toBeGreaterThanOrEqual(navContentBottom);
            expect(right).toBeLessThanOrEqual(size.width);
            expect(bottom).toBeLessThanOrEqual(size.height);
        }
        for (const planet of await planets.all()) await planet.click({ trial: true });
    });

test('planets hold still when a scheme is picked', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Colour scheme' }).click();
    await page.waitForTimeout(800);
    const planets = page.getByRole('group', { name: 'Scheme' }).getByRole('button');
    const boxes = () => planets.evaluateAll((all) => all.map((el) => el.getBoundingClientRect()));
    const before = await boxes();
    await page.getByRole('button', { name: 'Gruvbox' }).click();
    await page.waitForTimeout(600);
    expect(await boxes()).toEqual(before);
});

test('planets line up at both ends of evenly spaced orbits', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Colour scheme' }).click();
    await page.waitForTimeout(800);
    const centre = async (name: string) => {
        const planet = page.getByRole('button', { name, exact: true });
        const { x, y, width } = (await planet.boundingBox())!;
        return { x: x + width / 2, y: y + 22 };
    };
    const orbits = await Promise.all(
        [
            ['Dark mode', 'Caelestia'],
            ['Catppuccin', 'Tokyo Night', 'Gruvbox'],
            ['Rosé Pine', 'Solarized', 'Everforest', 'Dracula'],
        ].map((names) => Promise.all(names.map(centre)))
    );
    const spread = (values: number[]) => Math.max(...values) - Math.min(...values);
    expect(spread(orbits.map((orbit) => orbit[0].x))).toBeLessThan(1);
    expect(spread(orbits.map((orbit) => orbit.at(-1)!.y))).toBeLessThan(1);
    for (const orbit of orbits) {
        const steps = orbit
            .slice(1)
            .map(({ x, y }, i) => Math.hypot(x - orbit[i].x, y - orbit[i].y));
        expect(spread(steps)).toBeLessThan(1);
    }
});

for (const [width, name] of [
    [1920, 'below the palette button to clear the nav'],
    [2560, 'on the palette button when it fits beside the nav'],
] as const)
    test(`the orbit centres ${name}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 1080 });
        await page.goto('/');
        const toggle = page.getByRole('button', { name: 'Colour scheme' });
        await toggle.click();
        await page.waitForTimeout(800);
        const button = (await toggle.boundingBox())!;
        const planet = (await page.getByRole('button', { name: 'Dracula' }).boundingBox())!;
        const nav = (await page.getByRole('navigation').boundingBox())!;
        const besideNav = planet.x > nav.x + nav.width;
        expect(besideNav).toBe(width === 2560);
        const drop = planet.y + 22 - (button.y + button.height / 2);
        expect(drop).toBeCloseTo(besideNav ? 0 : 67, 0);
        if (!besideNav) expect(planet.y).toBeGreaterThan(nav.y + nav.height);
    });

test('planets grow on hover and shrink on press', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Colour scheme' }).click();
    await page.waitForTimeout(800);
    const planet = page.getByRole('button', { name: 'Solarized' });
    const body = planet.locator('[data-scheme]');
    await expect(body).toHaveCSS('scale', '1');
    await planet.hover();
    await expect(body).toHaveCSS('scale', '1.08');
    await page.mouse.down();
    await expect(body).toHaveCSS('scale', '0.92');
    await page.mouse.up();
    await expect(body).toHaveCSS('scale', '1.242');
});
