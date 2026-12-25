import { expect, test, type Page } from '@playwright/test';

test('hero fills the viewport and links out', async ({ page }) => {
    await page.goto('/');
    const hero = page.locator('#hero');
    expect(await hero.boundingBox()).toMatchObject({ x: 0, y: 0, width: 1920, height: 1080 });
    await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Caelestia');
    await expect(hero.getByRole('link', { name: 'Get started' })).toHaveAttribute(
        'href',
        '/docs/getting-started/install'
    );
    await expect(hero.getByRole('link', { name: 'Documentation' })).toHaveAttribute(
        'href',
        '/docs'
    );
});

test('hero title fits a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    const box = await page.getByRole('heading', { name: 'Caelestia', exact: true }).boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(16);
    expect(box!.x + box!.width).toBeLessThanOrEqual(344);
});

const scrolledHero = (page: Page, y: number) =>
    page.evaluate(async (top) => {
        scrollTo({ top, behavior: 'instant' });
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return {
            title: document.querySelector('#hero h1')!.getBoundingClientRect().y,
            artwork: document.querySelector('[data-testid="hero-artwork"]')!.getBoundingClientRect()
                .y,
            opacity: Number(
                getComputedStyle(document.querySelector('#hero div:has(> h1)')!).opacity
            ),
        };
    }, y);

test('artwork and text scroll at their own speeds while the text fades out', async ({ page }) => {
    await page.goto('/');
    const start = await scrolledHero(page, 0);
    const fading = await scrolledHero(page, 216);
    const faded = await scrolledHero(page, 432);
    expect(fading.artwork - start.artwork).toBeCloseTo(-108, 0);
    expect(faded.artwork - start.artwork).toBeCloseTo(-216, 0);
    expect(fading.title - start.title).toBeCloseTo(-162, 0);
    expect(faded.title - start.title).toBeCloseTo(-324, 0);
    expect(start.opacity).toBe(1);
    expect(fading.opacity).toBeCloseTo(0.5, 1);
    expect(faded.opacity).toBe(0);
});

test('artwork and text scroll with the page under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const start = await scrolledHero(page, 0);
    const scrolled = await scrolledHero(page, 270);
    expect(scrolled.artwork - start.artwork).toBeCloseTo(-270, 0);
    expect(scrolled.title - start.title).toBeCloseTo(-270, 0);
});

const loadArtwork = async (page: Page) => {
    await page.goto('/');
    await page.waitForFunction(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="hero-artwork"]')!;
        const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        return data.some(Boolean);
    });
};

const EVERYTHING = { x: 0, y: 0, width: 1904, height: 1072 };
const STARS_ONLY = { x: 700, y: 250, width: 500, height: 600 };
const LONE_COOKIE = { x: 390, y: 570, width: 170, height: 170 };

const changedPixels = (page: Page, area: typeof EVERYTHING, click = false) =>
    page.getByTestId('hero-artwork').evaluate(
        async (element, { area, click }) => {
            const context = (element as HTMLCanvasElement).getContext('2d')!;
            const read = () =>
                new Uint32Array(
                    context.getImageData(area.x, area.y, area.width, area.height).data.buffer
                );
            const before = read();
            if (click)
                element.dispatchEvent(
                    new MouseEvent('click', { bubbles: true, clientX: 690, clientY: 654 })
                );
            await new Promise((done) => setTimeout(done, 300));
            return read().filter((pixel, i) => pixel !== before[i]).length;
        },
        { area, click }
    );

test('shapes and stars drift, and a click ripples through them', async ({ page }) => {
    await loadArtwork(page);
    const drifted = await changedPixels(page, LONE_COOKIE);
    expect(drifted).toBeGreaterThan(0);
    expect(await changedPixels(page, STARS_ONLY)).toBeGreaterThan(0);
    expect(await changedPixels(page, LONE_COOKIE, true)).toBeGreaterThan(drifted * 2);
});

test('stars only show in dark mode', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loadArtwork(page);
    const marked = () =>
        page.getByTestId('hero-artwork').evaluate((element, { x, y, width, height }) => {
            const context = (element as HTMLCanvasElement).getContext('2d')!;
            const { data } = context.getImageData(x, y, width, height);
            return data.filter((value, i) => i % 4 === 3 && value > 0).length;
        }, STARS_ONLY);
    const setTheme = (theme: string) =>
        page.evaluate((value) => (document.documentElement.dataset.theme = value), theme);
    const stars = await marked();
    expect(stars).toBeGreaterThan(0);
    await setTheme('light');
    await expect.poll(marked).toBe(0);
    await setTheme('dark');
    await expect.poll(marked).toBe(stars);
});

const coverage = (page: Page, x: number, scrollTop?: number) =>
    page.getByTestId('hero-artwork').evaluate(
        async (element, { x, scrollTop }) => {
            if (scrollTop !== undefined) {
                scrollTo({ top: scrollTop, behavior: 'instant' });
                await new Promise((done) =>
                    requestAnimationFrame(() => requestAnimationFrame(done))
                );
            }
            const context = (element as HTMLCanvasElement).getContext('2d')!;
            const { data } = context.getImageData(x, 0, 300, 1072);
            return data.filter((value, i) => i % 4 === 3 && value > 100).length / (data.length / 4);
        },
        { x, scrollTop }
    );

test('shapes glide in after a scroll without arriving before the hero is gone', async ({
    page,
}) => {
    await loadArtwork(page);
    const centre = () => coverage(page, 810);
    expect(await centre()).toBeLessThan(0.1);
    expect(await coverage(page, 810, 1060)).toBeLessThan(0.3);
    await expect.poll(centre).toBeGreaterThan(0.5);
    expect(await coverage(page, 0)).toBeGreaterThan(0.1);
    await scrolledHero(page, 0);
    await expect.poll(centre).toBeLessThan(0.1);
});

test('shapes hold still under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loadArtwork(page);
    expect(await changedPixels(page, EVERYTHING, true)).toBe(0);
});

test('overlapping shapes on a layer merge smoothly at rest', async ({ page }) => {
    // Hides that the test browser renders in software, which would turn merging off
    await page.addInitScript(() => {
        const { getExtension } = WebGL2RenderingContext.prototype;
        WebGL2RenderingContext.prototype.getExtension = function (name: string) {
            return name === 'WEBGL_debug_renderer_info' ? null : getExtension.call(this, name);
        };
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await loadArtwork(page);
    const creaseAlpha = await page.getByTestId('hero-artwork').evaluate((element) => {
        const context = (element as HTMLCanvasElement).getContext('2d')!;
        return context.getImageData(1698, 560, 1, 1).data[3];
    });
    expect(creaseAlpha).toBeGreaterThan(100);
});
