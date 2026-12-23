import { measureScene } from './measure';
import { createRenderer } from './renderer';

const MAX_DPR = 2;
const IDLE_FRAMES = 10;
const READY = 'data-blob-ready';

/** Keeps a canvas drawn to match the blobs in its root. Returns a cleanup. */
export const mountSurface = (canvas: HTMLCanvasElement, drawFrame: boolean) => {
    const root = canvas.closest('[data-blob-root]')!;
    const renderer = createRenderer(canvas, drawFrame);
    if (!renderer) return () => {};

    let request = 0;
    let unchangedFrames = 0;
    let drawn = '';

    const render = () => {
        const dpr = Math.min(devicePixelRatio, MAX_DPR);
        const width = Math.round(canvas.clientWidth * dpr);
        const height = Math.round(canvas.clientHeight * dpr);
        const scene = measureScene(root, canvas);
        const { color } = getComputedStyle(canvas);
        const state = JSON.stringify([width, height, dpr, color, scene]);
        if (state === drawn) return false;
        drawn = state;
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        renderer.draw(scene, color, dpr);
        root.setAttribute(READY, '');
        return true;
    };

    const tick = () => {
        unchangedFrames = render() ? 0 : unchangedFrames + 1;
        request = unchangedFrames < IDLE_FRAMES ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
        unchangedFrames = 0;
        if (!request) request = requestAnimationFrame(tick);
    };

    const resizes = new ResizeObserver(() => {
        render();
        wake();
    });
    resizes.observe(canvas);
    root.querySelectorAll('[data-blob-frame], [data-blob-shape]').forEach((element) =>
        resizes.observe(element)
    );
    document.addEventListener('transitionrun', wake);

    return () => {
        cancelAnimationFrame(request);
        resizes.disconnect();
        document.removeEventListener('transitionrun', wake);
        root.removeAttribute(READY);
        renderer.dispose();
    };
};
