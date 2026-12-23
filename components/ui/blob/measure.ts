import { borderInset, RIGID, type Radii, type Rect, type Scene, type Shape } from './geometry';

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

/** Another canvas's shape, with the stretch that canvas has already given its contents. */
const measureGuest = (element: HTMLElement, origin: DOMRect): Shape => {
    const content = element.querySelector('[data-blob-content]');
    const { a, b, d } = new DOMMatrix(content ? getComputedStyle(content).transform : '');
    return { ...measureShape(element, origin), stretch: 0, deform: { xx: a, xy: b, yy: d } };
};

const measureGuests = (root: HTMLElement, origin: DOMRect): Shape[] => {
    const host = root.dataset.blobGuests && document.querySelector(root.dataset.blobGuests);
    if (!host || !host.hasAttribute(READY)) return [];
    const shapes = host.querySelectorAll<HTMLElement>('[data-blob-shape]');
    return [...shapes].map((element) => measureGuest(element, origin));
};

export const measureScene = (root: HTMLElement, canvas: HTMLCanvasElement): Scene => {
    const origin = canvas.getBoundingClientRect();
    const frameElement = root.querySelector('[data-blob-frame]')!;
    const frame = measureRect(frameElement, origin);
    const right = root.getBoundingClientRect().right - origin.x;
    const own = root.querySelectorAll<HTMLElement>('[data-blob-shape]');
    const scene: Scene = {
        frame,
        frameRadius: length(getComputedStyle(frameElement).borderTopLeftRadius),
        border: round(right - frame.x - frame.width),
        shapes: [...own].map((element) => measureShape(element, origin)),
        guests: 0,
    };
    const guests = measureGuests(root, origin);
    if (!guests.some((guest) => borderInset(guest, scene) > 0)) return scene;
    return { ...scene, shapes: [...scene.shapes, ...guests], guests: guests.length };
};
