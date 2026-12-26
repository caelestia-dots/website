import { expect, test, type Page } from '@playwright/test';

/** Follows a link, then reads where the next page grows from and how the layers stack. */
const followLink = (page: Page, link: string, scroll = 0) =>
    page.evaluate(
        async ([selector, top]) => {
            const element = document.querySelector<HTMLElement>(selector)!;
            const { x, y, width, height } = element.getBoundingClientRect();
            const start = document.startViewTransition.bind(document);
            const transition = new Promise<ViewTransition>((resolve) => {
                document.startViewTransition = (...args) => {
                    const started = start(...args);
                    resolve(started);
                    return started;
                };
            });
            element.click();
            await (
                await transition
            ).ready;
            await new Promise(requestAnimationFrame);
            scrollTo({ top, behavior: 'instant' });
            await new Promise(requestAnimationFrame);
            await new Promise(requestAnimationFrame);

            const clips = document
                .getAnimations()
                .map(({ effect }) => effect as KeyframeEffect)
                .filter(({ pseudoElement }) => pseudoElement?.startsWith('::view-transition-new'))
                .flatMap((effect) => effect.getKeyframes().map(({ clipPath }) => String(clipPath)))
                .filter((clip) => clip.startsWith('path'));
            const stacking = (name: string) =>
                getComputedStyle(document.documentElement, `::view-transition-group(${name})`)
                    .zIndex;
            return {
                clips: clips.length,
                from: clips[0]
                    ?.match(/-?[\d.]+/g)!
                    .slice(0, 2)
                    .map(Number),
                link: [x + width / 2, y + height / 2],
                scrolled: scrollY,
                header: stacking('site-header'),
                bar: stacking('docs-bar'),
            };
        },
        [link, scroll] as const
    );

const settled = (page: Page) => expect(page.locator(':root:active-view-transition')).toHaveCount(0);

test('home and docs grow out of the link that leads to them', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const link of ['header a[href="/docs"]', 'header a[href="/"]', 'main a[href="/docs"]']) {
        const followed = await followLink(page, link);
        expect(followed.clips, link).toBeGreaterThan(2);
        expect(Math.abs(followed.from[0] - followed.link[0]), link).toBeLessThan(1);
        expect(Math.abs(followed.from[1] - followed.link[1]), link).toBeLessThan(1);
        expect(followed.header, link).toBe('10');
        await settled(page);
    }
});

test('the reveal stays in place while the page scrolls', async ({ page }) => {
    await page.goto('/docs', { waitUntil: 'networkidle' });
    for (const link of ['header a[href="/"]', 'header a[href="/docs/getting-started/install"]']) {
        const { from, link: centre, scrolled } = await followLink(page, link, 400);
        expect(scrolled, link).toBe(400);
        expect(Math.abs(from[0] - centre[0]), link).toBeLessThan(1);
        expect(Math.abs(from[1] - scrolled - centre[1]), link).toBeLessThan(1);
        await settled(page);
        await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    }
});

test('the docs bar stays above the page on phones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const { bar } = await followLink(page, 'header a[href="/docs/getting-started/install"]');
    expect(bar).toBe('10');
});

test('pages swap without motion when it is reduced', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    expect((await followLink(page, 'header a[href="/docs"]')).clips).toBe(0);
    await settled(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Documentation');
});

test('the hero is drawn before the reveal starts', async ({ page }) => {
    await page.goto('/docs/getting-started/install', { waitUntil: 'networkidle' });
    await page.evaluate(() => scrollTo(0, 600));
    const drawn = await page.evaluate(async () => {
        const start = document.startViewTransition.bind(document);
        const ready = new Promise<boolean[]>((resolve) => {
            document.startViewTransition = (...args) => {
                const transition = start(...args);
                transition.updateCallbackDone.then(() => {
                    const hero = document.querySelector<HTMLCanvasElement>(
                        '[data-testid="hero-artwork"]'
                    )!;
                    const { data } = hero
                        .getContext('2d')!
                        .getImageData(0, 0, hero.width, hero.height);
                    resolve([
                        data.some((value) => value > 0),
                        document.querySelector('#hero')!.hasAttribute('data-blob-ready'),
                    ]);
                });
                return transition;
            };
        });
        document.querySelector<HTMLElement>('header a[href="/"]')!.click();
        return ready;
    });
    expect(drawn).toEqual([true, true]);
});
