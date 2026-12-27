import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const EXPRESSIVE = [
    '0.35s cubic-bezier(0.42, 1.67, 0.21, 0.9)',
    '0.5s cubic-bezier(0.38, 1.21, 0.22, 1)',
    '0.65s cubic-bezier(0.39, 1.29, 0.35, 0.98)',
    '0.15s cubic-bezier(0.31, 0.94, 0.34, 1)',
    '0.2s cubic-bezier(0.34, 0.8, 0.34, 1)',
    '0.3s cubic-bezier(0.34, 0.88, 0.34, 1)',
    '0.6s cubic-bezier(0.34, 0.88, 0.34, 1)',
];
const DEFAULT_EFFECTS = EXPRESSIVE[4];
const SLOW_EFFECTS = EXPRESSIVE[5];
const EXTRA_SLOW_EFFECTS = EXPRESSIVE[6];

test('every transition uses an expressive curve', async ({ page }) => {
    await page.goto('/');
    const used = await page.evaluate(() => {
        const split = (list: string) => list.split(/,\s*(?![^(]*\))/);
        const found: [string, string][] = [];
        for (const element of document.querySelectorAll('*')) {
            const crossfades = element.matches('img[data-mode]');
            for (const pseudo of [null, '::before', '::after']) {
                const style = getComputedStyle(element, pseudo);
                const durations = split(style.transitionDuration);
                const curves = split(style.transitionTimingFunction);
                split(style.transitionProperty).forEach((property, i) => {
                    const duration = durations[i % durations.length];
                    if (duration !== '0s')
                        found.push([
                            crossfades ? `crossfade ${property}` : property,
                            `${duration} ${curves[i % curves.length]}`,
                        ]);
                });
            }
        }
        return found;
    });
    expect(used.length).toBeGreaterThan(0);
    for (const [property, motion] of used) {
        expect(EXPRESSIVE, property).toContain(motion);
        if (property === 'opacity')
            expect([DEFAULT_EFFECTS, SLOW_EFFECTS, EXTRA_SLOW_EFFECTS], property).toContain(motion);
        if (/color|--m3|--mix|crossfade/.test(property))
            expect(motion, property).toBe(SLOW_EFFECTS);
    }
});

test('switching mode fades every kind of colour', async ({ page }) => {
    // Software WebGL starves the frame sampling; blob.spec.ts covers the canvas's own fade.
    await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Colour scheme' }).click();
    const samples = await page.evaluate(async () => {
        const read = {
            page: () => getComputedStyle(document.body).backgroundColor,
            text: () => getComputedStyle(document.querySelector('h1')!).color,
            art: () =>
                getComputedStyle(document.querySelector('[data-testid="hero-artwork"]')!)
                    .backgroundColor,
            corner: () =>
                getComputedStyle(document.querySelector('[data-corner]')!).backgroundColor,
            logo: () => getComputedStyle(document.querySelector('nav svg path')!).fill,
            mode: () => getComputedStyle(document.querySelector('[aria-pressed]')!).backgroundColor,
            footer: () => getComputedStyle(document.querySelector('footer a[class*=link]')!).color,
        };
        const light = [...document.querySelectorAll('button')].find(
            (b) => b.textContent === 'Light'
        )!;
        light.click();
        const seen = Object.fromEntries(Object.keys(read).map((key) => [key, new Set<string>()]));
        const end = performance.now() + 600;
        while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            for (const [key, value] of Object.entries(read)) seen[key].add(value());
        }
        return Object.fromEntries(Object.entries(seen).map(([key, set]) => [key, set.size]));
    });
    for (const [key, steps] of Object.entries(samples)) {
        expect(steps, key).toBeGreaterThan(3);
    }
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(246, 250, 249)');
});

test('every colour role in use fades', () => {
    const files = ['app', 'components']
        .flatMap((root) =>
            readdirSync(root, { recursive: true, encoding: 'utf8' }).map(
                (file) => `${root}/${file}`
            )
        )
        .filter((file) => /\.(scss|tsx)$/.test(file) && !file.endsWith('globals.scss'));
    const source = files.map((file) => readFileSync(file, 'utf8')).join('\n');
    const motion = readFileSync('app/motion.scss', 'utf8');
    const palette = readFileSync('app/palette.scss', 'utf8');
    const roles = new Set([...source.matchAll(/var\((--m3\w+)\)/g)].map(([, role]) => role));
    for (const role of roles) {
        expect(motion).toContain(`${role} var(--motion-slow-effects)`);
        expect(palette).toContain(`@property ${role} {`);
    }
});
