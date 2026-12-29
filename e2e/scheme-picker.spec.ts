import { expect, test, type Page } from '@playwright/test';

const open = async (page: Page) => {
    const toggle = page.getByRole('button', { name: 'Colour scheme' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    return toggle;
};

test('switches mode and remembers it', async ({ page }) => {
    await page.goto('/');
    await open(page);
    const dark = page.getByRole('button', { name: 'Dark mode' });
    await expect(dark).toHaveAttribute('aria-pressed', 'true');
    await dark.click();
    await expect(dark).toHaveAttribute('aria-pressed', 'false');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('follows the system until a mode is picked', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await open(page);
    await expect(page.getByRole('button', { name: 'Dark mode' })).toHaveAttribute(
        'aria-pressed',
        'false'
    );
});

test('keyboard use', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Colour scheme' });
    const focused = page.locator('#scheme-menu :focus');
    await toggle.focus();
    await page.keyboard.press('Tab');
    await expect(focused).toHaveCount(0);
    await toggle.press('Enter');
    await page.keyboard.press('Tab');
    await expect(focused).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('highlights the button while open', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Colour scheme' });
    const expectColours = async (background: string, text: string) => {
        await expect(toggle).toHaveCSS('background-color', background);
        await expect(toggle).toHaveCSS('color', text);
    };
    await expectColours(
        'color(srgb 0.152941 0.25098 0.243137)',
        'color(srgb 0.662745 0.772549 0.760784)'
    );
    await toggle.click();
    await expectColours(
        'color(srgb 0.690196 0.8 0.788235)',
        'color(srgb 0.172549 0.270588 0.262745)'
    );
    await toggle.click();
    await expectColours(
        'color(srgb 0.152941 0.25098 0.243137)',
        'color(srgb 0.662745 0.772549 0.760784)'
    );
});

test('the planets fade as the menu opens', async ({ page }) => {
    await page.goto('/');
    const content = page.getByTestId('scheme-sky');
    const middle = () =>
        content.evaluate((element) => {
            const [fade] = element.getAnimations();
            fade.pause();
            fade.currentTime = 60;
            const { opacity } = getComputedStyle(element);
            fade.finish();
            return Number(opacity);
        });
    await expect(content).toHaveCSS('opacity', '0');
    const toggle = await open(page);
    const entering = await middle();
    expect(entering).toBeGreaterThan(0);
    expect(entering).toBeLessThan(1);
    await expect(content).toHaveCSS('opacity', '1');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const leaving = await middle();
    expect(leaving).toBeGreaterThan(0);
    expect(leaving).toBeLessThan(1);
    await expect(content).toHaveCSS('opacity', '0');
});

test('button and picker hold still past the hero', async ({ page }) => {
    await page.goto('/');
    await open(page);
    await page.waitForTimeout(800);
    const boxes = async () => [
        await page.getByRole('button', { name: 'Colour scheme' }).boundingBox(),
        await page.getByTestId('scheme-tab').boundingBox(),
        await page.getByRole('button', { name: 'Dark mode' }).boundingBox(),
    ];
    const resting = await boxes();
    expect(resting[1]).toMatchObject({ y: 0, height: 76 });
    await page.evaluate(() => scrollTo(0, 1200));
    await expect(page.locator('[data-past-hero]')).toHaveAttribute('data-past-hero', 'true');
    await page.waitForTimeout(600);
    expect(await boxes()).toEqual(resting);
});

test('pressing between the planets keeps the menu open', async ({ page }) => {
    await page.goto('/');
    const toggle = await open(page);
    await page.waitForTimeout(800);
    await page.mouse.click(1700, 200);
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const beyondAScallop = [1570, 330] as const;
    await page.mouse.click(...beyondAScallop);
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('leaves the nav usable while open', async ({ page }) => {
    await page.goto('/');
    await open(page);
    await page.waitForTimeout(800);
    await page
        .getByRole('navigation')
        .getByRole('link', { name: 'Discord' })
        .click({ trial: true });
    await page.getByRole('navigation').getByRole('link', { name: 'GitHub' }).click({ trial: true });
});
