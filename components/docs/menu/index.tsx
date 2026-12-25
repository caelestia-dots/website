'use client';

import { useEffect, useRef, type MouseEvent, type SyntheticEvent } from 'react';
import { usePathname } from 'next/navigation';
import styles from './menu.module.scss';
import { useTranslations } from 'next-intl';
import { DocsNav } from '@/components/docs/nav';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import type { DocsSection } from '@/lib/docs/pages';

/** Slides out first, as not every browser can animate a dialog that has closed. */
const slideOut = async (dialog: HTMLDialogElement) => {
  if (!dialog.open || 'closing' in dialog.dataset) return;
  dialog.dataset.closing = '';
  await Promise.allSettled(
    dialog.getAnimations({ subtree: true }).map((animation) => animation.finished)
  );
  dialog.close();
};

export const DocsMenu = ({ sections }: { sections: DocsSection[] }) => {
  const t = useTranslations('Docs');
  const path = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    slideOut(dialog.current!);
  }, [path]);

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
    if (!panel.current!.contains(event.target as Node)) slideOut(dialog.current!);
  };

  const closeOnLink = (event: MouseEvent) => {
    if ((event.target as Element).closest('a')) slideOut(dialog.current!);
  };

  const closeOnCancel = (event: SyntheticEvent) => {
    event.preventDefault();
    slideOut(dialog.current!);
  };

  return (
    <>
      <button
        type="button"
        className={styles.button}
        aria-label={t('menu')}
        aria-haspopup="dialog"
        onClick={open}
      >
        <MaskIcon src="/icons/menu.svg" />
        <Ripple />
      </button>
      <dialog
        ref={dialog}
        className={styles.menu}
        aria-label={t('pages')}
        onClick={closeOutside}
        onCancel={closeOnCancel}
        onClose={() => delete dialog.current!.dataset.closing}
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
      </dialog>
    </>
  );
};
