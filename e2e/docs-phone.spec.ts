import { expect, test, type Page } from '@playwright/test';
import { FADE, GLIDE } from '../lib/docs/glide';
import { GROUPS } from '../lib/docs/groups';
import { pixels } from './pixels';

const INSTALL = '/docs/getting-started/install';
const UPDATING = '/docs/getting-started/updating';

test.use({ viewport: { width: 412, height: 917 } });

const bar = (page: Page) => page.locator('[data-docs-bar] button[aria-haspopup="dialog"]');
const next = (page: Page) => page.locator('[data-docs-bar]').getByRole('link', { name: /^Next/ });
const sheet = (page: Page) => page.getByRole('dialog', { name: 'Docs pages' });
const group = (page: Page, name: string) => sheet(page).getByRole('button', { name, exact: true });
const pageLinks = (page: Page) =>
    sheet(page).getByRole('link').and(page.locator('a[href^="/docs/"]'));

const openSheet = async (page: Page, path = INSTALL) => {
    await page.goto(path);
    await bar(page).click();
    await expect(sheet(page)).toBeVisible();
};

const settle = (page: Page) => page.waitForTimeout(700);

test('the bar names the current page and its place in the group', async ({ page }) => {
    await page.goto(INSTALL);
    await expect(bar(page)).toHaveText('Installation Getting started · 1 of 3');
    await expect(bar(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(sheet(page)).toBeHidden();
});

test('the bar stays at the bottom of the window', async ({ page }) => {
    await page.goto(INSTALL);
    const resting = await bar(page).boundingBox();
    expect(resting).toMatchObject({ x: 0, y: 853, width: 412, height: 64 });
    await page.evaluate(() => scrollTo(0, 900));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(900);
    expect(await bar(page).boundingBox()).toEqual(resting);
});

test('the hover layer and ripple cover the whole bar and its corners', async ({ page }) => {
    await page.goto(INSTALL);
    const sample = () =>
        pixels(page, [
            [1, 846],
            [410, 846],
            [6, 910],
            [405, 910],
            [206, 846],
        ]);
    const change = async (before: number[][]) =>
        (await sample()).map((colour, i) => Math.abs(colour[1] - before[i][1]));
    await settle(page);
    const resting = await sample();
    await page.mouse.move(200, 885);
    await page.waitForTimeout(400);
    const hovered = await sample();
    const hover = await change(resting);
    for (const difference of hover.slice(0, 4)) expect(difference).toBeGreaterThan(8);
    expect(hover[4]).toBe(0);
    await page.mouse.down();
    await settle(page);
    const press = await change(hovered);
    for (const difference of press.slice(0, 4)) expect(difference).toBeGreaterThan(8);
    expect(press[4]).toBe(0);
});

test('the bar does not cover the end of the footer', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect
        .poll(async () => {
            const footer = (await page.locator('footer').boundingBox())!;
            return Math.round(footer.y + footer.height);
        })
        .toBe(853);
});

test('the next button opens the next page and is left out on the last', async ({ page }) => {
    await page.goto(INSTALL);
    await next(page).click();
    await expect(page).toHaveURL('/docs/getting-started/first-steps');
    await expect(bar(page)).toHaveText('First steps Getting started · 2 of 3');
    await expect(sheet(page)).toBeHidden();
    await page.goto('/docs/help/contributing');
    await expect(bar(page)).toBeVisible();
    await expect(next(page)).toHaveCount(0);
});

for (const x of [30, 200, 320])
    test(`a tap on the bar at ${x}px opens the sheet`, async ({ page }) => {
        await page.goto(INSTALL);
        await page.mouse.click(x, 885);
        await expect(sheet(page)).toBeVisible();
    });

test('every page can be reached through the groups', async ({ page }) => {
    await openSheet(page);
    for (const { id, title, pages } of GROUPS) {
        await group(page, title).click();
        await expect(group(page, title)).toHaveAttribute('aria-pressed', 'true');
        await expect(sheet(page).getByRole('heading')).toHaveText(title);
        const hrefs = await pageLinks(page).evaluateAll((all) =>
            all.map((a) => a.getAttribute('href'))
        );
        expect(hrefs).toEqual(pages.map((name) => `/docs/${id}/${name}`));
    }
    await expect(page).toHaveURL(INSTALL);
});

test('the groups stay in place when the sheet changes height', async ({ page }) => {
    await openSheet(page);
    await settle(page);
    const resting = await group(page, 'Help').boundingBox();
    const height = (await sheet(page).boundingBox())!.height;
    await group(page, 'Help').click();
    expect(await group(page, 'Help').boundingBox()).toEqual(resting);
    await settle(page);
    expect(await group(page, 'Help').boundingBox()).toEqual(resting);
    expect((await sheet(page).boundingBox())!.height).toBeLessThan(height);
});

test('every group icon is in the icon font and fills when selected', async ({ page }) => {
    await openSheet(page);
    await page.evaluate(() => document.fonts.ready);
    for (const { title, icon } of GROUPS) {
        const glyph = group(page, title).getByText(icon, { exact: true });
        expect(await glyph.evaluate((element) => element.scrollWidth)).toBe(24);
    }
    const glyph = group(page, 'Help').getByText('help', { exact: true });
    await expect(glyph).toHaveCSS('font-variation-settings', '"FILL" 0');
    await group(page, 'Help').click();
    const [duration, middle] = await glyph.evaluate((element) => {
        const [animation] = element.getAnimations();
        animation.pause();
        animation.currentTime = 40;
        return [
            animation.effect!.getTiming().duration,
            parseFloat(getComputedStyle(element).fontVariationSettings.split(' ')[1]),
        ];
    });
    expect(duration).toBe(200);
    expect(middle).toBeGreaterThan(0.1);
    expect(middle).toBeLessThan(0.9);
});

test('a group reacts across its whole tab but only inside its pill', async ({ page }) => {
    await openSheet(page);
    await settle(page);
    const tab = group(page, 'Help');
    const pill = tab.locator('span').first();
    const ripple = tab.locator('[data-ripple]');
    const layer = () => pill.evaluate((element) => getComputedStyle(element, '::after').opacity);
    const { x, y, width, height } = (await tab.boundingBox())!;
    expect(await ripple.boundingBox()).toEqual(await pill.boundingBox());
    expect(await layer()).toBe('0');

    const start = async (pointX: number, pointY: number) => {
        await page.mouse.move(pointX, pointY);
        await expect.poll(layer).toBe('0.08');
        await page.mouse.down();
        await expect(ripple).toHaveCSS('opacity', '0.1');
        const point = await ripple.evaluate((element) =>
            ['--x', '--y'].map((name) => parseFloat(element.style.getPropertyValue(name)))
        );
        await page.mouse.up();
        return point;
    };
    const [belowX, belowY] = await start(x + width / 2, y + height - 2);
    expect(belowX).toBeCloseTo(28, 0);
    expect(belowY).toBeCloseTo(32, 0);

    const [cornerX, cornerY] = await start(x + 1, y + height - 2);
    expect(Math.hypot(cornerX - 16, cornerY - 16)).toBeCloseTo(16, 1);
    expect(cornerX).toBeLessThan(16);
    expect(cornerY).toBeGreaterThan(16);

    const [insideX, insideY] = await start(x + width / 2 + 10, y + 12);
    expect(insideX).toBeCloseTo(38, 0);
    expect(insideY).toBeCloseTo(12, 0);
});

test('the sheet opens on the current group again', async ({ page }) => {
    await openSheet(page);
    await group(page, 'Configuring').click();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await bar(page).click();
    await expect(group(page, 'Getting started')).toHaveAttribute('aria-pressed', 'true');
});

test('choosing a page in another group opens it', async ({ page }) => {
    await openSheet(page);
    await group(page, 'Configuring').click();
    await sheet(page).getByRole('link', { name: 'CLI' }).click();
    await expect(page).toHaveURL('/docs/configuring/cli');
    await expect(sheet(page)).toBeHidden();
    await expect(bar(page)).toHaveText('CLI Configuring · 2 of 5');
});

for (const [name, selector] of [
    ['icon', '[data-shape]:not(:empty)'],
    ['backdrop', '[data-shape]:empty'],
])
    test(`the ${name} shape morphs between groups`, async ({ page }) => {
        await openSheet(page);
        await settle(page);
        const shape = sheet(page).locator(selector);
        const outline = () =>
            shape.evaluate((element) => getComputedStyle(element, '::before').clipPath);
        const outlines = new Set<string>();
        for (const { title } of [...GROUPS].reverse()) {
            const before = await outline();
            await group(page, title).click();
            const middle = await shape.evaluate((element) => {
                const morph = element
                    .getAnimations({ subtree: true })
                    .find((a) => (a as CSSTransition).transitionProperty === 'clip-path')!;
                morph.pause();
                morph.currentTime = 60;
                const { clipPath } = getComputedStyle(element, '::before');
                morph.finish();
                return clipPath;
            });
            const after = await outline();
            for (const value of [before, middle, after]) expect(value).toMatch(/^polygon/);
            expect(new Set([before, middle, after]).size).toBe(3);
            outlines.add(after);
        }
        expect(outlines.size).toBe(GROUPS.length);
    });

test('the old and new groups crossfade while the sheet changes height', async ({ page }) => {
    await openSheet(page);
    await settle(page);
    const [start, middle] = await sheet(page).evaluate((dialog) => {
        const body = dialog.querySelector('nav')!.parentElement!;
        const top = () => body.getBoundingClientRect().top;
        const before = top();
        dialog.querySelector<HTMLElement>('button[aria-label="Help"]')!.click();
        const content = [...dialog.querySelectorAll('h2, nav')];
        [body, ...content]
            .flatMap((element) => element.getAnimations())
            .filter(({ timeline }) => timeline === document.timeline)
            .forEach((animation) => {
                animation.pause();
                animation.currentTime = 60;
            });
        const styles = content.map((element) => getComputedStyle(element));
        return [
            { top: before },
            {
                top: top(),
                opacity: styles.map(({ opacity }) => Number(opacity)),
                translate: styles.map(({ translate }) => translate),
            },
        ];
    });
    expect(middle.top).toBeGreaterThan(start.top + 20);
    const [title, list, oldTitle, oldList] = middle.opacity!;
    expect(title).toBeGreaterThan(0);
    expect(title).toBeLessThan(1);
    expect(list).toBeCloseTo(title);
    expect(oldTitle).toBeCloseTo(1 - title);
    expect(oldList).toBeCloseTo(1 - title);
    expect(new Set(middle.translate)).toEqual(new Set(['none']));
});

test('the old group fades out where it was', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 480 });
    await openSheet(page);
    await group(page, 'Modules').click();
    await settle(page);
    const [old, copy, count] = await sheet(page).evaluate((dialog) => {
        const read = (nav: Element) => {
            const { x, y, width, height } = nav.getBoundingClientRect();
            return [x, y, width, height, nav.scrollTop].map(Math.round);
        };
        const nav = dialog.querySelector('nav')!;
        nav.scrollTop = 60;
        const before = read(nav);
        dialog.querySelector<HTMLElement>('button[aria-label="Help"]')!.click();
        const copies = dialog.querySelectorAll('[inert] > *');
        return [before, read(copies[1]), copies.length];
    });
    expect(copy).toEqual(old);
    expect((old as number[])[4]).toBe(60);
    expect(count).toBe(2);
    await expect(sheet(page).locator('[inert] > *')).toHaveCount(0);
});

test('the backdrop shape is whole and does not jump between groups', async ({ page }) => {
    await openSheet(page);
    await settle(page);
    for (const { title } of [...GROUPS].reverse()) {
        const [before, after] = await sheet(page).evaluate((dialog, label) => {
            const shape = dialog.querySelector('[data-shape]:empty')!;
            const top = () => shape.getBoundingClientRect().top;
            const start = top();
            dialog.querySelector<HTMLElement>(`button[aria-label="${label}"]`)!.click();
            return [start, top()];
        }, title);
        expect(after).toBeCloseTo(before, 0);
        await settle(page);
        const shape = (await sheet(page).locator('[data-shape]:empty').boundingBox())!;
        const frame = (await sheet(page).boundingBox())!;
        const groups = (await sheet(page).getByRole('group').boundingBox())!;
        expect(shape.y).toBeGreaterThanOrEqual(frame.y);
        expect(shape.y + shape.height).toBeLessThanOrEqual(groups.y);
    }
});

test('groups change at once with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSheet(page);
    const copies = await sheet(page).evaluate((dialog) => {
        dialog.querySelector<HTMLElement>('button[aria-label="Help"]')!.click();
        return dialog.querySelectorAll('[inert] > *').length;
    });
    expect(copies).toBe(0);
    await expect(sheet(page).getByRole('heading')).toHaveText('Help');
    await expect(sheet(page).getByRole('heading')).toHaveCSS('opacity', '1');
});

test('the title and position animate when the page changes', async ({ page }) => {
    await page.goto(INSTALL);
    await expect(bar(page).locator('[data-before]')).toHaveCount(0);
    await next(page).click();
    await expect(bar(page)).toHaveText('First steps Getting started · 2 of 3');
    const lines = bar(page).locator('[data-before]');
    await expect(lines).toHaveCount(2);
    await expect(lines.nth(0)).toHaveAttribute('data-before', 'Installation');
    await expect(lines.nth(1)).toHaveAttribute('data-before', 'Getting started · 1 of 3');
    const read = () =>
        lines.evaluateAll((all) =>
            all.map((line) => [
                getComputedStyle(line, '::before').opacity,
                getComputedStyle(line.firstElementChild!).opacity,
            ])
        );
    await expect.poll(read).toEqual([
        ['0', '1'],
        ['0', '1'],
    ]);
});

test('the next button fades with the last page', async ({ page }) => {
    await page.goto('/docs/help/faq');
    const button = page.locator('[data-docs-bar] a').last();
    const middle = () =>
        button.evaluate((element) => {
            const fade = element
                .getAnimations()
                .find((a) => (a as CSSTransition).transitionProperty === 'opacity')!;
            fade.pause();
            fade.currentTime = 40;
            const { opacity } = getComputedStyle(element);
            fade.finish();
            return Number(opacity);
        });
    await next(page).click();
    await expect(button).toHaveAttribute('inert');
    const leaving = await middle();
    expect(leaving).toBeGreaterThan(0);
    expect(leaving).toBeLessThan(1);
    await expect(button).toBeHidden();
    await page.mouse.click(364, 885);
    await expect(sheet(page)).toBeVisible();
    await sheet(page).getByRole('link', { name: 'FAQ' }).click();
    await expect(button).not.toHaveAttribute('inert');
    const entering = await middle();
    expect(entering).toBeGreaterThan(0);
    expect(entering).toBeLessThan(1);
    await expect(next(page)).toBeVisible();
});

test('the title comes from below going forward and from above going back', async ({ page }) => {
    await page.goto(INSTALL);
    const start = (title: string) =>
        bar(page)
            .getByText(title, { exact: true })
            .evaluate((text) => {
                const [animation] = text.getAnimations();
                animation.pause();
                animation.currentTime = 0;
                return getComputedStyle(text).translate;
            });
    await next(page).click();
    await expect(bar(page)).toContainText('First steps');
    expect(await start('First steps')).toBe('0px 8px');
    await page.goBack();
    await expect(bar(page)).toContainText('Installation');
    expect(await start('Installation')).toBe('0px -8px');
});

test('the old title is left out with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(INSTALL);
    await next(page).click();
    const line = bar(page).locator('[data-before]').first();
    await expect(line).toHaveText('First steps');
    expect(await line.evaluate((e) => getComputedStyle(e, '::before').content)).toBe('none');
});

test('a long group can be scrolled to its last page', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await openSheet(page);
    await group(page, 'Modules').click();
    await sheet(page).getByRole('link', { name: 'Background' }).click();
    await expect(page).toHaveURL('/docs/modules/background');
});

test('Escape closes the sheet and returns focus to the bar', async ({ page }) => {
    await openSheet(page);
    await expect(sheet(page).getByRole('link', { name: 'Installation' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    await expect(bar(page)).toBeFocused();
});

for (const [where, y] of [
    ['page', 300],
    ['nav', 38],
] as const)
    test(`a tap on the ${where} closes the sheet`, async ({ page }) => {
        await openSheet(page);
        await page.mouse.click(244, y);
        await expect(sheet(page)).toBeHidden();
        await expect(page).toHaveURL(INSTALL);
    });

test('choosing the current page closes the sheet', async ({ page }) => {
    await openSheet(page);
    await sheet(page).getByRole('link', { name: 'Installation', exact: true }).click();
    await expect(sheet(page)).toBeHidden();
});

test('moving focus into the page closes the sheet', async ({ page }) => {
    await openSheet(page);
    await page.getByRole('main').getByRole('link').first().focus();
    await expect(sheet(page)).toBeHidden();
});

test('widening the window closes the sheet and frees the page', async ({ page }) => {
    await openSheet(page);
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(sheet(page)).toBeHidden();
    await expect(bar(page)).toBeHidden();
    await page.mouse.move(700, 500);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test('the page behind the sheet does not scroll', async ({ page }) => {
    await openSheet(page);
    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('the sheet scrolls in a short window', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 420 });
    await openSheet(page);
    await settle(page);
    expect((await sheet(page).boundingBox())!.y).toBeGreaterThanOrEqual(100);
    await sheet(page).getByRole('link', { name: 'Updating' }).click();
    await expect(page).toHaveURL(UPDATING);
});

test.describe('with touch', () => {
    test.use({ hasTouch: true });

    test('a tap beside the sheet does not reach the link under it', async ({ page }) => {
        await page.goto(UPDATING);
        const link = page.getByRole('main').getByRole('link', { name: /^Next/ });
        const { y, height } = (await link.boundingBox())!;
        await bar(page).click();
        await expect(sheet(page)).toBeVisible();
        await settle(page);
        expect(y + height / 2).toBeLessThan((await sheet(page).boundingBox())!.y);
        await page.touchscreen.tap(200, y + height / 2);
        await expect(sheet(page)).toBeHidden();
        await page.waitForTimeout(500);
        await expect(page).toHaveURL(UPDATING);
    });
});

test('the sheet lists the sections of the current page only', async ({ page }) => {
    await openSheet(page);
    const sections = sheet(page).locator('a[href^="#"]');
    await expect(sections).toHaveText(['Arch Linux', 'NixOS']);
    await sections.nth(1).click();
    await expect(sheet(page)).toBeHidden();
    const heading = page.getByRole('heading', { name: 'NixOS' });
    await expect(heading).toBeInViewport();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(76);
    await bar(page).click();
    await expect(sheet(page).locator('[aria-current="location"]')).toHaveText(['NixOS']);
    await group(page, 'Configuring').click();
    await expect(sections).toHaveCount(0);
});

test('going back closes the sheet', async ({ page }) => {
    await page.goto(INSTALL);
    await next(page).click();
    await expect(page).toHaveURL('/docs/getting-started/first-steps');
    await bar(page).click();
    await expect(sheet(page)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(INSTALL);
    await expect(sheet(page)).toBeHidden();
});

test('the inverted corners join the sheet to the window edges', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openSheet(page);
    await settle(page);
    const { y } = (await sheet(page).boundingBox())!;
    const [left, middle, right, inside] = await pixels(page, [
        [1, y - 8],
        [206, y - 8],
        [410, y - 8],
        [206, y + 4],
    ]);
    expect(left).toEqual(inside);
    expect(right).toEqual(inside);
    expect(middle[0]).toBeLessThan(inside[0] - 50);
});

for (const width of [899, 640, 360])
    test(`the nav fits at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(INSTALL);
        const right = async (locator: ReturnType<Page['locator']>) => {
            const box = (await locator.boundingBox())!;
            return box.x + box.width;
        };
        const nav = page.getByRole('navigation', { name: 'Main', exact: true });
        const logo = nav.getByRole('link', { name: 'Caelestia' });
        const install = nav.getByRole('link', { name: 'Install' });
        expect(await right(logo)).toBeLessThanOrEqual((await install.boundingBox())!.x);
        const last = nav.getByRole('link').filter({ visible: true }).last();
        expect(await right(last)).toBeLessThanOrEqual(
            (await page.getByRole('button', { name: 'Colour scheme' }).boundingBox())!.x
        );
    });

test('there is no bar on the home page', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Caelestia' }).first()).toBeVisible();
    await expect(bar(page)).toHaveCount(0);
});

test('the bar is out of reach on the docs index', async ({ page }) => {
    await page.goto('/docs');
    await expect(bar(page)).not.toBeInViewport();
    await expect(page.locator('[data-docs-bar]')).toHaveAttribute('inert');
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const footer = (await page.locator('footer').boundingBox())!;
    expect(Math.round(footer.y + footer.height)).toBe(917);
});

test('the content of the bar fades as it slides', async ({ page }) => {
    await page.goto('/docs');
    const fades = () =>
        page.locator('[data-docs-bar]').evaluate((root) =>
            root
                .getAnimations({ subtree: true })
                .filter((a) => (a as CSSTransition).transitionProperty === 'opacity')
                .map((animation) => {
                    animation.pause();
                    animation.currentTime = 60;
                    const { target } = animation.effect as KeyframeEffect;
                    const { opacity } = getComputedStyle(target!);
                    animation.finish();
                    const { duration, easing } = animation.effect!.getTiming();
                    const between = Number(opacity) > 0 && Number(opacity) < 1;
                    return { duration, easing, between, end: getComputedStyle(target!).opacity };
                })
        );
    await page.getByRole('main').getByRole('link', { name: 'Taskbar' }).click();
    await expect(page.locator('[data-docs-bar]')).not.toHaveAttribute('inert');
    const shown = { ...FADE, between: true, end: '1' };
    expect(await fades()).toEqual([shown, shown]);
    await page.goBack();
    await expect(page.locator('[data-docs-bar]')).toHaveAttribute('inert');
    const hidden = { ...FADE, between: true, end: '0' };
    expect(await fades()).toEqual([hidden, hidden]);
});

test('the bar slides in from the docs index and back out', async ({ page }) => {
    await page.goto('/docs');
    const slide = page.locator('[data-docs-bar] > div').last();
    const middle = async () => {
        const top = await slide.evaluate((element, GLIDE) => {
            const animation = element
                .getAnimations()
                .find((a) => (a as CSSTransition).transitionProperty === 'transform')!;
            const { duration, easing } = animation.effect!.getTiming();
            if (duration !== GLIDE.duration || easing !== GLIDE.easing) return NaN;
            animation.pause();
            animation.currentTime = 60;
            const { y } = element.querySelector('[aria-haspopup]')!.getBoundingClientRect();
            animation.finish();
            return y;
        }, GLIDE);
        expect(top).toBeGreaterThan(853);
        expect(top).toBeLessThan(957);
    };
    await page.getByRole('main').getByRole('link', { name: 'Taskbar' }).click();
    await expect(bar(page)).toHaveText('Taskbar Modules · 1 of 10');
    await middle();
    await expect(bar(page).locator('[data-before]')).toHaveCount(0);
    expect((await bar(page).boundingBox())!.y).toBe(853);
    await page.goBack();
    await expect(page.locator('[data-docs-bar]')).toHaveAttribute('inert');
    await middle();
    await expect(bar(page)).toHaveText('Taskbar Modules · 1 of 10');
    await expect(bar(page)).not.toBeInViewport();
});

test('the sheet slides back into the bar', async ({ page }) => {
    await openSheet(page);
    await settle(page);
    const open = (await sheet(page).boundingBox())!.y;
    await page.evaluate(() => {
        const dialog = document.querySelector('[role="dialog"]')!;
        const seen: number[] = [];
        Object.assign(window, { seen });
        const sample = () => {
            if (getComputedStyle(dialog).visibility === 'visible')
                seen.push(dialog.getBoundingClientRect().y);
            requestAnimationFrame(sample);
        };
        sample();
    });
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toBeHidden();
    const seen = await page.evaluate(() => (window as unknown as { seen: number[] }).seen);
    expect(seen.filter((y) => y > open + 5 && y < 848).length).toBeGreaterThan(2);
});
