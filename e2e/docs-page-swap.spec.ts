import { expect, test, type Page } from '@playwright/test';

/** Swaps docs pages, then reads how the new page starts out and what is left of the old one. */
const swapDocs = (page: Page, swap: string, target: string) =>
    page.evaluate(
        async ([swap, target]) => {
            let transitions = 0;
            const start = document.startViewTransition.bind(document);
            document.startViewTransition = (...args) => {
                transitions += 1;
                return start(...args);
            };
            const live = 'main [data-direction] :is(article, h1)';
            const before = location.pathname;
            const old = document.querySelector('main [data-swap] h1');
            if (swap === 'back') history.back();
            else document.querySelector<HTMLElement>(swap)!.click();
            while (location.pathname === before || old!.isConnected)
                await new Promise(requestAnimationFrame);
            const part = document.querySelector(live)!.closest('[data-swap]')!;
            const { opacity, translate } = getComputedStyle(part);
            const link = document.querySelector(target)!;
            const { x, y, width, height } = link.getBoundingClientRect();
            const hit = document.elementFromPoint(x + width / 2, y + height / 2);
            const leaving = [...document.querySelectorAll('main [inert] h1')];
            return {
                transitions,
                opacity: Number(opacity),
                offset: translate === 'none' ? 0 : parseFloat(translate.split(' ')[1]),
                clickable: link.contains(hit),
                leaving: leaving.map((title) => title.textContent),
            };
        },
        [swap, target]
    );

const INSTALL = '/docs/getting-started/install';
const UPDATING_PAGE = '/docs/getting-started/updating';
const UPDATING = 'main nav a[href="/docs/getting-started/updating"]';

test('docs pages slide along the order of the sidebar and stay usable', async ({ page }) => {
    await page.goto('/docs');
    for (const [swap, target, direction, old] of [
        [`main a[href="${INSTALL}"]`, UPDATING, 1, 'Documentation'],
        [UPDATING, UPDATING, 1, 'Installation'],
        ['back', UPDATING, -1, 'Updating'],
        ['header a[href="/docs"]', `main a[href="${INSTALL}"]`, -1, 'Installation'],
    ] as const) {
        const swapped = await swapDocs(page, swap, target);
        expect(swapped.transitions, swap).toBe(0);
        expect(swapped.opacity, swap).toBeLessThan(1);
        expect(Math.sign(swapped.offset), swap).toBe(direction);
        expect(swapped.clickable, swap).toBe(true);
        expect(swapped.leaving, swap).toEqual([old]);
        await expect(page.locator('main [inert] > *')).toHaveCount(0);
        await expect(page.locator('main [data-swap]').first()).toHaveCSS('opacity', '1');
    }
});

test('links in the text of a docs page swap it too', async ({ page }) => {
    await page.goto('/docs/modules/taskbar');
    const launcher = 'main article a[href="/docs/modules/launcher"]';
    const { opacity, leaving } = await swapDocs(page, launcher, UPDATING);
    expect(opacity).toBeLessThan(1);
    expect(leaving).toEqual(['Taskbar']);
});

test('links to a heading of another docs page glide to it', async ({ page }) => {
    const heading = '/docs/modules/osd-session#session';
    const headingTop = () =>
        page.locator('#session').evaluate((title) => title.getBoundingClientRect().top);
    await page.goto(heading);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    const expected = await headingTop();

    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
        await page.emulateMedia({ reducedMotion });
        await page.goto('/docs/modules/taskbar');
        await glideOf(page, `main article a[href="${heading}"]`);
        expect(Math.abs((await headingTop()) - expected), reducedMotion).toBeLessThan(2);
    }
});

test('the first docs page does not animate in', async ({ page }) => {
    await page.addInitScript(() => {
        document.addEventListener('transitionrun', ({ target }) => {
            if ((target as Element).matches('[data-swap]')) document.title = 'animated';
        });
    });
    await page.goto(INSTALL);
    await page.waitForTimeout(300);
    await expect(page).not.toHaveTitle('animated');
});

test('docs pages swap without motion when it is reduced', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/docs');
    const { opacity, offset } = await swapDocs(page, `main a[href="${INSTALL}"]`, UPDATING);
    expect(opacity).toBe(1);
    expect(offset).toBe(0);
    await expect(page.locator('main [inert] > *')).toHaveCount(0);
});

/** Follows a sidebar link, or goes back, and samples the scroll and the footer's top each frame. */
const glideOf = (page: Page, swap: string) =>
    page.evaluate(async (swap) => {
        const read = () => ({
            scroll: scrollY,
            footer: document.querySelector('footer')!.getBoundingClientRect().top,
        });
        const before = location.pathname;
        const seen = [read()];
        if (swap === 'back') history.back();
        else document.querySelector<HTMLElement>(swap)!.click();
        while (location.pathname === before) await new Promise(requestAnimationFrame);
        const end = performance.now() + 800;
        while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            seen.push(read());
        }
        return seen;
    }, swap);

const between = (values: number[]) => {
    const [first, last] = [values[0], values.at(-1)!];
    const [low, high] = [Math.min(first, last) + 5, Math.max(first, last) - 5];
    return values.filter((value) => value > low && value < high).length;
};

test('the scroll glides between docs pages, there and back', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => scrollTo(0, 700));
    const there = (await glideOf(page, UPDATING)).map(({ scroll }) => scroll);
    expect([there[0], there.at(-1)]).toEqual([700, 0]);
    expect(between(there)).toBeGreaterThan(3);
    const back = (await glideOf(page, 'back')).map(({ scroll }) => scroll);
    expect(back.at(-1)).toBe(700);
    expect(between(back)).toBeGreaterThan(3);
});

test('the sidebar stays pinned while the scroll glides', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => scrollTo(0, 700));
    const tops = await page.evaluate(async (link) => {
        const sidebar = document.querySelector('main nav')!;
        document.querySelector<HTMLElement>(link)!.click();
        const seen: number[] = [];
        const end = performance.now() + 800;
        while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            seen.push(sidebar.getBoundingClientRect().top);
        }
        return seen;
    }, UPDATING);
    expect(Math.min(...tops)).toBeGreaterThanOrEqual(99);
    expect(tops.at(-1)).toBe(148);
});

test('the footer glides in and out as the height of the page changes', async ({ page }) => {
    await page.goto(INSTALL);
    const enters = (await glideOf(page, UPDATING)).map(({ footer }) => footer);
    expect(enters.at(-1)).toBeLessThan(1080);
    expect(enters.filter((top) => top < 1075 && top > enters.at(-1)! + 5).length).toBeGreaterThan(
        3
    );
    const leaves = (await glideOf(page, 'back')).map(({ footer }) => footer);
    expect(leaves.at(-1)).toBeGreaterThan(1080);
    expect(leaves.filter((top) => top < 1075 && top > leaves[0] + 5).length).toBeGreaterThan(3);
});

test('the content of the footer fades as it glides in and out', async ({ page }) => {
    await page.goto(INSTALL);
    const fade = (swap: string) =>
        page.evaluate(async (swap) => {
            const content = document.querySelector('footer > :last-child')!;
            if (swap === 'back') history.back();
            else document.querySelector<HTMLElement>(swap)!.click();
            while (!content.getAnimations().length) await new Promise(requestAnimationFrame);
            const seen: number[] = [];
            while (content.getAnimations().length) {
                seen.push(Number(getComputedStyle(content).opacity));
                await new Promise(requestAnimationFrame);
            }
            return { seen, end: getComputedStyle(content).opacity };
        }, swap);
    const rises = (values: number[]) => values.every((v, i) => !i || v >= values[i - 1]);

    const enters = await fade(UPDATING);
    expect(enters.seen[0]).toBeLessThan(0.5);
    expect(rises(enters.seen)).toBe(true);
    expect(enters.end).toBe('1');
    const leaves = await fade('back');
    expect(leaves.seen[0]).toBeGreaterThan(0.5);
    expect(rises(leaves.seen.reverse())).toBe(true);
    expect(leaves.seen[0]).toBe(0);
    expect(leaves.end).toBe('1');
});

test('scrolling takes over from the glide', async ({ page }) => {
    await page.goto(UPDATING_PAGE);
    await page.evaluate(() => {
        const link = document.querySelector<HTMLElement>('main nav a[href$="/install"]')!;
        link.click();
    });
    await page.waitForURL(INSTALL);
    await page.mouse.move(900, 600);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(300);
    expect(await page.locator('main').evaluate((main) => main.getAnimations().length)).toBe(0);
});

test('the old page fades out where it was', async ({ page }) => {
    // Entering through home loads the styles of the sidebar last.
    await page.goto('/');
    await page.locator('header a[href="/docs"]').click();
    await page.getByRole('main').getByRole('link', { name: 'Installation', exact: true }).click();
    await expect(page.locator('main article')).toHaveCSS('opacity', '1');
    await expect(page.locator('main [inert] > *')).toHaveCount(0);
    const { before, leaving } = await page.evaluate(async () => {
        const read = (selector: string) =>
            [...document.querySelectorAll(selector)].map((part) => {
                const { left, top } = part.getBoundingClientRect();
                return [Math.round(left), Math.round(top)];
            });
        const before = read('main [data-swap]');
        document.querySelector<HTMLElement>('header a[href="/docs"]')!.click();
        while (!document.querySelector('main [inert] > *'))
            await new Promise(requestAnimationFrame);
        return { before, leaving: read('main [inert] > *') };
    });
    expect(before).toHaveLength(3);
    expect(leaving).toEqual(before);
});

test('a hovered card keeps its look while the old page fades out', async ({ page }) => {
    await page.goto('/docs');
    const card = page
        .locator('main li')
        .filter({ has: page.locator('h2') })
        .first();
    await card.hover({ position: { x: 10, y: 100 } });
    await expect
        .poll(() =>
            card
                .getByTestId('card-shape')
                .evaluate(
                    (shape) =>
                        shape.getAnimations({ subtree: true }).length === 0 &&
                        getComputedStyle(shape, '::before').rotate
                )
        )
        .toBe('90deg');
    await expect
        .poll(() =>
            card
                .locator('a[aria-hidden]')
                .evaluate((cover) => getComputedStyle(cover, '::after').opacity)
        )
        .toBe('0.08');
    const looks = page.evaluate(async () => {
        const read = (root: string) => {
            const card = document.querySelector(`${root} li:has(h2)`)!;
            const { clipPath, rotate, translate } = getComputedStyle(
                card.querySelector('[data-testid="card-shape"]')!,
                '::before'
            );
            const { opacity } = getComputedStyle(card.querySelector('a[aria-hidden]')!, '::after');
            return { clipPath, rotate, translate, opacity };
        };
        const before = read('main');
        while (!document.querySelector('main [inert] li')) await new Promise(requestAnimationFrame);
        return [before, read('main [inert]')];
    });
    await page.mouse.down();
    await page.mouse.up();
    const [before, leaving] = await looks;
    expect(leaving).toEqual(before);
});
