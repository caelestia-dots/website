'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import styles from './scheme-picker.module.scss';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { setScheme, useScheme } from '@/components/ui/scheme/use-scheme';
import { SCHEMES } from '@/lib/schemes';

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
  const activeMode = resolvedTheme === 'light' ? 'light' : 'dark';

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
      className={styles.picker}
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
          aria-controls="scheme-drawer"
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
        id="scheme-drawer"
        className={styles.drawer}
        data-open={open}
        inert={!open}
        data-blob-shape="drawer"
      >
        <Corner
          fill="br"
          className={styles.drawerAbove}
        />
        <div
          className={styles.content}
          data-blob-content
        >
          <div
            className={styles.modes}
            role="group"
            aria-label={t('mode')}
          >
            {MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                className={styles.mode}
                aria-pressed={hydrated && mode === activeMode}
                onClick={() => setTheme(mode)}
              >
                <MaskIcon
                  src={`/icons/${mode}_mode.svg`}
                  className={styles.modeIcon}
                />
                {t(mode)}
                <Ripple />
              </button>
            ))}
          </div>
          <div
            className={styles.schemes}
            role="group"
            aria-label={t('scheme')}
          >
            {SCHEMES.map((scheme) => (
              <button
                key={scheme}
                type="button"
                className={styles.scheme}
                aria-pressed={scheme === activeScheme}
                onClick={() => setScheme(scheme)}
              >
                <span
                  className={styles.swatch}
                  data-scheme={scheme}
                />
                {t(scheme)}
                <MaskIcon
                  src="/icons/check.svg"
                  className={styles.check}
                />
                <Ripple />
              </button>
            ))}
          </div>
        </div>
        <Corner
          fill="tr"
          className={styles.drawerBelow}
        />
      </div>
    </div>
  );
};
