'use client';

import { Component, createRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import styles from './page-swap.module.scss';
import { GROUPS } from '@/lib/docs/groups';

const ORDER = GROUPS.flatMap(({ id, pages }) => pages.map((page) => `/docs/${id}/${page}`));

interface SwapProps {
  path: string;
  children: ReactNode;
}

interface SwapState {
  path: string;
  /** Unset until the page changes, so the first one does not animate. */
  direction?: 'up' | 'down';
}

interface Part {
  element: HTMLElement;
  rect: DOMRect;
  opacity: string;
}

interface OldPage {
  parts: Part[];
  frame: DOMRect;
}

/** Matches --motion-extra-slow-effects. */
const GLIDE = { duration: 600, easing: 'cubic-bezier(0.34, 0.88, 0.34, 1)' };

const fadeOut = ({ element, rect, opacity }: Part, frame: DOMRect, layer: HTMLElement) => {
  const copy = element.cloneNode(true) as HTMLElement;
  Object.assign(copy.style, {
    top: `${rect.top - frame.top}px`,
    left: `${rect.left - frame.left}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    opacity,
  });
  layer.append(copy);
  Promise.allSettled(copy.getAnimations().map(({ finished }) => finished)).then(() =>
    copy.remove()
  );
};

/** Eases the scroll and the height of the frame from the old page's, until the user scrolls. */
const glide = (frame: HTMLElement, page: Element, old: DOMRect) => {
  const now = frame.getBoundingClientRect();
  const top = now.top + scrollY;
  const from = top - old.top;
  const to = scrollY;
  // Past the window the footer is out of sight, and going further would only rush it.
  const heights = [
    Math.min(old.height, from + innerHeight - top),
    Math.min(now.height, to + innerHeight - top),
  ].map((height) => `${height}px`);
  const layout = frame.parentElement!;
  const full = `${layout.offsetHeight}px`;
  const animation = frame.animate({ minHeight: heights, maxHeight: heights }, GLIDE);
  const room = [
    // Keeps the sticky columns in place while the scroll is still beyond the new page.
    page.animate({ minHeight: heights }, GLIDE),
    // Lets the user scroll as far as the new page goes.
    layout.animate({ minHeight: [full, full] }, GLIDE),
  ];

  const listeners = new AbortController();
  const stop = () => {
    listeners.abort();
    [animation, ...room].forEach((each) => each.cancel());
  };
  for (const type of ['wheel', 'touchmove', 'keydown'])
    addEventListener(type, stop, { passive: true, signal: listeners.signal });

  const step = () => {
    if (listeners.signal.aborted) return;
    const progress = animation.effect!.getComputedTiming().progress ?? 1;
    if (from !== to) scrollTo({ top: from + (to - from) * progress, behavior: 'instant' });
    if (progress < 1) requestAnimationFrame(step);
    else stop();
  };
  step();
  return stop;
};

/** A class, as only getSnapshotBeforeUpdate can measure the old page before it goes. */
class Swap extends Component<SwapProps, SwapState> {
  state: SwapState = { path: this.props.path };
  content = createRef<HTMLDivElement>();
  leaving = createRef<HTMLDivElement>();
  stop = () => {};

  get frame() {
    return this.content.current!.closest('main')!;
  }

  static getDerivedStateFromProps({ path }: SwapProps, state: SwapState): SwapState | null {
    if (path === state.path) return null;
    return { path, direction: ORDER.indexOf(path) > ORDER.indexOf(state.path) ? 'down' : 'up' };
  }

  getSnapshotBeforeUpdate({ path }: SwapProps): OldPage | null {
    if (path === this.props.path) return null;
    const parts = this.content.current!.querySelectorAll<HTMLElement>('[data-swap]');
    return {
      parts: [...parts].map((element) => ({
        element,
        rect: element.getBoundingClientRect(),
        opacity: getComputedStyle(element).opacity,
      })),
      frame: this.frame.getBoundingClientRect(),
    };
  }

  componentDidUpdate(_props: SwapProps, _state: SwapState, old: OldPage | null) {
    if (!old) return;
    this.stop();
    const layer = this.leaving.current!;
    layer.replaceChildren();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    old.parts
      .filter(({ element }) => !element.isConnected)
      .forEach((part) => fadeOut(part, old.frame, layer));
    // Going back, the browser has only restored the scroll by the next frame.
    const request = requestAnimationFrame(() => {
      this.stop = glide(this.frame, this.content.current!.lastElementChild!, old.frame);
    });
    this.stop = () => cancelAnimationFrame(request);
  }

  componentWillUnmount() {
    this.stop();
  }

  render() {
    return (
      <>
        <div
          ref={this.content}
          className={styles.content}
          data-direction={this.state.direction}
        >
          {this.props.children}
        </div>
        <div
          ref={this.leaving}
          className={styles.leaving}
          aria-hidden
          inert
        />
      </>
    );
  }
}

/** Animates between docs pages: whatever has `data-swap` fades out, then slides in along the sidebar's order. */
export const PageSwap = ({ children }: { children: ReactNode }) => (
  <Swap path={usePathname()}>{children}</Swap>
);
