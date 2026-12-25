import Link from 'next/link';
import styles from './footer.module.scss';
import { getTranslations } from 'next-intl/server';
import { Brand } from '@/components/ui/brand';
import { Corner } from '@/components/ui/corner';
import { MaskIcon } from '@/components/ui/mask-icon';
import { LINKS } from '@/lib/links';

const PAGES = ['install', 'docs', 'contributing', 'contributors', 'support'] as const;
const SOCIALS = [
  { id: 'github', icon: 'github' },
  { id: 'discord', icon: 'discord' },
  { id: 'kofi', icon: 'local_cafe' },
] as const;

interface FooterProps {
  /** Meets the page border with no gap or corners. */
  flush?: boolean;
}

export const Footer = async ({ flush = false }: FooterProps) => {
  const t = await getTranslations('Footer');

  return (
    <footer
      className={styles.footer}
      data-flush={flush}
    >
      <Corner
        fill="bl"
        className={styles.cornerLeft}
      />
      <Corner
        fill="br"
        className={styles.cornerRight}
      />
      <div className={styles.content}>
        <div className={styles.brand}>
          <Brand />
        </div>
        <div className={styles.pages}>
          {PAGES.map((id) => (
            <Link
              key={id}
              href={LINKS[id]}
              className={styles.link}
            >
              {t(id)}
            </Link>
          ))}
        </div>
        <div className={styles.socials}>
          {SOCIALS.map(({ id, icon }) => (
            <a
              key={id}
              href={LINKS[id]}
              className={styles.link}
              aria-label={t(id)}
            >
              <MaskIcon src={`/icons/${icon}.svg`} />
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
};
