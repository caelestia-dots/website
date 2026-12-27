import { expect, test, type Page } from '@playwright/test';

const OSD = '/docs/modules/osd-session';
const DASHBOARD = '/docs/modules/dashboard';

const setting = (page: Page, name: string) =>
    page.getByRole('region', { name, exact: true }).filter({ has: page.locator('h3') });
const fact = (page: Page, name: string, label: string) =>
    setting(page, name).locator('> dl > div').filter({ hasText: label }).locator('dd');

test('a setting shows its facts under a title that links to itself', async ({ page }) => {
    await page.goto(OSD);
    const title = setting(page, 'osd.hideDelay').getByRole('heading', { level: 3 });
    await expect(title).toHaveAttribute('id', 'osd-hidedelay');
    await expect(title.getByRole('link')).toHaveAttribute('href', '#osd-hidedelay');
    await expect(fact(page, 'osd.hideDelay', 'Type')).toHaveText('integer');
    await expect(fact(page, 'osd.hideDelay', 'Default')).toHaveText('2000');
    await expect(setting(page, 'osd.hideDelay').locator('dt')).toHaveText(['Type', 'Default']);
});

test('an empty default is shown as an empty string', async ({ page }) => {
    await page.goto(DASHBOARD);
    await expect(fact(page, 'services.weatherLocation', 'Default')).toHaveText('""');
});

test('fixed values are listed in quotes', async ({ page }) => {
    await page.goto(DASHBOARD);
    await expect(fact(page, 'services.dataUnits', 'Values').locator('code')).toHaveText([
        '"Binary"',
        '"Decimal"',
    ]);
});

test('settings that ignore monitors are marked', async ({ page }) => {
    await page.goto(OSD);
    await expect(setting(page, 'services.maxVolume')).toContainText('Global only');
    await expect(setting(page, 'osd.enabled')).not.toContainText('Global only');
});

test('the global only chip sits to the right of the name', async ({ page }) => {
    await page.goto(OSD);
    const option = setting(page, 'services.maxVolume');
    const chip = (await option.getByText('Global only').boundingBox())!;
    const title = (await option.getByRole('heading').boundingBox())!;
    const box = (await option.boundingBox())!;
    expect(title.height).toBe(26);
    expect(chip.x).toBeGreaterThan(title.x + title.width);
    expect(chip.x + chip.width).toBeCloseTo(box.x + box.width, 0);
    expect(chip.y + chip.height / 2).toBeCloseTo(title.y + title.height / 2, 0);
});

test('a link to a setting opens it below the nav', async ({ page }) => {
    await page.goto(`${OSD}#session-commands-logout`);
    const title = setting(page, 'session.commands.logout').getByRole('heading');
    await expect(title).toBeInViewport();
    expect((await title.boundingBox())!.y).toBeGreaterThanOrEqual(80);
});

test('settings fit a narrow phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(OSD);
    await expect(setting(page, 'osd.enabled')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
