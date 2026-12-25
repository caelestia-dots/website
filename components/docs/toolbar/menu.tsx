'use client';

import { useEffect, useRef, type MouseEvent } from 'react';
import styles from './toolbar.module.scss';
import { useTranslations } from 'next-intl';
import { DocsNav } from '@/components/docs/nav';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import type { DocsSection } from '@/lib/docs/pages';

export const Menu = ({ sections }: { sections: DocsSection[] }) => {
  const t = useTranslations('Docs');
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wide = matchMedia('(width >= 900px)');
    const close = () => dialog.current!.close();
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  const open = () => {
    dialog.current!.showModal();
    panel.current!.querySelector<HTMLElement>('[aria-current]')?.focus();
  };

  const closeOutside = (event: MouseEvent) => {
    if (!panel.current!.contains(event.target as Node)) dialog.current!.close();
  };

  const closeOnLink = (event: MouseEvent) => {
    if ((event.target as Element).closest('a')) dialog.current!.close();
  };

  return (
    <>
      <button
        type="button"
        className={styles.button}
        aria-haspopup="dialog"
        onClick={open}
      >
        <MaskIcon
          src="/icons/menu.svg"
          className={styles.icon}
        />
        {t('menu')}
        <Ripple />
      </button>
      <dialog
        ref={dialog}
        className={styles.menu}
        aria-label={t('pages')}
        onClick={closeOutside}
      >
        <div className={styles.scrim} />
        <div className={styles.surface}>
          <div className={styles.window} />
          <div
            ref={panel}
            className={styles.panel}
            onClick={closeOnLink}
          >
            <nav
              className={styles.pages}
              aria-label={t('pages')}
            >
              <DocsNav sections={sections} />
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
      </dialog>
    </>
  );
};
