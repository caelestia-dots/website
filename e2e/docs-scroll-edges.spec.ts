import { expect, test, type Locator, type Page } from '@playwright/test';

const PAGE = '/docs/getting-started/install';

const scrollArea = (area: Locator, top: number) =>
    area.evaluate((element, top) => element.scrollTo({ top, behavior: 'instant' }), top);

const expectFades = async (area: Locator, top: string, bottom: string) => {
    await expect(area).toHaveCSS('--fade-top', top);
    await expect(area).toHaveCSS('--fade-bottom', bottom);
};

const expectFadesWhileScrolling = async (area: Locator) => {
    await scrollArea(area, 0);
    await expectFades(area, '0px', '32px');
    await scrollArea(area, 40);
    await expectFades(area, '32px', '32px');
    await scrollArea(area, 9999);
    await expectFades(area, '32px', '0px');
};

const sidebar = (page: Page) => page.locator('main nav').first();

test('the sidebar fades only where it can scroll', async ({ page }) => {
    await page.goto(PAGE);
    await expectFades(sidebar(page), '0px', '0px');
    await page.setViewportSize({ width: 1920, height: 220 });
    await expectFadesWhileScrolling(sidebar(page));
});

for (const reducedMotion of ['no-preference', 'reduce'] as const)
    test(`the phone's pages fade with motion set to ${reducedMotion}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion });
        await page.setViewportSize({ width: 390, height: 340 });
        await page.goto(PAGE);
        await page.locator('[data-docs-bar] button[aria-expanded]').first().click();
        await expectFadesWhileScrolling(page.getByRole('dialog').getByRole('navigation').first());
    });

test('the end of the sidebar is in view before the page scrolls', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 400 });
    await page.goto(PAGE);
    await expectFades(sidebar(page), '0px', '32px');
    const { y, height } = (await sidebar(page).boundingBox())!;
    expect(y + height).toBeLessThanOrEqual(400);
});
