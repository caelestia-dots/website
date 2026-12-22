'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { KeyboardEvent } from 'react';
import styles from './carousel.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { arrange, GAP, mediaShift, widthsAt } from './keylines';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const INITIAL_FOCUS = 1;
const DEFAULT_SPATIAL = { duration: 500, easing: 'cubic-bezier(0.38, 1.21, 0.22, 1)' };

const subscribeToMotion = (onChange: () => void) => {
  const query = matchMedia(REDUCED_MOTION);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

const prefersReducedMotion = () => matchMedia(REDUCED_MOTION).matches;

interface CarouselProps {
  clips: { id: string; label: string }[];
  label: string;
  playLabel: string;
  pauseLabel: string;
}

export const Carousel = ({ clips, label, playLabel, pauseLabel }: CarouselProps) => {
  const count = clips.length;
  const scroller = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const control = useRef<HTMLButtonElement>(null);
  const step = useRef(1);
  const focusRef = useRef(INITIAL_FOCUS);
  const target = useRef(INITIAL_FOCUS);
  const glide = useRef<Animation | null>(null);

  const [focus, setFocus] = useState(INITIAL_FOCUS);
  const [onScreen, setOnScreen] = useState(false);
  const [choice, setChoice] = useState<'play' | 'pause' | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, () => false);
  const playing = choice ? choice === 'play' : !reducedMotion;

  const render = useCallback(() => {
    const { clientWidth: width, clientHeight: height } = stage.current!;
    const layout = arrange(width, height, count);
    const position = Math.max(0, Math.min(scroller.current!.scrollLeft / step.current, count - 1));
    const nearest = Math.round(position);
    let x = 0;

    widthsAt(layout, count, position).forEach((slot, i) => {
      const visible = Math.max(0, slot - GAP);
      const item = items.current[i]!;
      item.style.width = `${visible}px`;
      item.style.translate = `${x}px`;
      item.style.visibility = visible < 1 ? 'hidden' : 'visible';
      videos.current[i]!.style.translate =
        `${mediaShift(layout, visible, x + visible / 2, width)}px`;
      if (i === nearest) control.current!.style.translate = `${x + visible}px`;
      x += slot;
    });

    control.current!.style.opacity = `${Math.max(0, 1 - 4 * Math.abs(position - nearest))}`;
    focusRef.current = nearest;
    setFocus(nearest);
  }, [count]);

  const stopGlide = useCallback(() => {
    glide.current?.cancel();
    glide.current = null;
    scroller.current!.style.scrollSnapType = '';
  }, []);

  useEffect(() => {
    const element = scroller.current!;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    };
    const onScrollEnd = () => {
      if (!glide.current) target.current = Math.round(element.scrollLeft / step.current);
    };
    const resize = new ResizeObserver(() => {
      stopGlide();
      const { clientWidth, clientHeight } = stage.current!;
      step.current = arrange(clientWidth, clientHeight, count).large + GAP;
      element.style.setProperty('--step', `${step.current}px`);
      element.scrollLeft = focusRef.current * step.current;
      render();
    });
    const visibility = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      threshold: 0.5,
    });

    element.addEventListener('scroll', onScroll, { passive: true });
    element.addEventListener('scrollend', onScrollEnd);
    element.addEventListener('wheel', stopGlide, { passive: true });
    element.addEventListener('touchstart', stopGlide, { passive: true });
    resize.observe(stage.current!);
    visibility.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('scroll', onScroll);
      element.removeEventListener('scrollend', onScrollEnd);
      element.removeEventListener('wheel', stopGlide);
      element.removeEventListener('touchstart', stopGlide);
      glide.current?.cancel();
      resize.disconnect();
      visibility.disconnect();
    };
  }, [count, render, stopGlide]);

  useEffect(() => {
    videos.current.forEach((video, i) => {
      if (i === focus && playing && onScreen) video!.play().catch(() => {});
      else video!.pause();
    });
  }, [focus, playing, onScreen]);

  const goTo = (index: number) => {
    const element = scroller.current!;
    target.current = Math.max(0, Math.min(index, count - 1));
    const from = element.scrollLeft;
    const to = target.current * step.current;
    stopGlide();
    if (reducedMotion) {
      element.scrollLeft = to;
      return;
    }

    element.style.scrollSnapType = 'none';
    const animation = element.animate([], DEFAULT_SPATIAL);
    glide.current = animation;
    const tick = () => {
      if (glide.current !== animation) return;
      const progress = animation.effect!.getComputedTiming().progress ?? null;
      element.scrollLeft = progress === null ? to : from + (to - from) * progress;
      if (progress === null) stopGlide();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const direction = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    if (items.current.some((item) => item === event.target))
      scroller.current!.focus({ preventScroll: true });
    goTo(target.current + direction);
  };

  return (
    <div className={styles.carousel}>
      <div
        ref={scroller}
        className={styles.scroller}
        role="region"
        aria-roledescription="carousel"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <div
          className={styles.track}
          style={{ width: `calc(100% + ${count - 1} * var(--step, 0px))` }}
        >
          {clips.map(({ id }, i) => (
            <span
              key={id}
              className={styles.snap}
              style={{ left: `calc(${i} * var(--step, 0px))` }}
            />
          ))}
          <div
            ref={stage}
            className={styles.stage}
          >
            {clips.map(({ id, label: clipLabel }, i) => (
              <button
                key={id}
                ref={(element) => {
                  items.current[i] = element;
                }}
                type="button"
                className={styles.item}
                data-testid="showcase-item"
                aria-label={clipLabel}
                aria-current={i === focus}
                onClick={() => goTo(i)}
              >
                <video
                  ref={(element) => {
                    videos.current[i] = element;
                  }}
                  className={styles.media}
                  src={`/showcase/${id}.mp4`}
                  poster={`/showcase/${id}.webp`}
                  preload="none"
                  muted
                  loop
                  playsInline
                />
              </button>
            ))}
            <button
              ref={control}
              type="button"
              className={styles.control}
              aria-label={playing ? pauseLabel : playLabel}
              onClick={() => setChoice(playing ? 'pause' : 'play')}
            >
              <MaskIcon
                src={playing ? '/icons/pause.svg' : '/icons/play_arrow.svg'}
                className={styles.controlIcon}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
