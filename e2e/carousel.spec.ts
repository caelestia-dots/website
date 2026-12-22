import { expect, test, type Page } from '@playwright/test';

const items = (page: Page) => page.getByTestId('showcase-item');
const reveal = (page: Page) => page.getByTestId('showcase').scrollIntoViewIfNeeded();

test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await reveal(page);
});

test('clicking a side clip focuses and plays it', async ({ page }) => {
    await expect(items(page).nth(1)).toHaveAttribute('aria-current', 'true');
    await items(page).nth(2).click();
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
    const paused = () =>
        page
            .locator('video')
            .evaluateAll((videos: HTMLVideoElement[]) => videos.map((video) => video.paused));
    await expect.poll(paused).toEqual([true, true, false, true, true, true]);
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
});
