export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export type Radii = [tl: number, tr: number, br: number, bl: number];

export interface Deform {
    xx: number;
    xy: number;
    yy: number;
}

export interface Shape {
    name: string;
    rect: Rect;
    radii: Radii;
    join: number;
    stretch: number;
    deform: Deform;
    excludes: string[];
}

export interface Scene {
    frame: Rect;
    frameRadius: number;
    /** Thickness of the border to the right of the frame. */
    border: number;
    shapes: Shape[];
    /** How many trailing shapes belong to another canvas, and show only inside the border. */
    guests: number;
}

export const RIGID: Deform = { xx: 1, xy: 0, yy: 1 };

export const isExcluded = (a: Shape, b: Shape) =>
    a.excludes.includes(b.name) || b.excludes.includes(a.name);

const smoothstep = (from: number, to: number, value: number) => {
    const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
    return t * t * (3 - 2 * t);
};

const boxDistance = (x: number, y: number, { x: left, y: top, width, height }: Rect) => {
    const dx = Math.abs(x - left - width / 2) - width / 2;
    const dy = Math.abs(y - top - height / 2) - height / 2;
    return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0);
};

/** 0 at a neighbour's edge, rising to 1 one join radius outside or inside it. */
const cornerFillFactor = (distance: number, join: number) =>
    join > 0 ? Math.max(smoothstep(0, join, distance), smoothstep(0, join, -distance)) : 1;

/** Half the size of a shape's bounds once stretched. */
export const stretchedHalfSize = ({ rect, deform: { xx, xy, yy } }: Shape) => ({
    x: (Math.abs(xx) * rect.width + Math.abs(xy) * rect.height) / 2,
    y: (Math.abs(xy) * rect.width + Math.abs(yy) * rect.height) / 2,
});

/** How far the right border recedes from a shape hidden just behind it, offsetting their blend. */
export const borderInset = (shape: Shape, { frame, border }: Scene) => {
    const { rect, join } = shape;
    const left = rect.x + rect.width / 2 - stretchedHalfSize(shape).x;
    const depth = left - frame.x - frame.width;
    const onset = (join * (2 - Math.SQRT2)) / 2;
    const receded = Math.min(Math.max(depth - onset, 0), border);
    return receded * (1 - smoothstep(join / 2, join, depth));
};

const corners = ({ x, y, width, height }: Rect) => [
    [x, y],
    [x + width, y],
    [x + width, y + height],
    [x, y + height],
];

const fillCorners = (shape: Shape, neighbours: Shape[]): Shape => ({
    ...shape,
    radii: corners(shape.rect).map(([x, y], i) => {
        const factors = neighbours.map((other) =>
            cornerFillFactor(boxDistance(x, y, other.rect), Math.min(shape.join, other.join))
        );
        return shape.radii[i] * Math.min(1, ...factors);
    }) as Radii,
});

export const resolveScene = (scene: Scene): Scene => ({
    ...scene,
    shapes: scene.shapes.map((shape) =>
        fillCorners(
            shape,
            scene.shapes.filter((other) => other !== shape && !isExcluded(shape, other))
        )
    ),
});
