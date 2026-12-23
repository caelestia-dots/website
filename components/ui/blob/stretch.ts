import { RIGID, type Rect, type Scene, type Shape } from './geometry';
import { isResting, restingSpring, stepSpring, type Spring } from './spring';

interface Position {
    x: number;
    y: number;
}

/** Relative to the border's right edge, so resizing or closing the edge gap is not movement. */
const position = ({ x, y, width, height }: Rect, frame: Rect): Position => ({
    x: x + width / 2 - frame.x - frame.width,
    y: y + height / 2,
});

const applyToContent = (root: Element, { name, rect, deform: { xx, xy, yy } }: Shape) => {
    const content = root.querySelector<HTMLElement>(
        `[data-blob-shape='${name}'] [data-blob-content]`
    );
    if (!content) return;
    const { offsetLeft, offsetTop, style } = content;
    const rigid = xx === 1 && xy === 0 && yy === 1;
    style.transformOrigin = `${rect.width / 2 - offsetLeft}px ${rect.height / 2 - offsetTop}px`;
    style.transform = rigid ? '' : `matrix(${xx}, ${xy}, ${xy}, ${yy}, 0, 0)`;
};

/** Stretches shapes, and their contents, along their own movement. */
export const createStretcher = (root: Element) => {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const springs = new Map<string, Spring>();
    const positions = new Map<string, Position>();
    let lastTime = 0;

    const advance = ({ name, rect, stretch }: Shape, frame: Rect, dt: number) => {
        const spring = springs.get(name) ?? restingSpring();
        const current = position(rect, frame);
        const previous = positions.get(name) ?? current;
        positions.set(name, current);
        const vx = (current.x - previous.x) / dt;
        const vy = (current.y - previous.y) / dt;
        const next = reducedMotion.matches
            ? restingSpring()
            : stepSpring(spring, vx, vy, dt, stretch);
        springs.set(name, next);
        return next.deform;
    };

    return {
        stretch: (scene: Scene): Scene => {
            const now = performance.now();
            const dt = (now - lastTime) / 1000;
            lastTime = now;
            const shapes = scene.shapes.map((shape) => {
                if (!shape.stretch) return shape;
                const stretched = { ...shape, deform: advance(shape, scene.frame, dt) };
                applyToContent(root, stretched);
                return stretched;
            });
            return { ...scene, shapes };
        },
        /** Forgets where shapes were, so their next position is not seen as movement. */
        forget: () => positions.clear(),
        isResting: () => [...springs.values()].every(isResting),
        reset: (scene: Scene) => {
            springs.clear();
            positions.clear();
            scene.shapes.forEach((shape) => applyToContent(root, { ...shape, deform: RIGID }));
        },
    };
};
