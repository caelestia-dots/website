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
    await expect(page.getByRole('region', { name: 'Shell showcase' })).toHaveAttribute(
        'style',
        /--step/
    );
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

const centre = async (page: Page, clip: number) => {
    const box = (await items(page).nth(clip).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2];
};

const drag = async (page: Page, clip: number, distance: number) => {
    const [x, y] = await centre(page, clip);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + distance, y, { steps: 6 });
    await page.waitForTimeout(150);
    await page.mouse.up();
};

const flick = (page: Page, clip: number, velocity: number) =>
    items(page)
        .nth(clip)
        .evaluate((element, speed) => {
            const { x, y, width, height } = element.getBoundingClientRect();
            const send = (type: string, time: number) => {
                const Kind = type === 'click' ? MouseEvent : PointerEvent;
                const init = {
                    bubbles: true,
                    cancelable: true,
                    pointerId: 1,
                    pointerType: 'mouse',
                    button: 0,
                    buttons: 1,
                    detail: type === 'click' ? 1 : 0,
                    clientX: x + width / 2 + speed * time,
                    clientY: y + height / 2,
                };
                const event = new Kind(type, init);
                Object.defineProperty(event, 'timeStamp', { value: 1000 + time });
                element.dispatchEvent(event);
            };
            send('pointerdown', 0);
            for (let time = 16; time <= 112; time += 16) send('pointermove', time);
            send('pointerup', 120);
            send('click', 120);
        }, velocity);

test('a slow drag settles on the nearest clip', async ({ page }) => {
    await drag(page, 1, -300);
    await page.waitForTimeout(700);
    await expect(items(page).nth(1)).toHaveAttribute('aria-current', 'true');
    await drag(page, 1, -800);
    await page.waitForTimeout(700);
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
});

test('a flick keeps going after release', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await reveal(page);
    await page.waitForTimeout(300);
    const region = page.getByRole('region', { name: 'Shell showcase' });
    const position = () =>
        region.evaluate(
            (element) => element.scrollLeft / parseFloat(element.style.getPropertyValue('--step'))
        );
    const start = await position();
    await flick(page, 1, -2.5);
    await page.waitForTimeout(1600);
    expect((await position()) - start).toBeCloseTo(2, 1);
});

for (const [key, clip] of [
    ['ArrowRight', 2],
    ['ArrowLeft', 0],
] as const) {
    test(`the active clip keeps its width while settling after ${key}`, async ({ page }) => {
        await page.getByRole('region', { name: 'Shell showcase' }).focus();
        const sampling = items(page)
            .nth(clip)
            .evaluate(async (element) => {
                const frames: { x: number; width: number }[] = [];
                const end = performance.now() + 1500;
                while (performance.now() < end) {
                    await new Promise(requestAnimationFrame);
                    const { x, width } = element.getBoundingClientRect();
                    frames.push({ x, width });
                }
                return frames;
            });
        await page.keyboard.press(key);
        const frames = await sampling;
        const rest = frames[frames.length - 1];
        const settling = frames.slice(frames.findIndex(({ width }) => width >= rest.width - 0.5));
        const furthest = (value: (frame: { x: number; width: number }) => number) =>
            Math.max(...settling.map((frame) => Math.abs(value(frame) - value(rest))));
        expect(furthest(({ x }) => x)).toBeGreaterThan(6);
        expect(furthest(({ x }) => x)).toBeLessThan(12);
        expect(furthest(({ width }) => width)).toBeLessThan(1);
    });
}

test('dragging shows the grabbing cursor on the active clip', async ({ page }) => {
    const active = items(page).nth(1);
    const scroller = page.getByRole('region', { name: 'Shell showcase' });
    await expect(active).toHaveCSS('cursor', 'grab');
    const { x, y, width, height } = (await active.boundingBox())!;
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 - 20, y + height / 2, { steps: 4 });
    await expect(active).toHaveAttribute('aria-current', 'true');
    await expect(active).toHaveCSS('cursor', 'grabbing');
    await expect(scroller).toHaveCSS('cursor', 'grabbing');
    await page.mouse.up();
    await expect(active).toHaveCSS('cursor', 'grab');
});

test('dragging from a side clip does not click it', async ({ page }) => {
    await flick(page, 2, 1.2);
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'false');
    await page.waitForTimeout(1500);
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'false');
});

test('a tiny drag still counts as a click', async ({ page }) => {
    await drag(page, 2, 2);
    await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
});

test('keeps a minimum height on a short viewport', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 420 });
    await expect.poll(async () => (await items(page).nth(1).boundingBox())!.height).toBe(600);
});

test('clips narrower than their corners fade', async ({ page }) => {
    const opacityByWidth = () =>
        items(page).evaluateAll((clips) =>
            clips
                .filter((clip) => getComputedStyle(clip).visibility === 'visible')
                .map((clip) => ({
                    width: clip.getBoundingClientRect().width,
                    opacity: Number(getComputedStyle(clip).opacity),
                }))
        );
    for (const { opacity } of await opacityByWidth()) expect(opacity).toBeCloseTo(1, 2);

    await page.getByRole('region', { name: 'Shell showcase' }).evaluate((element) => {
        element.style.scrollSnapType = 'none';
        element.scrollLeft += parseFloat(element.style.getPropertyValue('--step')) / 2;
    });
    await expect.poll(async () => (await opacityByWidth()).length).toBe(6);
    for (const { width, opacity } of await opacityByWidth()) {
        expect(opacity).toBeCloseTo(Math.max(0, Math.min(1, (width - 7) / 21)), 1);
    }
});

test('clips dim with distance from the active one', async ({ page }) => {
    const dims = await items(page).evaluateAll((clips) =>
        clips.map((clip) => Number(getComputedStyle(clip, '::before').opacity))
    );
    [0.2, 0, 0.2, 0.4].forEach((dim, i) => expect(dims[i]).toBeCloseTo(dim, 2));
    expect(dims[5]).toBeCloseTo(0.4, 2);
});

const position = (page: Page) =>
    page
        .getByRole('region', { name: 'Shell showcase' })
        .evaluate(
            (element) => element.scrollLeft / parseFloat(element.style.getPropertyValue('--step'))
        );

test('scrolling the page does not cut a glide short', async ({ page }) => {
    const region = page.getByRole('region', { name: 'Shell showcase' });
    const [x, y] = await centre(page, 1);
    await page.mouse.move(x, y);
    await region.focus();
    const start = await position(page);
    const furthest = region.evaluate(async (element) => {
        let left = 0;
        const end = performance.now() + 900;
        while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            left = Math.max(left, element.scrollLeft);
        }
        return left / parseFloat(element.style.getPropertyValue('--step'));
    });
    await page.keyboard.press('ArrowRight');
    await page.mouse.wheel(0, 20);
    expect((await furthest) - start).toBeGreaterThan(1.005);
    expect((await position(page)) - start).toBeCloseTo(1, 2);
});

test('a horizontal swipe snaps to the next clip before its momentum ends', async ({ page }) => {
    const [x, y] = await centre(page, 1);
    const start = await position(page);
    const cdp = await page.context().newCDPSession(page);
    // Stamped 16ms apart like a trackpad's, so slow delivery cannot split the swipe in two.
    let timestamp = Date.now() / 1000;
    const swipe = async (events: number, distance: number) => {
        for (let i = 0; i < events; i++) {
            timestamp += 0.016;
            await cdp.send('Input.dispatchMouseEvent', {
                type: 'mouseWheel',
                x,
                y,
                deltaX: distance,
                deltaY: 0,
                timestamp,
            });
        }
    };
    const moveWithMomentum = async () => {
        await swipe(1, 1);
        return (await position(page)) - start;
    };
    await swipe(15, 30);
    await expect.poll(moveWithMomentum, { intervals: [16] }).toBeCloseTo(1, 1);
    await swipe(20, 1);
    expect((await position(page)) - start).toBeCloseTo(1, 1);
    await expect.poll(async () => (await position(page)) - start).toBeCloseTo(1, 2);
});

test('leaving the page mid-glide throws nothing', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', ({ message }) => errors.push(message));
    await page.getByRole('region', { name: 'Shell showcase' }).press('ArrowRight');
    await page.evaluate(() =>
        document.querySelector<HTMLElement>('header a[href="/docs"]')!.click()
    );
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Documentation');
    await page.waitForTimeout(1000);
    expect(errors).toEqual([]);
});
