'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import styles from './code-block.module.scss';
import { useTranslations } from 'next-intl';
import { MaskIcon } from '@/components/ui/mask-icon';
import { Ripple } from '@/components/ui/ripple';

const COPIED_FOR = 2000;

export const CodeBlock = (props: ComponentProps<'pre'>) => {
  const t = useTranslations('Docs');
  const code = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const reset = setTimeout(() => setCopied(false), COPIED_FOR);
    return () => clearTimeout(reset);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code.current!.textContent);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={styles.block}>
      <pre
        ref={code}
        {...props}
      />
      <button
        type="button"
        className={styles.copy}
        aria-label={t('copy')}
        onClick={copy}
      >
        <MaskIcon
          src={`/icons/${copied ? 'check' : 'content_copy'}.svg`}
          className={styles.icon}
        />
        <Ripple />
      </button>
      <span
        role="status"
        className="sr-only"
      >
        {copied && t('copied')}
      </span>
    </div>
  );
};
