import { expect, test, type Page } from '@playwright/test';

const INSTALL = '/docs/getting-started/install';

const nav = (page: Page) => page.getByRole('navigation', { name: 'Main', exact: true });

const link = (page: Page, name: string) => nav(page).getByRole('link', { name, exact: true });

const expectPrimary = async (page: Page, primary: string, tonal: string) => {
    const expectColour = async (name: string, role: string) => {
        const difference = () =>
            link(page, name).evaluate((element, role) => {
                const context = document.createElement('canvas').getContext('2d')!;
                const pixel = (colour: string) => {
                    context.fillStyle = colour;
                    context.fillRect(0, 0, 1, 1);
                    return [...context.getImageData(0, 0, 1, 1).data];
                };
                const wanted = pixel(
                    getComputedStyle(document.documentElement).getPropertyValue(role)
                );
                const actual = pixel(getComputedStyle(element).backgroundColor);
                return Math.max(...actual.map((value, index) => Math.abs(value - wanted[index])));
            }, role);
        await expect.poll(difference).toBeLessThanOrEqual(1);
    };
    await expectColour(primary, '--m3primary');
    await expectColour(tonal, '--m3secondaryContainer');
};

for (const [path, primary, tonal] of [
    ['/', 'Install', 'Docs'],
    [INSTALL, 'Install', 'Docs'],
    ['/docs', 'Docs', 'Install'],
    ['/docs/configuring/shell', 'Docs', 'Install'],
])
    test(`${primary} is the primary button on ${path}`, async ({ page }) => {
        await page.goto(path);
        await expectPrimary(page, primary, tonal);
    });

for (const [path, current] of [
    ['/', []],
    [INSTALL, ['Install']],
    ['/docs', ['Docs']],
    ['/docs/configuring/shell', []],
] as const)
    test(`nav marks the current page on ${path}`, async ({ page }) => {
        await page.goto(path);
        await expect(nav(page).getByRole('link', { name: 'Docs', exact: true })).toBeVisible();
        const marked = nav(page).locator('[aria-current="page"]');
        await expect(marked).toHaveText([...current]);
    });

test('the primary button swaps without a page load', async ({ page }) => {
    await page.goto(INSTALL);
    await page.evaluate(() => (document.documentElement.dataset.kept = 'true'));
    await nav(page).getByRole('link', { name: 'Docs', exact: true }).click();
    await expect(page).toHaveURL('/docs');
    await expectPrimary(page, 'Docs', 'Install');
    await expect(page.locator('html')).toHaveAttribute('data-kept', 'true');
});

for (const path of ['/', INSTALL])
    test(`the buttons animate their colours and radius from ${path}`, async ({ page }) => {
        await page.goto(path);
        await expectPrimary(page, 'Install', 'Docs');
        await page.evaluate(() => {
            const seen: Record<string, number> = {};
            Object.assign(window, { seen });
            document.addEventListener('transitionrun', (event) => {
                const label = (event.target as Element).getAttribute('aria-label');
                const animation = (event.target as Element)
                    .getAnimations()
                    .find(
                        (item) => (item as CSSTransition).transitionProperty === event.propertyName
                    );
                if (label && animation)
                    seen[`${label} ${event.propertyName}`] = Number(
                        animation.effect!.getTiming().duration
                    );
            });
        });
        await link(page, 'Docs').click();
        await expect(page).toHaveURL('/docs');
        await expectPrimary(page, 'Docs', 'Install');
        const seen = await page.evaluate(
            () => (window as unknown as { seen: Record<string, number> }).seen
        );
        expect(seen).toMatchObject({
            'Install --mix': 300,
            'Docs --mix': 300,
            'Install border-top-right-radius': 200,
            'Docs border-top-left-radius': 200,
        });
    });
