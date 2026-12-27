import { expect, test, type Page } from '@playwright/test';

const INSTALL = '/docs/getting-started/install';

const copyButton = (page: Page) => page.getByRole('button', { name: 'Copy' }).first();

test('copies a command exactly and says so', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(INSTALL);
    await copyButton(page).click();
    await expect(page.getByRole('status').first()).toHaveText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        'paru -S caelestia-cli && caelestia install'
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

test('long code scrolls inside its block on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 917 });
    await page.goto(INSTALL);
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
});

test('opening a link to a heading lands on it', async ({ page }) => {
    await page.goto(`${INSTALL}#nixos`);
    const heading = page.getByRole('heading', { name: 'NixOS' });
    await expect(heading).toBeInViewport();
    expect((await heading.boundingBox())!.y).toBeGreaterThan(76);
    const toc = page.getByRole('navigation', { name: 'On this page' });
    await expect(toc.locator('[aria-current="location"]')).toHaveText(['NixOS']);
});

test('code blocks use the code font', async ({ page }) => {
    await page.goto(INSTALL);
    await expect(page.locator('pre code').first()).toHaveCSS('font-family', /caskaydiaCove/i);
});
