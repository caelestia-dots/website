import { expect, test, type Page } from '@playwright/test';

const items = (page: Page) => page.getByTestId('showcase-item');
const reveal = (page: Page) => page.getByTestId('showcase').scrollIntoViewIfNeeded();
const paused = (page: Page) =>
    page
        .locator('video')
        .evaluateAll((videos: HTMLVideoElement[]) => videos.map((video) => video.paused));
const ALL_PAUSED = Array(6).fill(true);

test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await reveal(page);
});

test('clicking a side clip focuses and plays it', async ({ page }) => {
    await expect(items(page).nth(1)).toHaveAttribute('aria-current', 'true');
    await items(page).nth(2).click();
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => paused(page)).toEqual([true, true, false, true, true, true]);
});

test('arrow keys move one clip at a time', async ({ page }) => {
    await page.getByRole('region', { name: 'Shell showcase' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
    await page.keyboard.press('ArrowLeft');
    await expect(items(page).nth(1)).toHaveAttribute('aria-current', 'true');
});

test('a manual pause sticks when the clip changes', async ({ page }) => {
    await page.getByRole('button', { name: 'Pause' }).click();
    await items(page).nth(2).click();
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    expect(await paused(page)).toEqual(ALL_PAUSED);
});

const viewports = [
    [1920, 1080, 5],
    [844, 400, 3],
    [360, 740, 2],
];
for (const [width, height, visible] of viewports) {
    test(`${visible} clips at ${width}x${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await expect(items(page).filter({ visible: true })).toHaveCount(visible);
        const focused = async () => (await items(page).nth(1).boundingBox())!;
        await expect
            .poll(async () => {
                const box = await focused();
                return box.width / box.height;
            })
            .toBeCloseTo(16 / 9, 1);
        expect((await focused()).width).toBeGreaterThan(200);
    });
}

test('reduced motion does not autoplay', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await reveal(page);
    await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
    expect(await paused(page)).toEqual(ALL_PAUSED);
});

test('a focused clip shows its focus ring above the video', async ({ page }) => {
    await page.getByRole('region', { name: 'Shell showcase' }).focus();
    await page.keyboard.press('Tab');
    await expect(items(page).first()).toBeFocused();
    const ring = await items(page)
        .first()
        .evaluate((item) => getComputedStyle(item, '::after').boxShadow);
    expect(ring).toContain('inset');
});

test('arrow keys keep working from a focused clip', async ({ page }) => {
    await page.setViewportSize({ width: 844, height: 400 });
    await reveal(page);
    await items(page).nth(1).focus();
    for (const index of [2, 3, 4]) {
        await page.keyboard.press('ArrowRight');
        await expect(items(page).nth(index)).toHaveAttribute('aria-current', 'true');
    }
    await expect(items(page).nth(1)).toBeHidden();
    await page.waitForTimeout(300);
    await page.keyboard.press('ArrowLeft');
    await expect(items(page).nth(3)).toHaveAttribute('aria-current', 'true');
});

test('quick arrow presses all count', async ({ page }) => {
    await page.getByRole('region', { name: 'Shell showcase' }).focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight', { delay: 30 });
    await expect(items(page).nth(5)).toHaveAttribute('aria-current', 'true');
});

test('arrows follow on from a manual scroll', async ({ page }) => {
    const region = page.getByRole('region', { name: 'Shell showcase' });
    await region.focus();
    await region.evaluate((element) => element.scrollTo({ left: element.scrollWidth }));
    await expect(items(page).nth(5)).toHaveAttribute('aria-current', 'true');
    await page.waitForTimeout(300);
    await page.keyboard.press('ArrowLeft');
    await expect(items(page).nth(4)).toHaveAttribute('aria-current', 'true');
});

test('leaves browser shortcuts alone', async ({ page }) => {
    const region = page.getByRole('region', { name: 'Shell showcase' });
    const allowed = await region.evaluate((element) =>
        element.dispatchEvent(
            new KeyboardEvent('keydown', {
                key: 'ArrowLeft',
                altKey: true,
                bubbles: true,
                cancelable: true,
            })
        )
    );
    expect(allowed).toBe(true);
});
