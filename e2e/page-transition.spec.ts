import { expect, test, type Page } from '@playwright/test';

/**
 * Follows a link, then reads where the next page grows from and how the layers stack. With a point,
 * the link is clicked that far from its top left corner instead of followed from the keyboard.
 */
const followLink = (page: Page, link: string, scroll = 0, point?: [number, number]) =>
    page.evaluate(
        async ([selector, top, offset]) => {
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
            const [clientX, clientY] = offset ? [x + offset[0], y + offset[1]] : [0, 0];
            element.dispatchEvent(
                new MouseEvent('click', {
                    bubbles: true,
                    cancelable: true,
                    detail: offset ? 1 : 0,
                    clientX,
                    clientY,
                })
            );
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
                corner: [x, y],
                scrolled: scrollY,
                header: stacking('site-header'),
            };
        },
        [link, scroll, point] as const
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

test('a clicked link grows the next page from the pointer', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const link of ['header a[href="/docs"]', 'header a[href="/"]']) {
        const { from, corner } = await followLink(page, link, 0, [12, 7]);
        expect(Math.abs(from[0] - corner[0] - 12), link).toBeLessThan(1);
        expect(Math.abs(from[1] - corner[1] - 7), link).toBeLessThan(1);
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

test('the docs bar is revealed and covered with its page on phones', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const link of ['header a[href="/docs/getting-started/install"]', 'header a[href="/"]']) {
        expect((await followLink(page, link)).clips, link).toBeGreaterThan(2);
        const layers = await page.evaluate(() =>
            document
                .getAnimations()
                .map(({ effect }) => (effect as KeyframeEffect).pseudoElement ?? '')
                .filter((layer) => layer.startsWith('::view-transition-'))
        );
        expect(layers.join(), link).toContain('site-header');
        expect(layers.join(), link).not.toContain('docs-bar');
        await settled(page);
    }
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

test('going back and forward animates and restores the scroll', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
        const starts: number[] = [];
        Object.assign(window, { starts });
        const start = document.startViewTransition.bind(document);
        document.startViewTransition = (...args) => {
            const transition = start(...args);
            transition.ready.then(() => starts.push(scrollY));
            return transition;
        };
        scrollTo({ top: 1200, behavior: 'instant' });
    });
    const starts = () => page.evaluate(() => (window as unknown as { starts: number[] }).starts);
    const scroll = () => page.evaluate(() => scrollY);
    await page.evaluate(() =>
        document
            .querySelector<HTMLElement>('header a[href="/docs/getting-started/install"]')!
            .click()
    );
    await expect.poll(starts).toEqual([0]);
    await settled(page);
    await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));

    await page.evaluate(() => history.back());
    await expect.poll(starts).toEqual([0, 1200]);
    await settled(page);
    expect(await scroll()).toBe(1200);
    await expect(page.locator('#hero')).toHaveCount(1);

    await page.evaluate(() => history.forward());
    await expect.poll(starts).toEqual([0, 1200, 300]);
    await settled(page);
    expect(await scroll()).toBe(300);
});

test('going back and forward still works after a reload', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('header a[href="/docs"]').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Documentation');
    await settled(page);
    await page.reload({ waitUntil: 'networkidle' });
    await page.goBack();
    await expect(page.locator('#hero')).toHaveCount(1);
    await page.goForward();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Documentation');
    await settled(page);
});

test('going back twice in a row lands on the right page', async ({ page }) => {
    await page.goto('/docs', { waitUntil: 'networkidle' });
    await page.locator('header a[href="/"]').click();
    await expect(page.locator('#hero')).toHaveCount(1);
    await settled(page);
    await page.locator('header a[href="/docs/getting-started/install"]').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Installation');
    await settled(page);
    await page.evaluate(() => {
        history.back();
        setTimeout(() => history.back(), 50);
    });
    await expect(page).toHaveURL('/docs');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Documentation');
    await expect(page.locator('#hero')).toHaveCount(0);
    await settled(page);
});

test('going back shrinks into the link and going forward grows out of it', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
        const shapes: object[] = [];
        Object.assign(window, { shapes });
        const start = document.startViewTransition.bind(document);
        document.startViewTransition = (...args) => {
            const scrolled = scrollY;
            const transition = start(...args);
            transition.ready.then(async () => {
                await new Promise(requestAnimationFrame);
                const [shape] = document.getAnimations().flatMap(({ effect }) => {
                    const { pseudoElement } = effect as KeyframeEffect;
                    const clips = (effect as KeyframeEffect)
                        .getKeyframes()
                        .map(({ clipPath }) => String(clipPath));
                    if (!clips[0]?.startsWith('path')) return [];
                    const old = pseudoElement!.startsWith('::view-transition-old');
                    const smallest = old ? clips.at(-1)! : clips[0];
                    const [x, y] = smallest.match(/-?[\d.]+/g)!.map(Number);
                    const top = Math.round(y - (old ? scrolled : scrollY));
                    return [{ old, at: [Math.round(x), top] }];
                });
                shapes.push(shape);
            });
            return transition;
        };
    });
    const shapes = () =>
        page.evaluate(
            () => (window as unknown as { shapes: { old: boolean; at: number[] }[] }).shapes
        );
    const go = async (action: () => Promise<void>) => {
        const count = (await shapes()).length;
        await action();
        await expect.poll(async () => (await shapes()).length).toBe(count + 1);
        await settled(page);
    };
    const follow = (link: string) => () =>
        page.evaluate((selector) => document.querySelector<HTMLElement>(selector)!.click(), link);
    const back = () => page.evaluate(() => history.back());
    const forward = () => page.evaluate(() => history.forward());

    await go(follow('main a[href="/docs/getting-started/install"]'));
    await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
    await go(follow('header a[href="/"]'));
    await go(back);
    await go(back);
    await go(forward);
    await go(forward);

    const [{ at: button }, { at: logo }, ...replayed] = await shapes();
    expect(button).not.toEqual(logo);
    expect(replayed).toEqual([
        { old: true, at: logo },
        { old: true, at: button },
        { old: false, at: button },
        { old: false, at: logo },
    ]);
});
