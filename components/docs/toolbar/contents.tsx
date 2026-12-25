'use client';

import { useEffect, useRef, type KeyboardEvent, type MouseEvent } from 'react';
import styles from './toolbar.module.scss';
import { useTranslations } from 'next-intl';
import { Toc } from '@/components/docs/toc';
import { MaskIcon } from '@/components/ui/mask-icon';
import type { Heading } from '@/lib/docs/headings';

export const Contents = ({ headings }: { headings: Heading[] }) => {
  const t = useTranslations('Docs');
  const details = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (!details.current!.contains(event.target as Node)) details.current!.open = false;
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, []);

  const closeOnEscape = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    details.current!.open = false;
    details.current!.querySelector('summary')!.focus();
  };

  const closeOnLink = (event: MouseEvent) => {
    if ((event.target as Element).closest('a')) details.current!.open = false;
  };

  return (
    <details
      ref={details}
      className={styles.contents}
      onKeyDown={closeOnEscape}
    >
      <summary className={styles.button}>
        <MaskIcon
          src="/icons/toc.svg"
          className={styles.icon}
        />
        {t('onThisPage')}
        <MaskIcon
          src="/icons/keyboard_arrow_down.svg"
          className={`${styles.icon} ${styles.arrow}`}
        />
      </summary>
      <nav
        className={styles.list}
        aria-label={t('onThisPage')}
        onClick={closeOnLink}
      >
        <Toc headings={headings} />
      </nav>
    </details>
  );
};
