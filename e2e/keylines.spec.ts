import { expect, test } from '@playwright/test';
import { arrange, GAP, mediaShift, slotsAt } from '../components/home/carousel/keylines';

const COUNT = 6;
const tracks = [
    { width: 1808, height: 758, visible: 5 },
    { width: 1276, height: 478, visible: 5 },
    { width: 640, height: 240, visible: 3 },
    { width: 308, height: 418, visible: 2 },
];
for (const { width, height, visible } of tracks) {
    test(`keylines at ${width}px`, () => {
        const layout = arrange(width, height);
        for (let focus = 0; focus < COUNT; focus++) {
            const shown = slotsAt(layout, COUNT, focus).filter((slot) => slot.width > GAP);
            expect(shown).toHaveLength(visible);
            expect(shown[Math.floor((visible - 1) / 2)].index).toBe(focus);
            const widths = shown.map((slot) => slot.width);
            if (visible > 2)
                widths.forEach((w, i) => expect(w).toBeCloseTo(widths[visible - 1 - i], 6));
        }
        for (let p = 0; p <= COUNT; p += 0.05) {
            const slots = slotsAt(layout, COUNT, p);
            expect(slots.reduce((sum, slot) => sum + slot.width, 0)).toBeCloseTo(width + GAP, 3);
            let x = 0;
            for (const slot of slots) {
                const seen = Math.max(0, slot.width - GAP);
                const shift = mediaShift(layout, seen, x + seen / 2, width);
                expect(Math.abs(shift)).toBeLessThanOrEqual((layout.large - seen) / 2 + 1e-6);
                x += slot.width;
            }
        }
    });
}
