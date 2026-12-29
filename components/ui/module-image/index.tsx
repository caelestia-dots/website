'use client';

import { useState } from 'react';
import Image, { type ImageProps } from 'next/image';
import styles from './module-image.module.scss';
import { useScheme } from '@/components/ui/scheme/use-scheme';
import { DEFAULT_SCHEME, type Scheme } from '@/lib/schemes';

const MODES = ['dark', 'light'] as const;

const sourceOf = (name: string, scheme: Scheme, mode: string) =>
  `/images/modules/${scheme === DEFAULT_SCHEME ? '' : `${scheme}/`}${name}-${mode}.webp`;

interface ModuleImageProps extends Omit<ImageProps, 'src' | 'alt' | 'onLoad'> {
  name: string;
}

/** A module's screenshots, crossfading to a new scheme's once they have loaded. */
export const ModuleImage = ({ name, className = '', ...props }: ModuleImageProps) => {
  const scheme = useScheme();
  const [mounted, setMounted] = useState([scheme]);
  const [loaded, setLoaded] = useState<string[]>([]);
  const [shown, setShown] = useState(scheme);

  if (!mounted.includes(scheme)) setMounted([...mounted, scheme]);
  const ready = MODES.every((mode) => loaded.includes(sourceOf(name, scheme, mode)));
  if (ready && shown !== scheme) setShown(scheme);

  return mounted.flatMap((each) =>
    MODES.map((mode) => {
      const src = sourceOf(name, each, mode);
      return (
        <Image
          {...props}
          key={src}
          src={src}
          alt=""
          className={`${styles.image} ${className}`}
          onLoad={() => setLoaded((all) => (all.includes(src) ? all : [...all, src]))}
          data-mode={mode}
          data-shown={each === shown}
        />
      );
    })
  );
};
