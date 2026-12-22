export const GAP = 8;
const SMALL = 56;
const MIN_SMALL = 40;

export interface Layout {
    large: number;
    slots: number;
    others: number[];
}

export function arrange(width: number, maxHeight: number, count: number): Layout {
    const compact = width < 600;
    const reserved = (compact ? 1 : 2) * (MIN_SMALL + GAP);
    const large = Math.min((maxHeight * 16) / 9, width - reserved);
    const rest = width - large;
    if (compact) return { large, slots: Math.min(2, count), others: [rest] };

    const side = rest / 2;
    if (side < 184) return { large, slots: 3, others: [side, side] };
    const small = SMALL + GAP;
    const medium = side - small;
    return { large, slots: 5, others: [medium, medium, small, small] };
}

function restingWidths({ large, slots, others }: Layout, count: number, focus: number) {
    const before = slots === 2 ? 0 : (slots - 1) / 2;
    const start = Math.max(0, Math.min(focus - before, count - slots));
    const widths = Array<number>(count).fill(0);
    widths[focus] = large + GAP;
    Array.from({ length: slots }, (_, i) => start + i)
        .filter((i) => i !== focus)
        .sort((a, b) => Math.abs(a - focus) - Math.abs(b - focus))
        .forEach((i, rank) => (widths[i] = others[rank]));
    return widths;
}

export function widthsAt(layout: Layout, count: number, position: number) {
    const from = Math.floor(position);
    const a = restingWidths(layout, count, from);
    const b = restingWidths(layout, count, Math.min(from + 1, count - 1));
    return a.map((w, i) => w + (b[i] - w) * (position - from));
}

export function mediaShift({ large }: Layout, visible: number, centre: number, width: number) {
    const offset = Math.max(-1, Math.min(1, (centre * 2) / width - 1));
    return -offset * 0.3 * (large - visible);
}
