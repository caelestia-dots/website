'use client';

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import type { KeyboardEvent, WheelEvent } from 'react';
import styles from './carousel.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { fadeOrder } from '@/components/ui/scroll-fade/order';
import { arrange, GAP, mediaShift, offsetFrom, RADIUS, slotsAt, wrap } from './keylines';
import { useDrag } from './use-drag';
import { useFrameRate } from './use-frame-rate';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const INITIAL_FOCUS = 1;
const FADE_END = RADIUS / 4;
const DIM_PER_STEP = 0.2;
const LOOPS = 11;
const HOME_LOOP = 5;
const CURVE_START_SLOPE = 1.21 / 0.38;
const MOMENTUM = 400;
const MAX_FLING = 900;
const MAX_VELOCITY = 8;
const MIN_FLICK_VELOCITY = 0.3;
const WHEEL_SPEED = 4;
const WHEEL_GESTURE_GAP = 150;
const DROP_CHECK_INTERVAL = 2000;
const MAX_DROPPED = 0.1;

const flingDuration = (distance: number, velocity: number) =>
  distance * velocity > 0
    ? Math.max(
        DEFAULT_SPATIAL.duration,
        Math.min((CURVE_START_SLOPE * distance) / velocity, MAX_FLING)
      )
    : DEFAULT_SPATIAL.duration;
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
  const start = HOME_LOOP * count + INITIAL_FOCUS;
  const scroller = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const control = useRef<HTMLButtonElement>(null);
  const step = useRef(1);
  const focusRef = useRef(start);
  const target = useRef(start);
  const glide = useRef<Animation | null>(null);
  const heading = useRef(0);
  const dragOrigin = useRef<number | null>(null);
  const wheel = useRef({ travel: 0, time: 0 });

  const [focus, setFocus] = useState(INITIAL_FOCUS);
  const [onScreen, setOnScreen] = useState(false);
  const [choice, setChoice] = useState<'play' | 'pause' | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeToMotion, prefersReducedMotion, () => false);
  const [frameRate, lowerFrameRate] = useFrameRate();
  const playing = choice ? choice === 'play' : !reducedMotion;

  const render = useCallback(() => {
    const { clientWidth: width, clientHeight: height } = stage.current!;
    const layout = arrange(width, height);
    const position = scroller.current!.scrollLeft / step.current;
    const nearest = Math.round(position);
    const past = heading.current * (position - target.current);
    const overshoot = glide.current && past > 0 ? heading.current * past : 0;
    let x = 0;

    slotsAt(layout, count, position, overshoot).forEach(({ index: i, offset, width: slot }) => {
      const visible = Math.max(0, slot - GAP);
      const item = items.current[i]!;
      item.style.width = `${visible}px`;
      item.style.translate = `${x}px`;
      item.style.setProperty('--dim', `${DIM_PER_STEP * Math.abs(offset)}`);
      item.style.opacity = `${Math.max(0, Math.min(1, (visible - FADE_END) / (RADIUS - FADE_END)))}`;
      item.style.visibility = visible < 1 ? 'hidden' : 'visible';
      videos.current[i]!.style.translate =
        `${mediaShift(layout, visible, x + visible / 2, width)}px`;
      if (i === wrap(nearest, count)) control.current!.style.translate = `${x + visible}px`;
      x += slot;
    });

    control.current!.style.opacity = `${Math.max(0, 1 - 4 * Math.abs(position - nearest))}`;
    focusRef.current = nearest;
    setFocus(wrap(nearest, count));
  }, [count]);

  const recentre = useCallback(() => {
    const shift = (Math.floor(target.current / count) - HOME_LOOP) * count;
    if (!shift) return;
    target.current -= shift;
    focusRef.current -= shift;
    scroller.current!.scrollLeft -= shift * step.current;
  }, [count]);

  const stopGlide = useCallback(() => {
    glide.current?.cancel();
    glide.current = null;
    scroller.current!.style.scrollSnapType = '';
  }, []);

  // Stops observing as soon as the carousel is removed, which would count as a resize.
  useLayoutEffect(() => {
    const element = scroller.current!;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(render);
    };
    const onScrollEnd = () => {
      if (glide.current || dragOrigin.current !== null) return;
      target.current = Math.round(element.scrollLeft / step.current);
      recentre();
    };
    const resize = new ResizeObserver(() => {
      stopGlide();
      const { clientWidth, clientHeight } = stage.current!;
      step.current = arrange(clientWidth, clientHeight).large + GAP;
      element.style.setProperty('--step', `${step.current}px`);
      element.scrollLeft = focusRef.current * step.current;
      render();
    });
    const visibility = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      threshold: 0.5,
    });

    element.addEventListener('scroll', onScroll, { passive: true });
    element.addEventListener('scrollend', onScrollEnd);
    element.addEventListener('touchstart', stopGlide, { passive: true });
    resize.observe(stage.current!);
    visibility.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener('scroll', onScroll);
      element.removeEventListener('scrollend', onScrollEnd);
      element.removeEventListener('touchstart', stopGlide);
      glide.current?.cancel();
      glide.current = null;
      resize.disconnect();
      visibility.disconnect();
    };
  }, [recentre, render, stopGlide]);

  useEffect(() => {
    videos.current.forEach((video, i) => {
      if (i === focus && playing && onScreen && frameRate) video!.play().catch(() => {});
      else video!.pause();
    });
  }, [focus, playing, onScreen, frameRate]);

  useEffect(() => {
    if (frameRate !== 120 || !playing || !onScreen) return;
    const video = videos.current[focus]!;
    let last = video.getVideoPlaybackQuality();
    const timer = setInterval(() => {
      const now = video.getVideoPlaybackQuality();
      const dropped = now.droppedVideoFrames - last.droppedVideoFrames;
      if (dropped > MAX_DROPPED * (now.totalVideoFrames - last.totalVideoFrames)) lowerFrameRate();
      last = now;
    }, DROP_CHECK_INTERVAL);
    return () => clearInterval(timer);
  }, [focus, playing, onScreen, frameRate, lowerFrameRate]);

  const goTo = (index: number, velocity = 0) => {
    const element = scroller.current!;
    glide.current?.cancel();
    element.style.scrollSnapType = 'none';
    target.current = index;
    recentre();
    const from = element.scrollLeft;
    const to = target.current * step.current;
    heading.current = Math.sign(to - from);
    if (reducedMotion) {
      element.scrollLeft = to;
      stopGlide();
      return;
    }

    const animation = element.animate([], {
      ...DEFAULT_SPATIAL,
      duration: flingDuration(to - from, velocity),
    });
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

  const dragHandlers = useDrag({
    onStart: () => {
      const element = scroller.current!;
      glide.current?.cancel();
      glide.current = null;
      element.style.scrollSnapType = 'none';
      element.dataset.dragging = '';
      dragOrigin.current = element.scrollLeft;
    },
    onMove: (distance) => {
      scroller.current!.scrollLeft = dragOrigin.current! - distance;
    },
    onEnd: (pointerVelocity) => {
      const element = scroller.current!;
      const velocity = Math.max(-MAX_VELOCITY, Math.min(-pointerVelocity, MAX_VELOCITY));
      const from = Math.round(dragOrigin.current! / step.current);
      const moved = element.scrollLeft - dragOrigin.current!;
      const landing = Math.round((element.scrollLeft + velocity * MOMENTUM) / step.current);
      const isShortFlick =
        landing === from && Math.abs(velocity) > MIN_FLICK_VELOCITY && moved * velocity > 0;
      delete element.dataset.dragging;
      dragOrigin.current = null;
      goTo(isShortFlick ? from + Math.sign(velocity) : landing, velocity);
    },
  });

  const onWheel = ({ deltaX, deltaY, timeStamp }: WheelEvent) => {
    if (dragOrigin.current !== null || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    const { travel, time } = wheel.current;
    const carried = timeStamp - time > WHEEL_GESTURE_GAP ? 0 : travel;
    const moved = carried + WHEEL_SPEED * deltaX;
    const passed = Math.trunc(moved / step.current);
    wheel.current = { travel: moved - passed * step.current, time: timeStamp };
    if (passed) goTo(target.current + passed);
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
        onWheel={onWheel}
        {...dragHandlers}
      >
        <div
          className={styles.track}
          style={{ width: `calc(100% + ${LOOPS * count - 1} * var(--step, 0px))` }}
        >
          {Array.from({ length: LOOPS * count }, (_, i) => (
            <span
              key={i}
              className={styles.snap}
              style={{ left: `calc(${i} * var(--step, 0px))` }}
            />
          ))}
          <div
            ref={stage}
            className={styles.stage}
          >
            {clips.map(({ id, label: clipLabel }, i) => (
              <div
                key={id}
                className={styles.layer}
                data-fade="content"
                style={fadeOrder(Math.abs(offsetFrom(focus, i, count)))}
              >
                <button
                  ref={(element) => {
                    items.current[i] = element;
                  }}
                  type="button"
                  className={styles.item}
                  data-testid="showcase-item"
                  aria-label={clipLabel}
                  aria-current={i === focus}
                  onClick={() => goTo(focusRef.current + offsetFrom(focusRef.current, i, count))}
                >
                  <video
                    ref={(element) => {
                      videos.current[i] = element;
                    }}
                    className={styles.media}
                    src={frameRate ? `/showcase/${id}-${frameRate}.mp4` : undefined}
                    poster={`/showcase/${id}.webp`}
                    preload="none"
                    muted
                    loop
                    playsInline
                  />
                </button>
              </div>
            ))}
            <div
              className={styles.layer}
              data-fade="content"
            >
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
                <Ripple />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
