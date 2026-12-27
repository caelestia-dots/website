/** Matches --motion-extra-slow-effects. */
export const GLIDE = { duration: 600, easing: 'cubic-bezier(0.34, 0.88, 0.34, 1)' };

/** Matches --motion-slow-effects. */
export const FADE = { duration: 300, easing: 'cubic-bezier(0.34, 0.88, 0.34, 1)' };

/** Ends the running glide, if any, leaving the scroll where it is. */
export let stopGlide = () => {};

/** Eases the scroll from an earlier position to the current one, until the user scrolls. */
export const glideScroll = (from: number, alongside: Animation[] = []) => {
    stopGlide();
    const to = scrollY;
    const clock = document.documentElement.animate([], GLIDE);
    const listeners = new AbortController();
    stopGlide = () => {
        listeners.abort();
        [clock, ...alongside].forEach((animation) => animation.cancel());
    };
    for (const type of ['wheel', 'touchmove', 'keydown'])
        addEventListener(type, stopGlide, { passive: true, signal: listeners.signal });

    const step = () => {
        if (listeners.signal.aborted) return;
        const progress = clock.effect!.getComputedTiming().progress ?? 1;
        if (from !== to) scrollTo({ top: from + (to - from) * progress, behavior: 'instant' });
        if (progress < 1) requestAnimationFrame(step);
        else stopGlide();
    };
    step();
};
