import { RIGID, type Radii, type Rect, type Scene, type Shape } from './geometry';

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

const measureShape = (element: HTMLElement, origin: DOMRect): Shape => {
    const style = getComputedStyle(element);
    const rect = measureRect(element, origin);
    const radii: Radii = [
        length(style.borderTopLeftRadius),
        length(style.borderTopRightRadius),
        length(style.borderBottomRightRadius),
        length(style.borderBottomLeftRadius),
    ];
    return {
        name: element.dataset.blobShape!,
        rect: { ...rect, width: rect.width + length(style.getPropertyValue('--bleed-right')) },
        radii,
        join: length(style.getPropertyValue('--join')),
        stretch: length(style.getPropertyValue('--stretch')),
        deform: RIGID,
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
