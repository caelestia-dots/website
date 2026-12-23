import { expect, test, type Page } from '@playwright/test';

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

const scrolledHero = (page: Page, y: number) =>
    page.evaluate(async (top) => {
        scrollTo({ top, behavior: 'instant' });
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        return {
            title: document.querySelector('#hero h1')!.getBoundingClientRect().y,
            artwork: document.querySelector('#hero svg')!.getBoundingClientRect().y,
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
