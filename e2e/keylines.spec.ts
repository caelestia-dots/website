import { expect, test } from '@playwright/test';
import { arrange, mediaShift, widthsAt } from '../components/home/carousel/keylines';

const COUNT = 6;
const tracks = [
    { width: 1808, height: 758, slots: 5 },
    { width: 1168, height: 398, slots: 5 },
    { width: 770, height: 240, slots: 3 },
    { width: 308, height: 418, slots: 2 },
];
for (const { width, height, slots } of tracks) {
    test(`keylines at ${width}px`, () => {
        const layout = arrange(width, height, COUNT);
        expect(layout.slots).toBe(slots);
        for (let p = 0; p <= COUNT - 1; p += 0.05) {
            const widths = widthsAt(layout, COUNT, p);
            expect(widths.reduce((a, b) => a + b, 0)).toBeCloseTo(width + 8, 3);
            let x = 0;
            for (const w of widths) {
                const visible = Math.max(0, w - 8);
                const shift = mediaShift(layout, visible, x + visible / 2, width);
                expect(Math.abs(shift)).toBeLessThanOrEqual((layout.large - visible) / 2 + 1e-6);
                x += w;
            }
        }
    });
}
