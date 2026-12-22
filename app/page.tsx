import { Showcase } from '@/components/home/carousel';
import { Hero } from '@/components/home/hero';
import { Modules } from '@/components/home/modules';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';

export default function Home() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Caelestia',
    url: 'https://caelestiashell.com',
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <Header />
      <main>
        <Hero />
        <Showcase />
        <Modules />
      </main>
      <Footer />
    </>
  );
}
