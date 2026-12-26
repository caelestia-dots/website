import { expect, test, type Page } from '@playwright/test';

const INSTALL = '/docs/getting-started/install';
const LINK = 'nav[aria-labelledby="on-this-page"] a[href="#shell-only"]';

/** Follows a heading link and samples the scroll each frame. */
const scrollsOf = (page: Page) =>
    page.evaluate(async (link) => {
        const seen = [scrollY];
        document.querySelector<HTMLElement>(link)!.click();
        const end = performance.now() + 800;
        while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            seen.push(scrollY);
        }
        return seen;
    }, LINK);

const headingTop = (page: Page) =>
    page.locator('article #shell-only').evaluate((heading) => heading.getBoundingClientRect().top);

test('heading links glide to their heading', async ({ page }) => {
    await page.goto(INSTALL);
    const seen = await scrollsOf(page);
    const end = seen.at(-1)!;
    expect(end).toBeGreaterThan(300);
    expect(seen.filter((scroll) => scroll > 5 && scroll < end - 5).length).toBeGreaterThan(3);
    expect(seen).toEqual([...seen].sort((a, b) => a - b));
    expect(Math.abs((await headingTop(page)) - 108)).toBeLessThan(1);
    await expect(page).toHaveURL(/#shell-only$/);
});

test('heading links jump when motion is reduced', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(INSTALL);
    expect(new Set(await scrollsOf(page)).size).toBe(2);
});

test('a heading link takes over from a page change', async ({ page }) => {
    await page.goto('/docs/getting-started/updating');
    await page.evaluate(() =>
        document.querySelector<HTMLElement>('main nav a[href$="/install"]')!.click()
    );
    await page.locator(LINK).waitFor();
    await scrollsOf(page);
    // The article may still be up to 28px from its place when the link is followed.
    expect(Math.abs((await headingTop(page)) - 108)).toBeLessThanOrEqual(28);
});

test('the current heading fades its colour and keeps its weight', async ({ page }) => {
    await page.goto(INSTALL);
    const link = page.locator(LINK);
    const weight = await link.evaluate((element) => getComputedStyle(element).fontWeight);
    await expect(link).toHaveCSS(
        'transition',
        /^--mix 0\.3s cubic-bezier\(0\.34, 0\.88, 0\.34, 1\)/
    );
    const colours = await page.evaluate(async (selector) => {
        const element = document.querySelector<HTMLElement>(selector)!;
        element.click();
        const seen = new Set<string>();
        const end = performance.now() + 1000;
        while (performance.now() < end) {
            seen.add(getComputedStyle(element).color);
            await new Promise(requestAnimationFrame);
        }
        return seen.size;
    }, LINK);
    expect(colours).toBeGreaterThan(3);
    await expect(link).toHaveAttribute('aria-current', 'location');
    await expect(link).toHaveCSS('font-weight', weight);
});
