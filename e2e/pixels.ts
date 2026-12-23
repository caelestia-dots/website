import type { Page } from '@playwright/test';

export type Point = [x: number, y: number];
export type Colour = [r: number, g: number, b: number];

export const pixels = async (page: Page, points: Point[]): Promise<Colour[]> => {
    const image = (await page.screenshot()).toString('base64');
    return page.evaluate(
        async ({ image, points }) => {
            const bitmap = new Image();
            bitmap.src = `data:image/png;base64,${image}`;
            await bitmap.decode();
            const canvas = document.createElement('canvas');
            canvas.width = bitmap.width;
            canvas.height = bitmap.height;
            const context = canvas.getContext('2d')!;
            context.drawImage(bitmap, 0, 0);
            return points.map(([x, y]) => {
                const [r, g, b] = context.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
                return [r, g, b] as [number, number, number];
            });
        },
        { image, points }
    );
};
