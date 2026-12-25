import { expect, test, type Page } from '@playwright/test';

const INSTALL = '/docs/getting-started/install';

const copyButton = (page: Page) => page.getByRole('button', { name: 'Copy' }).first();
const tab = (page: Page, name: string) => page.getByRole('tab', { name });

test('copies a command exactly and says so', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(INSTALL);
    await copyButton(page).click();
    await expect(page.getByRole('status').first()).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        'paru -S caelestia-cli\ncaelestia install'
    );
});

test('does not claim to have copied when the browser refuses', async ({ page }) => {
    const errors: Error[] = [];
    page.on('pageerror', (error) => errors.push(error));
    await page.addInitScript(() => {
        navigator.clipboard.writeText = () => {
            document.documentElement.dataset.refused = 'true';
            return Promise.reject(new Error('refused'));
        };
    });
    await page.goto(INSTALL);
    await copyButton(page).click();
    await expect(page.locator('html')).toHaveAttribute('data-refused', 'true');
    await page.waitForTimeout(200);
    await expect(page.getByRole('status').first()).toBeEmpty();
    expect(errors).toEqual([]);
});

test('arrow keys move between tabs and wrap around', async ({ page }) => {
    await page.goto(INSTALL);
    await expect(tab(page, 'Arch Linux')).toHaveAttribute('aria-selected', 'true');
    await tab(page, 'Arch Linux').focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(page, 'Nix')).toBeFocused();
    await expect(tab(page, 'Nix')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    await expect(page.getByRole('tabpanel', { name: 'Nix' })).toContainText('nix run');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(tab(page, 'Manual')).toBeFocused();
    await expect(page.getByRole('tabpanel', { name: 'Manual' })).toContainText('cmake --build');
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('every tab panel is readable', async ({ page }) => {
        await page.goto(INSTALL);
        await expect(page.getByText('nix run', { exact: false }).first()).toBeVisible();
        await expect(page.getByText('cmake --build build').first()).toBeVisible();
        await expect(page.getByRole('tablist')).toBeHidden();
    });
});

test('long code scrolls inside its block on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 917 });
    await page.goto(INSTALL);
    await tab(page, 'Manual').click();
    const overflowing = await page
        .locator('pre')
        .evaluateAll((all) => all.filter((pre) => pre.scrollWidth > pre.clientWidth).length);
    expect(overflowing).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(412);
});

test('code colours follow the theme', async ({ page }) => {
    await page.goto(INSTALL);
    const token = page.locator('pre span[style]').first();
    const colour = () => token.evaluate((element) => getComputedStyle(element).color);
    const dark = await colour();
    await page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(colour).not.toBe(dark);
});

test('callouts are named by their kind', async ({ page }) => {
    await page.goto(INSTALL);
    await expect(page.getByRole('note', { name: 'Note' }).first()).toContainText('login manager');
    await expect(page.getByRole('note', { name: 'Warning' }).first()).toBeVisible();
});

test('opening a link to a heading lands on it', async ({ page }) => {
    await page.goto(`${INSTALL}#shell-only`);
    const heading = page.getByRole('heading', { name: 'Shell only' });
    await expect(heading).toBeInViewport();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(76);
    const toc = page.getByRole('navigation', { name: 'On this page' });
    await expect(toc.locator('[aria-current="location"]')).toHaveText(['Shell only']);
});

test('code blocks use the code font', async ({ page }) => {
    await page.goto(INSTALL);
    await expect(page.locator('pre code').first()).toHaveCSS('font-family', /caskaydiaCove/i);
});

test('the config folder note comes before the commands that need it', async ({ page }) => {
    await page.goto(INSTALL);
    await tab(page, 'Manual').click();
    const panel = page.getByRole('tabpanel', { name: 'Manual' });
    const note = (await panel.getByRole('note').boundingBox())!;
    expect(note.y).toBeLessThan((await panel.locator('pre').boundingBox())!.y);
});
