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

test('both sides mirror around the active clip', async ({ page }) => {
    const boxes = await items(page)
        .filter({ visible: true })
        .evaluateAll((clips) =>
            clips
                .map((clip) => clip.getBoundingClientRect())
                .sort((a, b) => a.x - b.x)
                .map(({ x, width }) => ({ x, width }))
        );
    expect(boxes).toHaveLength(5);
    for (const i of [0, 1]) {
        const [left, right] = [boxes[i], boxes[4 - i]];
        expect(left.width).toBeCloseTo(right.width, 0);
        expect(left.x + right.x + right.width).toBeCloseTo(1920, 0);
    }
    const active = (await items(page).nth(1).boundingBox())!;
    expect(active.x + active.width / 2).toBeCloseTo(960, 0);
});

test('loops in both directions', async ({ page }) => {
    await page.getByRole('region', { name: 'Shell showcase' }).focus();
    for (const index of [0, 5, 4]) {
        await page.keyboard.press('ArrowLeft');
        await expect(items(page).nth(index)).toHaveAttribute('aria-current', 'true');
    }
    for (const index of [5, 0, 1]) {
        await page.keyboard.press('ArrowRight');
        await expect(items(page).nth(index)).toHaveAttribute('aria-current', 'true');
    }
});

test('never runs out of track', async ({ page }) => {
    await page.getByRole('region', { name: 'Shell showcase' }).focus();
    for (let i = 0; i < 70; i++) await page.keyboard.press('ArrowRight');
    await expect(items(page).nth(5)).toHaveAttribute('aria-current', 'true');
    await expect(items(page).filter({ visible: true })).toHaveCount(5);
});

test('clicking across the seam takes the short way', async ({ page }) => {
    await items(page).nth(0).click();
    await expect(items(page).nth(0)).toHaveAttribute('aria-current', 'true');
    await page.waitForTimeout(600);
    const passed = page.evaluate(async () => {
        const seen = new Set<number>();
        const clips = [...document.querySelectorAll('[data-testid=showcase-item]')];
        const end = performance.now() + 700;
        while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            seen.add(clips.findIndex((clip) => clip.ariaCurrent === 'true'));
        }
        return [...seen];
    });
    await items(page).nth(5).click();
    expect(await passed).toEqual([0, 5]);
});

test('width follows the viewport height', async ({ page }) => {
    const width = async (height: number) => {
        await page.setViewportSize({ width: 3440, height });
        return (await page.getByRole('region', { name: 'Shell showcase' }).boundingBox())!.width;
    };
    const [short, tall] = [await width(900), await width(1440)];
    expect(short).toBeLessThan(1700);
    expect(tall).toBeGreaterThan(2500);
});

test('the active clip sits on the left when only two fit', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(items(page).filter({ visible: true })).toHaveCount(2);
    const active = (await items(page).nth(1).boundingBox())!;
    const next = (await items(page).nth(2).boundingBox())!;
    expect(active.width).toBeGreaterThan(next.width);
    expect(active.x + active.width).toBeLessThan(next.x);
});

const drag = async (page: Page, clip: number, distance: number) => {
    const box = (await items(page).nth(clip).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + distance, y, { steps: 8 });
    await page.mouse.up();
};

test('dragging moves through the clips', async ({ page }) => {
    await drag(page, 1, -400);
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
    await page.waitForTimeout(600);
    await drag(page, 2, 400);
    await expect(items(page).nth(1)).toHaveAttribute('aria-current', 'true');
});

test('dragging from a side clip does not click it', async ({ page }) => {
    await drag(page, 2, 300);
    await page.waitForTimeout(700);
    await expect(items(page).nth(0)).toHaveAttribute('aria-current', 'true');
});

test('a tiny drag still counts as a click', async ({ page }) => {
    await drag(page, 2, 2);
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
});

test('keeps a minimum height on a short viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 420 });
    await expect.poll(async () => (await items(page).nth(1).boundingBox())!.height).toBe(400);
});
