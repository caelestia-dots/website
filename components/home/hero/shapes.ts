import { OUTLINES } from './outlines';
import type { Point, Ripple } from './ripples';

export type Outline = keyof typeof OUTLINES;
export type ShapeLayer = { opacity: number; blend: number; shapes: { outline: Outline }[] };
export type Placement = [x: number, y: number, size: number, angle: number];
export type Frame = {
    width: number;
    height: number;
    ratio: number;
    scale: number;
    colours: string[];
    placements: Placement[];
    ripples: Ripple[];
    now: number;
};
export type ShapeRenderer = {
    draw: (ctx: CanvasRenderingContext2D, frame: Frame) => void;
    dispose: () => void;
};

const OUTLINE_SIZE = 100;

const cubicAt = (a: number, b: number, c: number, d: number, t: number) =>
    (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;

export const sampleOutline = (outline: Outline, pointCount: number) => {
    const coords = OUTLINES[outline]
        .match(/[\d.-]+/g)!
        .map((value) => Number(value) / OUTLINE_SIZE - 0.5);
    const curves = (coords.length - 2) / 6;
    const steps = Math.ceil(pointCount / curves);
    return Array.from({ length: curves * steps }, (_, i): Point => {
        const [x0, y0, x1, y1, x2, y2, x3, y3] = coords.slice(Math.floor(i / steps) * 6);
        const t = (i % steps) / steps;
        return [cubicAt(x0, x1, x2, x3, t), cubicAt(y0, y1, y2, y3, t)];
    });
};
