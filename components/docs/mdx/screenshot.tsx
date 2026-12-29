import styles from './screenshot.module.scss';
import { ModuleImage } from '@/components/ui/module-image';

interface ScreenshotProps {
  name: string;
  alt: string;
  /** Crops the sides to this width over height. */
  ratio?: number;
}

export const Screenshot = async ({ name, alt, ratio }: ScreenshotProps) => {
  const { default: size } = await import(`../../../public/images/modules/${name}-dark.webp`);

  return (
    <div
      role="img"
      aria-label={alt}
      className={styles.screenshot}
    >
      <ModuleImage
        name={name}
        width={size.width}
        height={size.height}
        sizes={ratio ? '(width < 900px) 150vw, 1200px' : '(width < 900px) 100vw, 800px'}
        className={styles.image}
        style={{ aspectRatio: ratio }}
      />
    </div>
  );
};
