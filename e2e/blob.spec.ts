import { expect, test, type Page } from '@playwright/test';
import { pixels, type Point } from './pixels';

const SURFACE = [10, 15, 15];
const PROMPT = 'Scroll to explore';
const HIDE_ARTWORK =
    '[data-testid="hero-artwork"] { display: none } #hero > div { background: white }';

const ready = (page: Page, root: string) =>
    expect(page.locator(root)).toHaveAttribute('data-blob-ready', '');

const load = async (page: Page) => {
    await page.goto('/');
    await ready(page, '#hero');
};

const loadHeader = async (page: Page) => {
    await load(page);
    await ready(page, 'header');
};

const togglePicker = (page: Page) => page.getByRole('button', { name: 'Colour scheme' }).click();

const openPicker = async (page: Page) => {
    await togglePicker(page);
    await page.waitForTimeout(1000);
};

test('prompt joins the border with an arc', async ({ page }) => {
    await load(page);
    const { x: left } = (await page.getByText(PROMPT).boundingBox())!;
    const bottom = 1072;
    const [filled, open] = await pixels(page, [
        [left - 2, bottom - 2],
        [left - 9, bottom - 9],
    ]);
    expect(filled).toEqual(SURFACE);
    expect(open).not.toEqual(SURFACE);
    await expect(page.getByText(PROMPT)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('keeps the CSS surface without WebGL', async ({ page }) => {
    await page.addInitScript(() => {
        HTMLCanvasElement.prototype.getContext = () => null;
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.getByText(PROMPT)).toHaveCSS('background-color', 'rgb(10, 15, 15)');
    await expect(page.locator('[data-blob-ready]')).toHaveCount(0);
});

test('stops drawing when idle', async ({ page }) => {
    await page.addInitScript(() => {
        const draw = WebGL2RenderingContext.prototype.drawArrays;
        const counts = Object.assign(window, { draws: 0, frames: 0 });
        WebGL2RenderingContext.prototype.drawArrays = function (...args) {
            counts.draws++;
            draw.apply(this, args);
        };
        const request = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (callback) => {
            counts.frames++;
            return request(callback);
        };
    });
    const work = () =>
        page.evaluate(() => {
            const { draws, frames } = window as unknown as { draws: number; frames: number };
            return { draws, frames };
        });
    await load(page);
    await page.addStyleTag({ content: HIDE_ARTWORK });
    await page.waitForTimeout(1000);
    const before = await work();
    expect(before.draws).toBeGreaterThan(0);
    await page.waitForTimeout(500);
    expect(await work()).toEqual(before);
});

test('nav joins the border with an arc', async ({ page }) => {
    await loadHeader(page);
    const { x } = (await page.getByRole('navigation').boundingBox())!;
    const [filled, open] = await pixels(page, [
        [x - 3, 11],
        [x - 12, 20],
    ]);
    expect(filled).toEqual(SURFACE);
    expect(open).not.toEqual(SURFACE);
});

test('closed picker leaves the border flush', async ({ page }) => {
    await loadHeader(page);
    const [inside, border] = await pixels(page, [
        [1911, 160],
        [1912, 160],
    ]);
    expect(inside).not.toEqual(SURFACE);
    expect(border).toEqual(SURFACE);
});

const cookieCentre = async (page: Page) => {
    const cookie = page.locator('[data-blob-shape="cookie"]');
    const { x, y, width, height } = (await cookie.boundingBox())!;
    return [x + width / 2, y + height / 2];
};

test('open picker is a cookie', async ({ page }) => {
    await loadHeader(page);
    await openPicker(page);
    const [x, y] = await cookieCentre(page);
    const at = (degrees: number, radius: number): Point => [
        x - radius * Math.sin((degrees * Math.PI) / 180),
        y + radius * Math.cos((degrees * Math.PI) / 180),
    ];
    const samples = await pixels(page, [
        at(45, 326),
        at(45, 338),
        at(25, 286),
        at(25, 299),
        at(65, 286),
        at(65, 299),
    ]);
    const filled = samples.map((colour) => `${colour}` === `${SURFACE}`);
    expect(filled).toEqual([true, false, true, false, true, false]);
});

test('open picker joins the nav', async ({ page }) => {
    await loadHeader(page);
    await openPicker(page);
    const samples = await pixels(page, [
        [1700, 40],
        [1600, 80],
        [1400, 80],
    ]);
    const filled = samples.map((colour) => `${colour}` === `${SURFACE}`);
    expect(filled).toEqual([true, true, false]);
});

for (const scroll of [0, 200]) {
    test(`shadow is even where the canvases meet at scroll ${scroll}`, async ({ page }) => {
        await loadHeader(page);
        await page.addStyleTag({
            content: HIDE_ARTWORK,
        });
        await page.evaluate((y) => scrollTo(0, y), scroll);
        const column = await pixels(
            page,
            Array.from({ length: 270 }, (_, i) => [1908, 130 + i])
        );
        const levels = column.map(([red]) => red);
        expect(Math.max(...levels)).toBeLessThan(255);
        for (let i = 1; i < levels.length; i++)
            expect(Math.abs(levels[i] - levels[i - 1]), `row ${130 + i}`).toBeLessThan(6);
    });
}

test('casts no side shadow past the hero', async ({ page }) => {
    await loadHeader(page);
    await page.evaluate(() => scrollTo(0, 1200));
    await page.waitForTimeout(600);
    await page.addStyleTag({ content: 'main { visibility: hidden }' });
    const [edge] = await pixels(page, [[2, 280]]);
    expect(edge).toEqual(SURFACE);
});

test('loads part-way down the page', async ({ page }) => {
    await loadHeader(page);
    await page.evaluate(() => scrollTo(0, 1200));
    await page.waitForTimeout(600);
    await page.reload();
    await ready(page, 'header');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(1200);
    await page.waitForTimeout(600);
    const tab = (await page.getByTestId('scheme-tab').boundingBox())!;
    expect(tab.x + tab.width).toBe(1920);
    const [corner] = await pixels(page, [[1917, tab.y + tab.height + 3]]);
    expect(corner).toEqual(SURFACE);
});

test('canvas fades in step with CSS', async ({ page }) => {
    await loadHeader(page);
    await openPicker(page);
    await page.addStyleTag({
        content: `:root { transition-duration: 3s !important }
            main::after { content: ''; position: fixed; inset: 400px auto auto 400px; z-index: 99;
                width: 20px; height: 20px; background: var(--m3surface) }`,
    });
    await page.getByRole('button', { name: 'Dark mode' }).click();
    await page.waitForTimeout(300);
    const [nav, border, swatch] = await pixels(page, [
        [900, 60],
        [900, 1076],
        [410, 410],
    ]);
    expect(swatch[0]).toBeGreaterThan(SURFACE[0] + 10);
    expect(swatch[0]).toBeLessThan(236);
    for (const canvas of [nav, border])
        canvas.forEach((channel, c) =>
            expect(Math.abs(channel - swatch[c])).toBeLessThanOrEqual(12)
        );
});

test('rapid toggling settles', async ({ page }) => {
    await loadHeader(page);
    for (let i = 0; i < 5; i++) {
        await togglePicker(page);
        await page.waitForTimeout(80);
    }
    await expect
        .poll(async () => (await page.locator('[data-blob-shape="cookie"]').boundingBox())!.width)
        .toBeGreaterThan(640);
    await page.waitForTimeout(500);
    const [x, y] = await cookieCentre(page);
    const [inside] = await pixels(page, [[x - 200, y + 200]]);
    expect(inside).toEqual(SURFACE);
});

test('reduced motion still draws the cookie', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loadHeader(page);
    await page.waitForTimeout(1000);
    const join = async () => (await pixels(page, [[1700, 40]]))[0];
    await openPicker(page);
    expect(await join()).toEqual(SURFACE);
    await page.getByRole('button', { name: 'Dark mode' }).click();
    await page.waitForTimeout(1000);
    expect(await join()).toEqual([246, 250, 249]);
    await togglePicker(page);
    await page.waitForTimeout(1000);
    expect(await join()).not.toEqual([246, 250, 249]);
});

test('leaves forced colours to CSS', async ({ page }) => {
    const roots = page.locator('[data-blob-ready]');
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(roots).toHaveCount(0);
    await page.emulateMedia({ forcedColors: 'none' });
    await expect(roots).toHaveCount(2);
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(roots).toHaveCount(0);
});

test('falls back when WebGL is lost', async ({ page }) => {
    await loadHeader(page);
    const nav = page.getByRole('navigation');
    await expect(nav).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    const loss = await page.evaluateHandle(() =>
        document
            .querySelector<HTMLCanvasElement>('header canvas')!
            .getContext('webgl2')!
            .getExtension('WEBGL_lose_context')!
    );
    await loss.evaluate((extension) => extension.loseContext());
    await expect(page.locator('header')).not.toHaveAttribute('data-blob-ready');
    await expect(nav).toHaveCSS('background-color', 'rgb(10, 15, 15)');
    await togglePicker(page);
    await page.waitForTimeout(300);
    await expect(page.locator('header')).not.toHaveAttribute('data-blob-ready');
    await loss.evaluate((extension) => extension.restoreContext());
    await ready(page, 'header');
    const [filled] = await pixels(page, [[900, 60]]);
    expect(filled).toEqual(SURFACE);
});

for (const scroll of [0, 4, 200]) {
    test(`corners follow the border's edge at scroll ${scroll}`, async ({ page }) => {
        await loadHeader(page);
        await page.evaluate((y) => scrollTo(0, y), scroll);
        await page.waitForTimeout(500);
        const edge = Math.max(8 - scroll, 0);
        const { x } = (await page.getByRole('navigation').boundingBox())!;
        const tab = (await page.getByTestId('scheme-tab').boundingBox())!;
        const samples = await pixels(page, [
            [x - 3, edge + 3],
            [tab.x - 3, edge + 3],
            [x - 12, edge + 12],
            [tab.x - 12, edge + 12],
            [x + 200, 1],
            [tab.x + 20, 1],
        ]);
        const filled = samples.map((colour) => `${colour}` === `${SURFACE}`);
        expect(filled).toEqual([true, true, false, false, true, true]);
    });
}

test("the button's lower corner moves out past the hero", async ({ page }) => {
    await loadHeader(page);
    await page.addStyleTag({ content: 'main { visibility: hidden } body { background: white }' });
    const { y, height } = (await page.getByTestId('scheme-tab').boundingBox())!;
    const corner = async () =>
        (await pixels(page, [[1905, y + height + 5]]))[0].map((channel) => channel < 40);
    await page.evaluate(() => scrollTo(0, 1200));
    await page.waitForTimeout(600);
    expect(await corner()).toEqual([false, false, false]);
});

test('border corners match the nav joins', async ({ page }) => {
    await loadHeader(page);
    const [filled, open] = await pixels(page, [
        [12, 1068],
        [16, 1064],
    ]);
    expect(filled).toEqual(SURFACE);
    expect(open).not.toEqual(SURFACE);
});
