import { expect, test, type Page } from '@playwright/test';
import { GROUPS } from '../lib/docs/groups';

const INSTALL = '/docs/getting-started/install';
const UPDATING = '/docs/getting-started/updating';
const CONTRIBUTING = '/docs/help/contributing';
const HREFS = GROUPS.flatMap(({ id, pages }) => pages.map((page) => `/docs/${id}/${page}`));

const sidebar = (page: Page) => page.getByRole('navigation', { name: 'Docs pages' });
const fold = (page: Page, name: string) => sidebar(page).getByRole('button', { name, exact: true });
const toc = (page: Page) => page.getByRole('navigation', { name: 'On this page' });
const next = (page: Page) => page.getByRole('main').getByRole('link', { name: /^Next/ });

const spaceOutHeadings = (page: Page) =>
    page.addStyleTag({ content: 'article h2 { margin-bottom: 1200px !important; }' });

test('sidebar lists every page and marks the current one', async ({ page }) => {
    await page.goto(INSTALL);
    const links = sidebar(page).locator('a');
    await expect(links).toHaveCount(HREFS.length);
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(HREFS);
    await expect(sidebar(page).locator('[aria-current="page"]')).toHaveText(['Installation']);
});

test('the sidebar opens the current group only', async ({ page }) => {
    await page.goto(INSTALL);
    await expect(sidebar(page).getByRole('link')).toHaveText([
        'Installation',
        'First steps',
        'Updating',
    ]);
    for (const { title } of GROUPS)
        await expect(fold(page, title)).toHaveAttribute(
            'aria-expanded',
            String(title === 'Getting started')
        );
});

test('groups in the sidebar fold on their own', async ({ page }) => {
    await page.goto(INSTALL);
    await fold(page, 'Help').click();
    await expect(sidebar(page).getByRole('link', { name: 'FAQ' })).toBeVisible();
    await expect(sidebar(page).getByRole('link', { name: 'Installation' })).toBeVisible();
    await fold(page, 'Getting started').click();
    await expect(sidebar(page).getByRole('link', { name: 'Installation' })).toBeHidden();
    await expect(sidebar(page).getByRole('link', { name: 'FAQ' })).toBeVisible();
});

test('the sidebar bounces as a group opens and closes', async ({ page }) => {
    await page.goto(INSTALL);
    const tops = () =>
        fold(page, 'Configuring').evaluate(async (button) => {
            const below = button.closest('li')!.nextElementSibling!;
            const list = button.nextElementSibling!;
            (button as HTMLElement).click();
            await new Promise(requestAnimationFrame);
            const seen: number[] = [];
            const animations = button.closest('li')!.getAnimations({ subtree: true });
            for (let time = 0; time <= 500; time += 10) {
                for (const animation of animations) {
                    animation.pause();
                    animation.currentTime = time;
                }
                seen.push(below.getBoundingClientRect().y);
            }
            for (const animation of animations) animation.finish();
            return { seen, end: below.getBoundingClientRect().y, content: list.scrollHeight };
        });
    const opening = await tops();
    expect(opening.end - opening.seen[0]).toBe(opening.content);
    expect(Math.max(...opening.seen)).toBeGreaterThan(opening.end + 1);
    const closing = await tops();
    expect(closing.end).toBe(opening.seen[0]);
    expect(Math.min(...closing.seen)).toBeLessThan(closing.end - 1);
});

test('group titles and page links in the sidebar ripple when pressed', async ({ page }) => {
    await page.goto(INSTALL);
    for (const target of [
        fold(page, 'Help'),
        sidebar(page).getByRole('link', { name: 'Updating' }),
    ]) {
        const ripple = target.locator('[data-ripple]');
        await expect(ripple).toHaveCSS('opacity', '0');
        await target.hover();
        await page.mouse.down();
        await expect(ripple).toHaveCSS('opacity', '0.1');
        await page.mouse.move(700, 600);
        await page.mouse.up();
        await expect(ripple).toHaveCSS('opacity', '0');
    }
});

test('the sidebar opens the group of the next page', async ({ page }) => {
    await page.goto(UPDATING);
    await next(page).click();
    await expect(sidebar(page).getByRole('link', { name: 'Taskbar' })).toBeVisible();
    await expect(sidebar(page).getByRole('link', { name: 'Updating' })).toBeVisible();
});

test('the highlight fades between pages and groups', async ({ page }) => {
    await page.goto(UPDATING);
    await expect(sidebar(page).locator('[aria-current="page"]')).toHaveText(['Updating']);
    await page.evaluate(() => {
        const seen: Record<string, number> = {};
        Object.assign(window, { seen });
        document.addEventListener('transitionrun', ({ target, propertyName }) => {
            const element = target as Element;
            const animation = element
                .getAnimations()
                .find((item) => (item as CSSTransition).transitionProperty === propertyName);
            if (propertyName === '--mix' && element.closest('nav[aria-label="Docs pages"]'))
                seen[element.textContent!] = Number(animation?.effect!.getTiming().duration);
        });
    });
    await next(page).click();
    await expect(sidebar(page).locator('[aria-current="page"]')).toHaveText(['Taskbar']);
    await expect
        .poll(() => page.evaluate(() => (window as unknown as { seen: object }).seen))
        .toEqual({
            Updating: 300,
            Taskbar: 300,
            'Getting started': 300,
            Modules: 300,
        });
});

test('the article sits in the centre of the page', async ({ page }) => {
    await page.goto(INSTALL);
    expect(await page.getByRole('article').boundingBox()).toMatchObject({ x: 580, width: 760 });
});

test('heading links land clear of the nav and are marked', async ({ page }) => {
    await page.goto(INSTALL);
    await spaceOutHeadings(page);
    await toc(page).getByRole('link', { name: 'NixOS' }).click();
    await expect(page).toHaveURL(/#nixos$/);
    const heading = page.getByRole('heading', { name: 'NixOS' });
    await expect(heading).toBeInViewport();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(76);
    await expect(toc(page).locator('[aria-current="location"]')).toHaveText(['NixOS']);
});

test('the first and last headings are marked at the ends of the page', async ({ page }) => {
    await page.goto(INSTALL);
    await spaceOutHeadings(page);
    const current = toc(page).locator('[aria-current="location"]');
    await expect(current).toHaveText(['Arch Linux']);
    await page.addStyleTag({ content: 'article h2:last-of-type { margin-bottom: 0 !important; }' });
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(current).toHaveText(['NixOS']);
});

test('side columns stay in place while the article scrolls', async ({ page }) => {
    await page.goto(INSTALL);
    await spaceOutHeadings(page);
    const tops = async (scroll: number) => {
        await page.evaluate((y) => scrollTo(0, y), scroll);
        return Promise.all(
            [sidebar(page), toc(page)].map(async (column) => (await column.boundingBox())!.y)
        );
    };
    expect(await tops(300)).toEqual([100, 100]);
    expect(await tops(1500)).toEqual([100, 100]);
});

test('the end of the sidebar can be reached in a short window', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 500 });
    await page.goto(INSTALL);
    await spaceOutHeadings(page);
    await page.evaluate(() => scrollTo(0, 600));
    for (const name of ['Modules', 'Configuring', 'Advanced', 'Help']) {
        await fold(page, name).click();
        await sidebar(page).evaluate((element) =>
            Promise.allSettled(
                element
                    .getAnimations({ subtree: true })
                    .filter(({ timeline }) => timeline === document.timeline)
                    .map(({ finished }) => finished)
            )
        );
    }
    const link = sidebar(page).getByRole('link', { name: 'Contributing' });
    await link.hover();
    expect(await page.evaluate(() => scrollY)).toBe(600);
    await link.click();
    await expect(page).toHaveURL(CONTRIBUTING);
});

test('the next page continues into the following group', async ({ page }) => {
    await page.goto(UPDATING);
    await expect(next(page)).toHaveAttribute('href', '/docs/modules/taskbar');
    await page.goto(CONTRIBUTING);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Contributing');
    await expect(next(page)).toHaveCount(0);
});

test('the next page button morphs, lights up and ripples', async ({ page }) => {
    await page.goto(INSTALL);
    const link = next(page);
    const arrow = (property: 'clipPath' | 'rotate') =>
        link
            .getByTestId('next-shape')
            .evaluate((element, name) => getComputedStyle(element, '::before')[name], property);
    const resting = await arrow('clipPath');
    expect(resting).toMatch(/^path/);
    await link.hover();
    await expect.poll(() => arrow('rotate')).toBe('90deg');
    expect(await arrow('clipPath')).not.toBe(resting);
    await expect
        .poll(() => link.evaluate((element) => getComputedStyle(element, '::after').opacity))
        .toBe('0.08');
    await page.mouse.down();
    await expect(link.locator('[data-ripple]')).toHaveCSS('opacity', '0.1');
    await page.mouse.move(0, 500);
    await page.mouse.up();
    await expect(link.locator('[data-ripple]')).toHaveCSS('opacity', '0');
});

test('"On this page" is left out when there are no headings', async ({ page }) => {
    await page.goto(UPDATING);
    await expect(sidebar(page)).toBeVisible();
    await expect(toc(page)).toHaveCount(0);
});

test('side columns drop away as the page narrows', async ({ page }) => {
    await page.goto(INSTALL);
    for (const [width, hasSidebar, hasToc] of [
        [1280, true, true],
        [1279, true, false],
        [900, true, false],
        [899, false, false],
    ] as const) {
        await page.setViewportSize({ width, height: 900 });
        await expect(sidebar(page)).toBeVisible({ visible: hasSidebar });
        await expect(toc(page)).toBeVisible({ visible: hasToc });
    }
});

test('the next page opens at its top', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await next(page).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('First steps');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test('going back returns to the same place', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => scrollTo(0, 700));
    await sidebar(page).getByRole('link', { name: 'Updating' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Updating');
    await page.goBack();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(700);
});

test('the sidebar keeps its place when the group changes', async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 700 });
    await page.goto(INSTALL);
    await fold(page, 'Help').click();
    const link = sidebar(page).getByRole('link', { name: 'FAQ' });
    await link.click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('FAQ');
    await expect(link).toBeInViewport();
});

for (const from of ['/', '/docs', UPDATING])
    test(`Install opens from ${from} without a page load`, async ({ page }) => {
        const errors: Error[] = [];
        page.on('pageerror', (error) => errors.push(error));
        await page.goto(from);
        await page
            .getByRole('navigation', { name: 'Main', exact: true })
            .getByRole('link', { name: 'Install' })
            .click();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText('Installation');
        await expect(toc(page).locator('[aria-current="location"]')).toHaveText(['Arch Linux']);
        expect(errors).toEqual([]);
    });
