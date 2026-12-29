import { type Radii, type Rect, type Scene, type Shape } from './geometry';

export const READY = 'data-blob-ready';

const PRECISION = 100;

const round = (value: number) => Math.round(value * PRECISION) / PRECISION;

const length = (value: string) => parseFloat(value) || 0;

const measureRect = (element: Element, origin: DOMRect): Rect => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return {
        x: round(x - origin.x),
        y: round(y - origin.y),
        width: round(width),
        height: round(height),
    };
};

/** A turned element measures wider than it is, but keeps its centre. */
const unturned = ({ x, y, width, height }: Rect, size: number): Rect => ({
    x: x + (width - size) / 2,
    y: y + (height - size) / 2,
    width: size,
    height: size,
});

const measureShape = (element: HTMLElement, origin: DOMRect): Shape => {
    const style = getComputedStyle(element);
    const rect = measureRect(element, origin);
    const radii: Radii = [
        length(style.borderTopLeftRadius),
        length(style.borderTopRightRadius),
        length(style.borderBottomRightRadius),
        length(style.borderBottomLeftRadius),
    ];
    const cookie = {
        depth: length(style.getPropertyValue('--cookie-depth')),
        turn: (length(style.getPropertyValue('--cookie-turn')) * Math.PI) / 180,
    };
    return {
        name: element.dataset.blobShape!,
        rect: cookie.depth ? unturned(rect, length(style.width)) : rect,
        radii,
        join: length(style.getPropertyValue('--join')),
        cookie,
        excludes: element.dataset.blobExclude?.split(' ') ?? [],
    };
};

export const measureScene = (root: HTMLElement, canvas: HTMLCanvasElement): Scene => {
    const origin = canvas.getBoundingClientRect();
    const frame = root.querySelector('[data-blob-frame]')!;
    const shapes = root.querySelectorAll<HTMLElement>('[data-blob-shape]');
    return {
        frame: measureRect(frame, origin),
        frameRadius: length(getComputedStyle(frame).borderTopLeftRadius),
        shapes: [...shapes].map((element) => measureShape(element, origin)),
    };
};
