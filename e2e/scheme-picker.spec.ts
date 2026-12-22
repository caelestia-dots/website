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
    const light = page.getByRole('button', { name: 'Light' });
    const dark = page.getByRole('button', { name: 'Dark' });
    await expect(dark).toHaveAttribute('aria-pressed', 'true');
    await light.click();
    await expect(light).toHaveAttribute('aria-pressed', 'true');
    await expect(dark).toHaveAttribute('aria-pressed', 'false');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('follows the system until a mode is picked', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await open(page);
    await expect(page.getByRole('button', { name: 'Light' })).toHaveAttribute(
        'aria-pressed',
        'true'
    );
});

test('keyboard use', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Colour scheme' });
    const focused = page.locator('#scheme-drawer :focus');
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

test('closes the edge gap past the hero', async ({ page }) => {
    await page.goto('/');
    const right = async () => {
        const box = await page.getByTestId('scheme-tab').boundingBox();
        return box!.x + box!.width;
    };
    expect(await right()).toBe(1912);
    await page.evaluate(() => scrollTo(0, 1200));
    await expect.poll(right).toBe(1920);
});
