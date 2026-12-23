import { expect, test, type Page } from '@playwright/test';
import { pixels } from './pixels';

const SURFACE = [10, 15, 15];
const PROMPT = 'Scroll to explore';

const ready = (page: Page, root: string) =>
    expect(page.locator(root)).toHaveAttribute('data-blob-ready', '');

const load = async (page: Page) => {
    await page.goto('/');
    await ready(page, '#hero');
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
        const counts = Object.assign(window, { draws: 0 });
        WebGL2RenderingContext.prototype.drawArrays = function (...args) {
            counts.draws++;
            draw.apply(this, args);
        };
    });
    const draws = () => page.evaluate(() => (window as unknown as { draws: number }).draws);
    await load(page);
    await page.waitForTimeout(1000);
    const before = await draws();
    expect(before).toBeGreaterThan(0);
    await page.waitForTimeout(500);
    expect(await draws()).toBe(before);
});
