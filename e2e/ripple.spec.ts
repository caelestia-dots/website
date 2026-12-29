import { expect, test, type Locator, type Page } from '@playwright/test';

const ripple = (button: Locator) => button.locator('[data-ripple]');
const install = (page: Page) => page.getByRole('navigation').getByRole('link', { name: 'Install' });

const press = async (page: Page, button: Locator, x: number, y: number) => {
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + x, box.y + y);
    await page.mouse.down();
    return box;
};

const BUTTONS: Record<string, (page: Page) => Locator> = {
    install,
    docs: (page) => page.getByRole('navigation').getByRole('link', { name: 'Docs' }),
    github: (page) => page.getByRole('navigation').getByRole('link', { name: 'GitHub' }),
    'get started': (page) => page.locator('#hero a').nth(0),
    documentation: (page) => page.locator('#hero a').nth(1),
    'scheme toggle': (page) => page.getByRole('button', { name: 'Colour scheme' }),
    'light mode': (page) => page.getByRole('button', { name: 'Light' }),
    'dark mode': (page) => page.getByRole('button', { name: 'Dark', exact: true }),
    'all modules': (page) => page.getByRole('link', { name: 'All modules' }),
    'carousel control': (page) => page.getByRole('button', { name: /^(play|pause)/i }),
};

for (const [name, find] of Object.entries(BUTTONS)) {
    test(`${name} has a hover layer and a ripple`, async ({ page }) => {
        await page.goto('/');
        if (name.endsWith('mode')) await BUTTONS['scheme toggle'](page).click();
        const button = find(page);
        await button.hover();
        await expect
            .poll(() => button.evaluate((el) => getComputedStyle(el, '::after').opacity))
            .toBe('0.08');
        await page.mouse.down();
        await expect(ripple(button)).toHaveCSS('opacity', '0.1');
        await page.mouse.move(0, 500);
        await page.mouse.up();
        await expect(ripple(button)).toHaveCSS('opacity', '0');
    });
}

test('module cards ripple and have a hover layer under their content', async ({ page }) => {
    await page.goto('/');
    const cards = page.getByTestId('module-card');
    await expect(ripple(cards)).toHaveCount(await cards.count());
    const card = cards.first();
    await card.hover();
    const layer = (name: string) =>
        card.evaluate(
            (el, property) => getComputedStyle(el, '::after').getPropertyValue(property),
            name
        );
    await expect.poll(() => layer('opacity')).toBe('0.08');
    expect(await layer('z-index')).toBe('-1');
    await expect(card).toHaveCSS('isolation', 'isolate');
    await page.mouse.down();
    await expect(ripple(card)).toHaveCSS('opacity', '0.1');
    await expect(card).toHaveCSS('translate', 'none');
    const [cardBox, rippleBox] = [await card.boundingBox(), await ripple(card).boundingBox()];
    expect(rippleBox).toEqual(cardBox);
    await page.mouse.move(0, 500);
    await page.mouse.up();
    await expect(ripple(card)).toHaveCSS('opacity', '0');
});

test('the discord button has no ripple', async ({ page }) => {
    await page.goto('/');
    const discord = page.getByRole('navigation').getByRole('link', { name: 'Discord' });
    await expect(discord).toBeVisible();
    await expect(ripple(discord)).toHaveCount(0);
});

test('a ripple grows from the pointer and holds until release', async ({ page }) => {
    await page.goto('/');
    const { width, height } = await press(page, install(page), 20, 10);
    const style = (name: string) =>
        ripple(install(page)).evaluate(
            (element, property) => getComputedStyle(element).getPropertyValue(property),
            name
        );
    expect(parseFloat(await style('--x'))).toBeCloseTo(20, 0);
    expect(parseFloat(await style('--y'))).toBeCloseTo(10, 0);
    expect(parseFloat(await style('--end-radius'))).toBeCloseTo(
        1.3 * Math.hypot(width - 20, height - 10),
        0
    );
    await expect.poll(() => style('--grown')).toBe('1');
    await page.waitForTimeout(400);
    expect(await style('opacity')).toBe('0.1');
    await page.mouse.move(0, 500);
    await page.mouse.up();
    await expect.poll(() => style('opacity')).toBe('0');
});

test('a quick press still finishes growing before it fades', async ({ page }) => {
    await page.goto('/');
    const samples = await install(page).evaluate(async (host) => {
        const element = host.querySelector('[data-ripple]')!;
        const { left, top } = host.getBoundingClientRect();
        const at = { clientX: left + 20, clientY: top + 10, bubbles: true };
        host.dispatchEvent(new PointerEvent('pointerdown', at));
        host.dispatchEvent(new PointerEvent('pointerup', at));
        const seen: { grown: number; opacity: number }[] = [];
        const end = performance.now() + 1000;
        while (performance.now() < end) {
            await new Promise(requestAnimationFrame);
            const style = getComputedStyle(element);
            seen.push({
                grown: Number(style.getPropertyValue('--grown')),
                opacity: Number(style.opacity),
            });
        }
        return seen;
    });
    const fading = samples.find(({ opacity }) => opacity < 0.1)!;
    expect(fading.grown).toBeGreaterThan(0.98);
    expect(samples.at(-1)!.opacity).toBe(0);
});
