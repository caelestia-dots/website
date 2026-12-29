'use client';

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import styles from './scheme-picker.module.scss';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { useScheme } from '@/components/ui/scheme/use-scheme';
import { SCHEMES } from '@/lib/schemes';
import { ORBIT_RADII } from './orbits';
import { Planet } from './planet';

const NAV_HEIGHT = 76;
const MODES = ['light', 'dark'] as const;

const subscribeToNothing = () => () => {};

export const SchemePicker = () => {
  const t = useTranslations('Scheme');
  const { resolvedTheme, setTheme } = useTheme();
  const activeScheme = useScheme();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const hydrated = useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false
  );

  useEffect(() => {
    const hero = document.querySelector('#hero');
    if (!hero) return;
    const observer = new IntersectionObserver(([entry]) => setPastHero(!entry.isIntersecting), {
      rootMargin: `-${NAV_HEIGHT}px 0px 0px 0px`,
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current!.focus();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={root}
      data-past-hero={pastHero}
    >
      <div
        className={styles.tab}
        data-open={open}
        data-testid="scheme-tab"
        data-blob-shape="tab"
      >
        <Corner
          fill="tr"
          className={styles.tabLeft}
        />
        <button
          ref={toggle}
          type="button"
          className={styles.toggle}
          aria-label={t('toggle')}
          aria-expanded={open}
          aria-controls="scheme-menu"
          onClick={() => setOpen(!open)}
        >
          <MaskIcon src="/icons/palette.svg" />
          <Ripple />
        </button>
        <Corner
          fill="tr"
          className={styles.tabBelow}
        />
      </div>
      <div
        id="scheme-menu"
        className={styles.menu}
        data-open={open}
        inert={!open}
      >
        <span
          aria-hidden
          className={styles.cookie}
          data-blob-shape="cookie"
        />
        <div
          className={styles.sky}
          data-testid="scheme-sky"
        >
          <div
            aria-hidden
            className={styles.lines}
          >
            {ORBIT_RADII.map((radius) => (
              <span
                key={radius}
                className={styles.line}
                style={{ '--orbit': radius } as CSSProperties}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.mode}
            aria-label={t('darkMode')}
            aria-pressed={hydrated && resolvedTheme !== 'light'}
            onClick={() => setTheme(resolvedTheme === 'light' ? 'dark' : 'light')}
          >
            {MODES.map((mode) => (
              <MaskIcon
                key={mode}
                src={`/icons/${mode}_mode-fill.svg`}
                className={`${styles.modeIcon} ${styles[mode]}`}
              />
            ))}
            <Ripple />
          </button>
          <div
            role="group"
            aria-label={t('scheme')}
          >
            {SCHEMES.map((scheme) => (
              <Planet
                key={scheme}
                scheme={scheme}
                label={t(scheme)}
                picked={scheme === activeScheme}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
