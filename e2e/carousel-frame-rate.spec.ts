import { expect, test, type Page } from '@playwright/test';

type Visitor = { refreshRate: number; smooth?: boolean; saveData?: boolean; dropping?: boolean };

const visit = async (page: Page, visitor: Visitor) => {
    await page.addInitScript(({ refreshRate, smooth = true, saveData = false, dropping }) => {
        const gap = 1000 / refreshRate;
        const pending = new Map<number, (time: number) => void>();
        let now = 0;
        let lastId = 0;
        window.requestAnimationFrame = (callback) => {
            pending.set(++lastId, callback);
            return lastId;
        };
        window.cancelAnimationFrame = (id) => pending.delete(id);
        setInterval(() => {
            now += gap;
            const callbacks = [...pending.values()];
            pending.clear();
            callbacks.forEach((callback) => callback(now));
        }, gap);
        Object.defineProperty(navigator.mediaCapabilities, 'decodingInfo', {
            value: async () => ({ supported: true, smooth, powerEfficient: smooth }),
        });
        Object.defineProperty(navigator, 'connection', { value: { saveData } });
        if (dropping) {
            let total = 0;
            HTMLVideoElement.prototype.getVideoPlaybackQuality = () => {
                total += 100;
                return {
                    totalVideoFrames: total,
                    droppedVideoFrames: total / 2,
                } as VideoPlaybackQuality;
            };
        }
    }, visitor);
    await page.goto('/');
    await page.getByTestId('showcase').scrollIntoViewIfNeeded();
};

const expectFrameRate = (page: Page, frameRate: number) =>
    expect(page.getByTestId('showcase').locator('video').nth(1)).toHaveAttribute(
        'src',
        `/showcase/wallpaper-${frameRate}.mp4`
    );

test('a fast display gets 120fps clips', async ({ page }) => {
    await visit(page, { refreshRate: 144 });
    await expectFrameRate(page, 120);
});

for (const [reason, visitor] of [
    ['a 60Hz display', { refreshRate: 60 }],
    ['a device that cannot decode 120fps smoothly', { refreshRate: 144, smooth: false }],
    ['a visitor saving data', { refreshRate: 144, saveData: true }],
] as const) {
    test(`${reason} gets 60fps clips`, async ({ page }) => {
        await visit(page, visitor);
        await expectFrameRate(page, 60);
    });
}

test('dropping frames falls back to 60fps and keeps playing', async ({ page }) => {
    await visit(page, { refreshRate: 144, dropping: true });
    await expectFrameRate(page, 120);
    await expectFrameRate(page, 60);
    await expect
        .poll(() =>
            page
                .getByTestId('showcase')
                .locator('video')
                .nth(1)
                .evaluate((video: HTMLVideoElement) => video.paused)
        )
        .toBe(false);
});
