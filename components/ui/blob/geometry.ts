export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export type Radii = [tl: number, tr: number, br: number, bl: number];

/** A 9-sided cookie as wide as the shape's rect, with one scallop at the top before turning. */
export interface Cookie {
    /** How far the scallops cut in, as a fraction of the radius. 0 draws a rounded box instead. */
    depth: number;
    turn: number;
}

export const COOKIE_SIDES = 9;

export interface Shape {
    name: string;
    rect: Rect;
    radii: Radii;
    join: number;
    cookie: Cookie;
    excludes: string[];
}

export interface Scene {
    frame: Rect;
    frameRadius: number;
    shapes: Shape[];
}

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

const cookieDistance = (x: number, y: number, { rect, cookie: { depth, turn } }: Shape) => {
    const dx = x - rect.x - rect.width / 2;
    const dy = y - rect.y - rect.height / 2;
    const phase = COOKIE_SIDES * (Math.atan2(dx, -dy) - turn);
    const edge = 1 - depth + depth * Math.cos(phase);
    const slope = (COOKIE_SIDES * depth * Math.sin(phase)) / edge;
    return (Math.hypot(dx, dy) - (rect.width / 2) * edge) / Math.hypot(1, slope);
};

const shapeDistance = (x: number, y: number, shape: Shape) =>
    shape.cookie.depth ? cookieDistance(x, y, shape) : boxDistance(x, y, shape.rect);

/** 0 at a neighbour's edge, rising to 1 one join radius outside or inside it. */
const cornerFillFactor = (distance: number, join: number) =>
    join > 0 ? Math.max(smoothstep(0, join, distance), smoothstep(0, join, -distance)) : 1;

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
            cornerFillFactor(shapeDistance(x, y, other), Math.min(shape.join, other.join))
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
