import { expect, test, type Page } from '@playwright/test';

const THRESHOLD = 0.2 * 1080;
const SECTIONS = {
    showcase: '[data-testid="showcase"] > div',
    modules: 'section:has([data-testid="module-card"]) > div',
};

interface Frame {
    opacities: number[];
    shifts: number[];
}

const open = async (page: Page, section: string) => {
    await page.goto('/');
    const faded = page.locator(`${section}[data-faded]`);
    await expect(faded).toHaveCount(1);
    await expect(faded.locator('[data-fade]').first()).toHaveCSS('opacity', '0');
};

/** Puts the content's leading or trailing edge a distance inside the viewport. */
const scrollInside = (page: Page, section: string, edge: 'top' | 'bottom', distance: number) =>
    page.locator(section).evaluate(
        async (element, [side, inset]) => {
            const items = [...element.querySelectorAll<HTMLElement>('[data-fade]')];
            const { top, bottom } = element.getBoundingClientRect();
            const by = side === 'bottom' ? top - innerHeight + inset : bottom - inset;
            scrollTo({ top: scrollY + by, behavior: 'instant' });

            const frames: Frame[] = [];
            const start = performance.now();
            const moving = () => items.some((item) => item.getAnimations().length);
            while (performance.now() < start + 150 || moving()) {
                await new Promise(requestAnimationFrame);
                frames.push({
                    opacities: items.map((item) => Number(getComputedStyle(item).opacity)),
                    shifts: items.map(
                        (item) => parseFloat(getComputedStyle(item).translate.split(' ')[1]) || 0
                    ),
                });
            }
            return frames;
        },
        [edge, distance] as const
    );

const expectAll = (frames: Frame[], opacity: number) =>
    expect(new Set(frames.at(-1)!.opacities)).toEqual(new Set([opacity]));

for (const [name, section] of Object.entries(SECTIONS)) {
    test(`${name} fades as a whole from its heading`, async ({ page }) => {
        await open(page, section);
        expectAll(await scrollInside(page, section, 'bottom', THRESHOLD - 10), 0);
        expectAll(await scrollInside(page, section, 'bottom', THRESHOLD + 40), 1);
        expectAll(await scrollInside(page, section, 'bottom', THRESHOLD - 10), 0);
    });

    test(`${name} rises as it fades in`, async ({ page }) => {
        await open(page, section);
        const frames = await scrollInside(page, section, 'bottom', THRESHOLD + 40);
        frames[0].shifts.forEach((_, i) => {
            const shifts = frames.map((frame) => frame.shifts[i]);
            expect(shifts[0]).toBeGreaterThan(0);
            expect(shifts).toEqual([...shifts].sort((a, b) => b - a));
            expect(shifts.at(-1)).toBe(0);
        });
    });
}

/** How long each item waits, read from its transition as the section starts to fade in. */
const fadeDelays = async (page: Page, section: string) => {
    await open(page, section);
    return page.locator(section).evaluate(async (element, inset) => {
        const { top } = element.getBoundingClientRect();
        scrollTo({ top: scrollY + top - innerHeight + inset, behavior: 'instant' });
        while (element.hasAttribute('data-faded')) await new Promise(requestAnimationFrame);
        return [...element.querySelectorAll('[data-fade]')].map((item) => {
            const fade = item
                .getAnimations()
                .find((a) => (a as CSSTransition).transitionProperty === 'opacity')!;
            return fade.effect!.getTiming().delay!;
        });
    }, THRESHOLD + 40);
};

test('modules fade in heading first, then cards in reading order', async ({ page }) => {
    const delays = await fadeDelays(page, SECTIONS.modules);
    expect(delays).toHaveLength(9);
    expect(delays).toEqual([...new Set(delays)].sort((a, b) => a - b));
});

test('showcase fades in heading first, then clips from the centre out', async ({ page }) => {
    const [heading, left, centre, right, farRight, hidden, farLeft, control] = await fadeDelays(
        page,
        SECTIONS.showcase
    );
    expect(centre).toBeGreaterThan(heading);
    expect(control).toBe(centre);
    expect(left).toBeGreaterThan(centre);
    expect(right).toBe(left);
    expect(farRight).toBeGreaterThan(right);
    expect(farLeft).toBe(farRight);
    expect(hidden).toBeGreaterThan(farRight);
});

test('showcase fades out once it has nearly left through the top', async ({ page }) => {
    await open(page, SECTIONS.showcase);
    expectAll(await scrollInside(page, SECTIONS.showcase, 'top', THRESHOLD + 10), 1);
    expectAll(await scrollInside(page, SECTIONS.showcase, 'top', THRESHOLD - 10), 0);
});

test('content stays visible under reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-faded]')).toHaveCount(2);
    for (const item of await page.locator('[data-fade]').all()) {
        await expect(item).toHaveCSS('opacity', '1');
        await expect(item).toHaveCSS('translate', 'none');
    }
});

for (const viewport of [
    { width: 1920, height: 1080 },
    { width: 360, height: 740 },
    { width: 1440, height: 2560 },
]) {
    test(`last tile is opaque at the page end at ${viewport.width}px`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.goto('/');
        await page.evaluate(() =>
            scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })
        );
        await expect(page.getByRole('link', { name: 'All modules' })).toHaveCSS('opacity', '1');
    });
}
