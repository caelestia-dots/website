export const GAP = 8;
export const RADIUS = 28;
export const BOUNCE = 0.5;
const SMALL = 56 + GAP;
const MIN_SIDE = 40 + GAP;

export interface Layout {
    large: number;
    slots: number[];
    active: number;
}

export function arrange(width: number, maxHeight: number): Layout {
    const tallest = (maxHeight * 16) / 9;
    if (width < 600) {
        const large = Math.min(tallest, width - MIN_SIDE);
        return { large, slots: [large + GAP, width - large], active: 0 };
    }

    const large = Math.min(tallest, width - 2 * MIN_SIDE);
    const side = (width - large) / 2;
    if (side < 184) return { large, slots: [side, large + GAP, side], active: 1 };
    const medium = side - SMALL;
    return { large, slots: [SMALL, medium, large + GAP, medium, SMALL], active: 2 };
}

export const wrap = (index: number, count: number) => ((index % count) + count) % count;

export const offsetFrom = (position: number, index: number, count: number) =>
    wrap(index - position + count / 2, count) - count / 2;

function widthAt({ slots, active }: Layout, offset: number) {
    const place = offset + active;
    const from = Math.floor(place);
    const [a, b] = [slots[from] ?? 0, slots[from + 1] ?? 0];
    return a + (b - a) * (place - from);
}

export function slotsAt(layout: Layout, count: number, position: number, overshoot = 0) {
    const direction = Math.sign(overshoot);
    const rest = Math.round(position - overshoot);
    const [behind, ahead] = [widthAt(layout, -direction), widthAt(layout, direction)];
    const growth = widthAt(layout, direction - overshoot) - ahead;
    const push =
        behind && ahead ? Math.max(0, Math.abs(overshoot) * (BOUNCE * layout.large - behind)) : 0;
    const settled = (index: number, width: number) => {
        if (index === wrap(rest, count)) return width + growth;
        if (index === wrap(rest + direction, count)) return width - growth + push;
        if (index === wrap(rest - direction, count)) return width - push;
        return width;
    };

    return Array.from({ length: count }, (_, index) => ({
        index,
        offset: offsetFrom(position, index, count),
    }))
        .sort((a, b) => a.offset - b.offset)
        .map(({ index, offset }) => ({
            index,
            offset,
            width: settled(index, widthAt(layout, offset)),
        }));
}

export function mediaShift({ large }: Layout, visible: number, centre: number, width: number) {
    const offset = Math.max(-1, Math.min(1, (centre * 2) / width - 1));
    return -offset * 0.3 * (large - visible);
}
