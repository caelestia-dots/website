'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import styles from './menu.module.scss';
import { useTranslations } from 'next-intl';
import { DocsNav } from '@/components/docs/nav';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import type { DocsSection } from '@/lib/docs/pages';

export const DocsMenu = ({ sections }: { sections: DocsSection[] }) => {
  const t = useTranslations('Docs');
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const close = () => {
    if (menu.current!.contains(document.activeElement)) button.current!.focus();
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const links = panel.current!;
    (links.querySelector<HTMLElement>('[aria-current]') ?? links.querySelector('a'))?.focus();

    const wide = matchMedia('(width >= 900px)');
    const onFocusIn = ({ target }: FocusEvent) => {
      if (!(target as Element).closest('header')) close();
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') close();
    };
    wide.addEventListener('change', close);
    window.addEventListener('popstate', close);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      wide.removeEventListener('change', close);
      window.removeEventListener('popstate', close);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const closeOnClick = ({ target }: MouseEvent) => {
    const element = target as Element;
    if (!panel.current!.contains(element) || element.closest('a')) close();
  };

  return (
    <>
      <button
        ref={button}
        type="button"
        className={styles.button}
        aria-label={t('menu')}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <MaskIcon src="/icons/menu.svg" />
        <Ripple />
      </button>
      <div
        ref={menu}
        role="dialog"
        className={styles.menu}
        aria-label={t('pages')}
        data-open={open}
        inert={!open}
        onClick={closeOnClick}
      >
        <div className={styles.scrim} />
        <div className={styles.surface}>
          <div className={styles.window} />
          <div
            ref={panel}
            className={styles.panel}
          >
            <nav
              className={styles.pages}
              aria-label={t('pages')}
            >
              <DocsNav
                sections={sections}
                showHeadings
              />
            </nav>
            <Corner
              fill="tl"
              className={styles.cornerTop}
            />
            <Corner
              fill="bl"
              className={styles.cornerBottom}
            />
          </div>
        </div>
      </div>
      <div
        aria-hidden
        className={styles.seam}
        data-open={open}
      >
        <div className={styles.window} />
        <div className={styles.panel}>
          <Corner
            fill="tl"
            className={styles.cornerTop}
          />
        </div>
      </div>
    </>
  );
};
