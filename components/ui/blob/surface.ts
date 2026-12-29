import { measureScene, READY } from './measure';
import { createRenderer } from './renderer';
import { createStretcher } from './stretch';

const MAX_DPR = 2;
const IDLE_FRAMES = 10;
const STATE_ATTRIBUTES = ['data-open', 'data-past-hero', 'data-theme', 'data-scheme'];

/** Keeps a canvas drawn to match the blobs in its root. Returns a cleanup. */
export const mountSurface = (canvas: HTMLCanvasElement, drawFrame: boolean) => {
    const root = canvas.closest<HTMLElement>('[data-blob-root]')!;
    let renderer = createRenderer(canvas, drawFrame);
    if (!renderer) return () => {};

    const forcedColours = matchMedia('(forced-colors: active)');
    const stretcher = createStretcher(root);
    let request = 0;
    let unchangedFrames = 0;
    let drawn = '';

    const showFallback = () => {
        drawn = '';
        root.removeAttribute(READY);
        stretcher.reset(measureScene(root, canvas));
    };

    const render = () => {
        if (!renderer || !canvas.isConnected) return false;
        if (forcedColours.matches) {
            if (root.hasAttribute(READY)) showFallback();
            return false;
        }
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

    const onLost = (event: Event) => {
        event.preventDefault();
        renderer = null;
        showFallback();
    };

    const onRestored = () => {
        renderer = createRenderer(canvas, drawFrame);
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
    // Without motion nothing transitions, so state changes have to wake the loop themselves.
    const states = new MutationObserver(wake);
    states.observe(document.documentElement, { subtree: true, attributeFilter: STATE_ATTRIBUTES });
    document.addEventListener('transitionrun', wake);
    forcedColours.addEventListener('change', wake);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    render();

    return () => {
        cancelAnimationFrame(request);
        resizes.disconnect();
        states.disconnect();
        document.removeEventListener('transitionrun', wake);
        forcedColours.removeEventListener('change', wake);
        canvas.removeEventListener('webglcontextlost', onLost);
        canvas.removeEventListener('webglcontextrestored', onRestored);
        showFallback();
        renderer?.dispose();
    };
};
