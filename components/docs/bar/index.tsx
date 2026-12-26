'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import localFont from 'next/font/local';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './bar.module.scss';
import { useTranslations } from 'next-intl';
import { flushSync } from 'react-dom';
import { PageList } from '@/components/docs/page-list';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';
import { nextPage } from '@/lib/docs/next-page';
import type { DocsSection } from '@/lib/docs/pages';

/* Material Symbols Rounded with only the group icons and the FILL axis. To add one, download it
   from fonts.googleapis.com/css2?family=Material+Symbols+Rounded:FILL@0..1&icon_names=... */
const groupIcons = localFont({
  src: '../../../app/assets/GroupIcons.woff2',
  display: 'block',
  adjustFontFallback: false,
});

const RESIZE = { duration: 500, easing: 'cubic-bezier(0.38, 1.21, 0.22, 1)' };

const shapeOf = ({ shape }: DocsSection) =>
  ({ '--shape': `url('/shapes/${shape}.svg')` }) as CSSProperties;

interface BarProps {
  sections: DocsSection[];
  current: DocsSection;
  path: string;
}

const Bar = ({ sections, current, path }: BarProps) => {
  const t = useTranslations('Docs');
  const titleId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [viewedId, setViewedId] = useState(current.id);

  const viewed = sections.find(({ id }) => id === viewedId)!;
  const marked = open ? viewed : current;
  const index = current.pages.findIndex(({ href }) => href === path);
  const next = nextPage(sections, path);

  const show = () => {
    setViewedId(current.id);
    setOpen(true);
  };

  const close = () => {
    const hadFocus = dialog.current!.contains(document.activeElement);
    flushSync(() => setOpen(false));
    if (hadFocus) trigger.current!.focus({ preventScroll: true });
  };

  const view = (id: string) => {
    const element = body.current!;
    const from = element.getBoundingClientRect().top;
    element.getAnimations().forEach((animation) => animation.cancel());
    flushSync(() => setViewedId(id));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const offset = from - element.getBoundingClientRect().top;
    element.animate({ translate: [`0 ${offset}px`, '0 0'] }, RESIZE);
  };

  useEffect(() => {
    if (!open) return;
    dialog
      .current!.querySelector<HTMLElement>('[aria-current="page"]')
      ?.focus({ preventScroll: true });

    const wide = matchMedia('(width >= 900px)');
    const onFocusIn = ({ target }: FocusEvent) => {
      if (!root.current!.contains(target as Element)) close();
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

  const closeOnLink = ({ target }: MouseEvent) => {
    if ((target as Element).closest('a')) close();
  };

  return (
    <div
      ref={root}
      className={styles.root}
      data-docs-bar
      data-open={open}
    >
      <div
        className={styles.scrim}
        onClick={close}
      />
      <div
        className={styles.sheet}
        style={{ viewTransitionName: 'docs-bar' }}
      >
        <div
          ref={dialog}
          role="dialog"
          className={styles.dialog}
          aria-label={t('pages')}
          inert={!open}
          onClick={closeOnLink}
        >
          <div
            ref={body}
            className={styles.body}
          >
            <Corner
              fill="bl"
              className={styles.cornerLeft}
            />
            <Corner
              fill="br"
              className={styles.cornerRight}
            />
            <div
              key={`${viewed.id}-shape`}
              aria-hidden
              className={styles.backdrop}
              style={shapeOf(viewed)}
            />
            <div className={styles.head}>
              <span
                className={styles.shape}
                style={shapeOf(marked)}
              >
                <MaskIcon src={`/icons/${marked.icon}-fill.svg`} />
              </span>
              <h2
                key={viewed.id}
                id={titleId}
                className={styles.title}
              >
                {viewed.title}
              </h2>
            </div>
            <nav
              key={`${viewed.id}-pages`}
              className={styles.pages}
              aria-labelledby={titleId}
            >
              <PageList
                pages={viewed.pages}
                labelledBy={titleId}
                showHeadings
              />
            </nav>
          </div>
          <div
            role="group"
            className={styles.groups}
            aria-label={t('groups')}
          >
            {sections.map(({ id, title, shortTitle, icon }) => (
              <button
                key={id}
                type="button"
                className={styles.group}
                aria-label={title}
                aria-pressed={id === viewed.id}
                onClick={() => view(id)}
              >
                <span className={styles.indicator}>
                  <span
                    aria-hidden
                    className={`${styles.icon} ${groupIcons.className}`}
                  >
                    {icon}
                  </span>
                  <Ripple within="button" />
                </span>
                {shortTitle}
              </button>
            ))}
          </div>
        </div>
        <div
          className={styles.bar}
          inert={open}
        >
          <div className={styles.surface}>
            <button
              ref={trigger}
              type="button"
              className={styles.trigger}
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={show}
            >
              <span className={styles.page}>{current.pages[index].title}</span>{' '}
              <span className={styles.position}>
                {t('position', {
                  group: current.title,
                  index: index + 1,
                  count: current.pages.length,
                })}
              </span>
            </button>
            <Ripple />
          </div>
          {next && (
            <Link
              href={next.href}
              className={styles.next}
              aria-label={t('nextPage', { page: next.title })}
            >
              <MaskIcon src="/icons/arrow_forward.svg" />
              <Ripple />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

/** The phone's way around the docs: a bar that grows into a sheet of pages. */
export const DocsBar = ({ sections }: { sections: DocsSection[] }) => {
  const path = usePathname();
  const current = sections.find(({ pages }) => pages.some(({ href }) => href === path));

  return (
    current && (
      <Bar
        sections={sections}
        current={current}
        path={path}
      />
    )
  );
};
