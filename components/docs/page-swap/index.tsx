'use client';

import { Component, createRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import styles from './page-swap.module.scss';
import { FADE, GLIDE, glideScroll, stopGlide } from '@/lib/docs/glide';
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

/** What is lit up by the pointer or the keyboard. */
const LIT = ':hover, :focus-visible, :has(:focus-visible)';

interface Part {
  element: HTMLElement;
  lit: Element[];
  rect: DOMRect;
  opacity: string;
}

interface OldPage {
  parts: Part[];
  frame: DOMRect;
}

const fadeOut = ({ element, lit, rect, opacity }: Part, frame: DOMRect, layer: HTMLElement) => {
  // The copy is out of reach of the pointer, so its styles need this to stay lit.
  lit.forEach((part) => part.setAttribute('data-lit', ''));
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

/** Fades the content of the footer if the glide brings it into the window or takes it out. */
const fadeFooter = (layout: Element, old: DOMRect, now: DOMRect) => {
  const [before, after] = [old, now].map(({ bottom }) => bottom < innerHeight);
  if (before === after) return [];
  const content = layout.querySelector('footer > :last-child')!;
  return [content.animate({ opacity: [+before, +after] }, { ...FADE, fill: 'forwards' })];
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
  glideScroll(from, [
    frame.animate({ minHeight: heights, maxHeight: heights }, GLIDE),
    // Keeps the sticky columns in place while the scroll is still beyond the new page.
    page.animate({ minHeight: heights }, GLIDE),
    // Lets the user scroll as far as the new page goes.
    layout.animate({ minHeight: [full, full] }, GLIDE),
    ...fadeFooter(layout, old, now),
  ]);
};

/** A class, as only getSnapshotBeforeUpdate can measure the old page before it goes. */
class Swap extends Component<SwapProps, SwapState> {
  state: SwapState = { path: this.props.path };
  content = createRef<HTMLDivElement>();
  leaving = createRef<HTMLDivElement>();
  request = 0;

  get frame() {
    return this.content.current!.closest('main')!;
  }

  stop() {
    cancelAnimationFrame(this.request);
    stopGlide();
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
        lit: [...element.querySelectorAll(LIT)],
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
    this.request = requestAnimationFrame(() =>
      glide(this.frame, this.content.current!.lastElementChild!, old.frame)
    );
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
