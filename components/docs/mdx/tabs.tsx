'use client';

import { Children, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import styles from './tabs.module.scss';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';

interface TabsProps {
  labels: string[];
  /** One Tab per label, in order. */
  children: ReactNode;
}

export const Tabs = ({ labels, children }: TabsProps) => {
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [selected, setSelected] = useState(0);
  const panels = Children.toArray(children).filter((child) => typeof child !== 'string');

  const onKeyDown = (event: KeyboardEvent) => {
    const target = {
      ArrowLeft: (selected - 1 + labels.length) % labels.length,
      ArrowRight: (selected + 1) % labels.length,
      Home: 0,
      End: labels.length - 1,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setSelected(target);
    tabs.current[target]!.focus();
  };

  return (
    <div className={styles.tabs}>
      <div
        role="tablist"
        className={styles.list}
        onKeyDown={onKeyDown}
      >
        {labels.map((label, i) => (
          <button
            key={label}
            ref={(element) => {
              tabs.current[i] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${i}`}
            className={styles.tab}
            aria-selected={i === selected}
            aria-controls={`${id}-panel-${i}`}
            tabIndex={i === selected ? 0 : -1}
            onClick={() => setSelected(i)}
          >
            {i === selected && (
              <MaskIcon
                src="/icons/check.svg"
                className={styles.check}
              />
            )}
            {label}
            <Ripple />
          </button>
        ))}
      </div>
      {labels.map((label, i) => (
        <div
          key={label}
          role="tabpanel"
          id={`${id}-panel-${i}`}
          className={styles.panel}
          aria-labelledby={`${id}-tab-${i}`}
          data-selected={i === selected}
        >
          <p className={styles.panelLabel}>{label}</p>
          {panels[i]}
        </div>
      ))}
    </div>
  );
};
