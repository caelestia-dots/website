import { expect, test, type Page } from '@playwright/test';
import { GROUPS } from '../lib/docs/groups';

const main = (page: Page) => page.getByRole('main');
const cards = (page: Page) =>
    main(page)
        .getByRole('listitem')
        .filter({ has: page.locator('h2') });

const cardBoxes = async (page: Page) =>
    Promise.all((await cards(page).all()).map(async (card) => (await card.boundingBox())!));

const role = (page: Page, name: string) =>
    page.evaluate(
        (name) => getComputedStyle(document.documentElement).getPropertyValue(name),
        `--m3${name}`
    );

test('lists every group and page in order', async ({ page }) => {
    await page.goto('/docs');
    await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(
        GROUPS.map(({ title }) => title)
    );
    const links = main(page).getByRole('link');
    expect(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')))).toEqual(
        GROUPS.flatMap(({ id, pages }) => pages.map((name) => `/docs/${id}/${name}`))
    );
});

test('cards fill a row of two and a row of three', async ({ page }) => {
    await page.goto('/docs');
    const boxes = await cardBoxes(page);
    const rows = [boxes.slice(0, 2), boxes.slice(2)];
    expect(rows.map((row) => row.length)).toEqual([2, 3]);
    for (const row of rows) {
        expect(new Set(row.map(({ y }) => y)).size).toBe(1);
        expect(new Set(row.map(({ height }) => Math.round(height))).size).toBe(1);
        const last = row.at(-1)!;
        expect(last.x + last.width - row[0].x).toBeCloseTo(1200, 0);
    }
    expect(rows[1][0].y).toBeGreaterThan(rows[0][0].y);
});

test('only the first card and its first link stand out', async ({ page }) => {
    await page.goto('/docs');
    const backgrounds = (await cards(page).all()).map((card) =>
        card.evaluate((element) => getComputedStyle(element).backgroundColor)
    );
    const container = await role(page, 'surfaceContainer');
    expect(await Promise.all(backgrounds)).toEqual([
        await role(page, 'primaryContainer'),
        ...Array(4).fill(container),
    ]);
    const primary = await role(page, 'primary');
    const highlighted = await main(page)
        .getByRole('link')
        .evaluateAll(
            (all, primary) =>
                all
                    .filter((a) => getComputedStyle(a).backgroundColor === primary)
                    .map((a) => a.textContent),
            primary
        );
    expect(highlighted).toEqual(['Installation']);
});

test('cards stack on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 412, height: 917 });
    await page.goto('/docs');
    const boxes = await cardBoxes(page);
    expect(boxes).toHaveLength(5);
    expect(new Set(boxes.map(({ x, width }) => `${x} ${width}`)).size).toBe(1);
    expect(boxes[0]).toMatchObject({ x: 24, width: 364 });
});

test('hovering a card morphs its shape only on the first one', async ({ page }) => {
    await page.goto('/docs');
    for (const [i, card] of (await cards(page).all()).entries()) {
        const outline = () =>
            card
                .getByTestId('card-shape')
                .evaluate((element) => getComputedStyle(element, '::before').clipPath);
        await page.mouse.move(0, 0);
        const resting = await outline();
        await card.hover({ position: { x: 10, y: 100 } });
        if (i > 0) {
            expect(resting).toBe('none');
            expect(await outline()).toBe('none');
            continue;
        }
        const commands = (path: string) => path.replace(/[^A-Z]/g, '');
        expect(commands(resting)).toMatch(/^MC+Z$/);
        await expect.poll(outline).not.toBe(resting);
        expect(commands(await outline())).toBe(commands(resting));
        await expect
            .poll(() =>
                card
                    .getByTestId('card-shape')
                    .evaluate((element) => getComputedStyle(element, '::before').rotate)
            )
            .toBe('90deg');
    }
});

test('cards have a hover layer and a ripple, apart from their page links', async ({ page }) => {
    await page.goto('/docs');
    const card = cards(page).nth(1);
    const cover = card.locator('a[aria-hidden]');
    const ripple = cover.locator('[data-ripple]');
    const layer = () => cover.evaluate((element) => getComputedStyle(element, '::after').opacity);
    expect(await cover.boundingBox()).toEqual(await card.boundingBox());
    await card.hover({ position: { x: 10, y: 100 } });
    await expect.poll(layer).toBe('0.08');
    await page.mouse.down();
    await expect(ripple).toHaveCSS('opacity', '0.1');
    await page.mouse.move(0, 0);
    await page.mouse.up();
    await expect(ripple).toHaveCSS('opacity', '0');
    await card.getByRole('link').nth(1).hover();
    await expect.poll(layer).toBe('0');
});

for (const [i, { id, title, pages }] of GROUPS.entries()) {
    test(`clicking the ${title} card opens its first page`, async ({ page }) => {
        await page.goto('/docs');
        const box = (await cards(page).nth(i).boundingBox())!;
        await page.mouse.click(box.x + 10, box.y + 100);
        await expect(page).toHaveURL(`/docs/${id}/${pages[0]}`);
    });
}

test('page links on a card still open their own page', async ({ page }) => {
    await page.goto('/docs');
    await cards(page).nth(1).getByRole('link').nth(1).click();
    const { id, pages } = GROUPS[1];
    await expect(page).toHaveURL(`/docs/${id}/${pages[1]}`);
});
