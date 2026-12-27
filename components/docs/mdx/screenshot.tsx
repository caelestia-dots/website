import Image from 'next/image';
import styles from './screenshot.module.scss';

interface ScreenshotProps {
  name: string;
  alt: string;
  /** Crops the sides to this width over height. */
  ratio?: number;
}

const MODES = ['dark', 'light'] as const;

export const Screenshot = async ({ name, alt, ratio }: ScreenshotProps) => {
  const images = await Promise.all(
    MODES.map(async (mode) => ({
      mode,
      src: (await import(`../../../public/images/modules/${name}-${mode}.webp`)).default,
    }))
  );

  return (
    <div
      role="img"
      aria-label={alt}
      className={styles.screenshot}
    >
      {images.map(({ mode, src }) => (
        <Image
          key={mode}
          src={src}
          alt=""
          sizes={ratio ? '(width < 900px) 150vw, 1200px' : '(width < 900px) 100vw, 800px'}
          className={styles.image}
          style={{ aspectRatio: ratio }}
          data-mode={mode}
        />
      ))}
    </div>
  );
};
