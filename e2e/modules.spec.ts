import { expect, test } from '@playwright/test';

test('rows match the design', async ({ page }) => {
    await page.goto('/');
    const widths = await page
        .getByTestId('module-card')
        .evaluateAll((cards) =>
            cards.map((card) => Math.round(card.getBoundingClientRect().width))
        );
    expect(widths).toEqual([720, 600, 500, 1047, 783, 880, 700]);
});

test('cards link to their docs', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page
        .getByTestId('module-card')
        .evaluateAll((all) => all.map((card) => card.getAttribute('href')));
    expect(hrefs).toEqual(
        [
            'nexus',
            'launcher',
            'utilities',
            'dashboard',
            'lock-screen',
            'screenshots',
            'osd-session',
        ].map((slug) => `/docs/modules/${slug}`)
    );
    const nexus = page.getByRole('link', { name: /^Nexus/ });
    await nexus.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/docs/modules/nexus');
});

test('hover zooms the preview', async ({ page }) => {
    await page.goto('/');
    const card = page.getByTestId('module-card').first();
    await card.hover();
    for (const image of await card.locator('img').all())
        await expect(image).toHaveCSS('scale', '1.1');
});

test('the all modules tile morphs on hover', async ({ page }) => {
    await page.goto('/');
    const tile = page.getByRole('link', { name: 'All modules' });
    await expect(tile).toHaveAttribute('href', '/docs/modules/taskbar');
    const shape = tile.getByTestId('tile-shape');
    const outline = () => shape.evaluate((element) => getComputedStyle(element).clipPath);
    const resting = await outline();
    await tile.hover();
    await expect(shape).toHaveCSS('rotate', '90deg');
    const hovered = await outline();
    expect(hovered).not.toBe(resting);
    const commands = (path: string) => path.replace(/[^A-Z]/g, '');
    expect(commands(resting)).toMatch(/^MC+Z$/);
    expect(commands(hovered)).toBe(commands(resting));
});

test('reduced motion skips transitions', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByTestId('module-card').first().locator('img').first()).toHaveCSS(
        'transition-duration',
        '0s'
    );
});

test('the session preview keeps its controls in view on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    const card = page.getByTestId('module-card').filter({ hasText: 'Session & OSD' });
    for (const image of await card.locator('img').all())
        await expect(image).toHaveCSS('object-position', '100% 50%');
});

test('switching modes crossfades the previews', async ({ page }) => {
    await page.goto('/');
    const card = page.getByTestId('module-card').first();
    await card.scrollIntoViewIfNeeded();
    const opacities = () =>
        card
            .locator('img')
            .evaluateAll((images) =>
                images.map((image) => Number(getComputedStyle(image).opacity))
            );
    expect(await opacities()).toEqual([1, 0]);
    await page.getByRole('button', { name: 'Colour scheme' }).click();

    const fade = card.evaluate(async (element) => {
        const images = [...element.querySelectorAll('img')];
        const frames: number[][] = [];
        while (frames.at(-1)?.[1] !== 1) {
            await new Promise(requestAnimationFrame);
            frames.push(images.map((image) => Number(getComputedStyle(image).opacity)));
        }
        return frames;
    });
    await page.getByRole('button', { name: 'Light' }).click();
    const frames = await fade;
    expect(frames.some(([, light]) => light > 0 && light < 1)).toBe(true);
    for (const [dark, light] of frames) expect(dark + light).toBeCloseTo(1, 3);

    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect.poll(opacities).toEqual([1, 0]);
});
