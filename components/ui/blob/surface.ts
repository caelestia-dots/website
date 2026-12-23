import { measureScene } from './measure';
import { createRenderer } from './renderer';
import { createStretcher } from './stretch';

const MAX_DPR = 2;
const IDLE_FRAMES = 10;
const READY = 'data-blob-ready';

/** Keeps a canvas drawn to match the blobs in its root. Returns a cleanup. */
export const mountSurface = (canvas: HTMLCanvasElement, drawFrame: boolean) => {
    const root = canvas.closest('[data-blob-root]')!;
    let renderer = createRenderer(canvas, drawFrame);
    if (!renderer) return () => {};

    const stretcher = createStretcher(root);
    let request = 0;
    let unchangedFrames = 0;
    let drawn = '';

    const render = () => {
        if (!renderer) return false;
        const dpr = Math.min(devicePixelRatio, MAX_DPR);
        const width = Math.round(canvas.clientWidth * dpr);
        const height = Math.round(canvas.clientHeight * dpr);
        const resized = canvas.width !== width || canvas.height !== height;
        if (resized) stretcher.forget();
        const scene = stretcher.stretch(measureScene(root, canvas));
        const { color } = getComputedStyle(canvas);
        const state = JSON.stringify([width, height, dpr, color, scene]);
        if (state === drawn) return false;
        drawn = state;
        if (resized) Object.assign(canvas, { width, height });
        renderer.draw(scene, color, dpr);
        root.setAttribute(READY, '');
        return true;
    };

    const tick = () => {
        unchangedFrames = render() ? 0 : unchangedFrames + 1;
        const settled = unchangedFrames >= IDLE_FRAMES && stretcher.isResting();
        request = settled ? 0 : requestAnimationFrame(tick);
        if (settled) stretcher.forget();
    };

    const wake = () => {
        unchangedFrames = 0;
        if (!request) request = requestAnimationFrame(tick);
    };

    const showFallback = () => {
        root.removeAttribute(READY);
        stretcher.reset(measureScene(root, canvas));
    };

    const onLost = (event: Event) => {
        event.preventDefault();
        renderer = null;
        showFallback();
    };

    const onRestored = () => {
        renderer = createRenderer(canvas, drawFrame);
        drawn = '';
        wake();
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
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);

    return () => {
        cancelAnimationFrame(request);
        resizes.disconnect();
        document.removeEventListener('transitionrun', wake);
        canvas.removeEventListener('webglcontextlost', onLost);
        canvas.removeEventListener('webglcontextrestored', onRestored);
        showFallback();
        renderer?.dispose();
    };
};
