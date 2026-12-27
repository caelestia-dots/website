import type { useRouter } from 'next/navigation';

type Router = ReturnType<typeof useRouter>;

export interface Point {
    x: number;
    y: number;
}

/** The parts of the Navigation API used here, which TypeScript has no types for yet. */
interface Navigation extends EventTarget {
    currentEntry: NavigationHistoryEntry;
}

interface NavigateEvent extends Event {
    navigationType: 'push' | 'replace' | 'reload' | 'traverse';
    canIntercept: boolean;
    hasUAVisualTransition: boolean;
    destination: { url: string; key: string; index: number };
    intercept(options: { scroll: 'manual' }): void;
}

/** How far each history entry was scrolled, as the browser only notes it once the page is gone. */
const positions = new Map<string, number>();
/** Where the page behind each history entry grew from. */
const origins = new Map<string, Point>();
let router: Router | undefined;
let destinationKey: string | undefined;
let intercepted = false;
let goingBack = false;
/** Where the old page is scrolled to while going back or forward from it. */
let leftAt: number | undefined;

const navigation = () => (window as unknown as { navigation?: Navigation }).navigation;
const isHome = (url: string) => new URL(url).pathname === '/';

const interceptTraversal = (event: NavigateEvent, onTraverse: (origin?: Point) => void) => {
    const { navigationType, canIntercept, hasUAVisualTransition, destination } = event;
    const { key, index } = navigation()!.currentEntry;
    if (navigationType === 'traverse') {
        positions.set(key, scrollY);
        goingBack = destination.index < index;
        onTraverse(origins.get(goingBack ? key : destination.key));
    } else if (!positions.has(key)) positions.set(key, 0);
    if (navigationType !== 'replace') destinationKey = undefined;
    intercepted =
        navigationType === 'traverse' &&
        canIntercept &&
        !hasUAVisualTransition &&
        !!router &&
        positions.has(destination.key) &&
        isHome(location.href) !== isHome(destination.url);
    if (!intercepted) return;
    destinationKey = destination.key;
    leftAt = scrollY;
    event.intercept({ scroll: 'manual' });
};

const recordScroll = () => {
    if (!destinationKey) {
        positions.set(navigation()!.currentEntry.key, scrollY);
        return;
    }
    // Firefox restores the scroll right away regardless, which would move the old page.
    if (leftAt !== undefined) scrollTo({ top: leftAt, behavior: 'instant' });
    leftAt = undefined;
};

/** Next would go back without a transition, and React skips those started during a popstate. */
const replacePopState = (event: PopStateEvent) => {
    if (!intercepted) return;
    intercepted = false;
    event.stopImmediatePropagation();
    const transitionTypes = goingBack ? ['back'] : [];
    setTimeout(() => router!.replace(location.href, { scroll: false, transitionTypes }));
};

/** Lets going back and forward between home and the docs animate, where the browser can. */
export const animateTraversals = (onTraverse: (origin?: Point) => void) => {
    const history = navigation();
    if (!history) return;
    history.addEventListener('navigate', (event) =>
        interceptTraversal(event as NavigateEvent, onTraverse)
    );
    addEventListener('popstate', replacePopState, { capture: true });
    addEventListener('scroll', recordScroll, { passive: true });
};

/** Restores the scroll after going back or forward, or else notes which link led to the page. */
export const enterPage = (currentRouter: Router, origin?: Point) => {
    router = currentRouter;
    const key = navigation()?.currentEntry.key;
    if (key && key === destinationKey) scrollTo({ top: positions.get(key), behavior: 'instant' });
    else if (key && origin) origins.set(key, origin);
    destinationKey = undefined;
    leftAt = undefined;
};
