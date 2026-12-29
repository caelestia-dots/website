import React from 'react';
import type { Metadata } from 'next';
import { Google_Sans_Flex } from 'next/font/google';
import localFont from 'next/font/local';
import { NextIntlClientProvider } from 'next-intl';
import { ThemeProvider } from 'next-themes';
import { SchemeScript } from '@/components/ui/scheme/scheme-script';

import './globals.scss';
import './schemes.scss';

// import { Theme } from 'shiki/textmate';

const googleSansFlex = Google_Sans_Flex({
  axes: ['ROND', 'wdth'],
  subsets: ['latin'],
  variable: '--font-google-sans-flex',
});

const caskaydiaCove = localFont({
  src: './assets/CaskaydiaCove.ttf',
  variable: '--font-caskaydia-cove',
});

export const metadata: Metadata = {
  metadataBase: new URL(`${process.env.BASE_URL}`),
  title: {
    template: '%s — Caelestia',
    default: 'Caelestia — A very segsy rice',
  },
  description: 'A fluid, morphing interface to your Linux desktop',
  robots: {
    follow: true,
    index: true,
  },
  openGraph: {
    url: 'https://caelestiashell.com/',
    title: {
      template: '%s — Caelestia',
      default: 'Caelestia — A very segsy rice',
    },
    description: 'A fluid, morphing interface to your Linux desktop',
    images: [
      {
        url: '/default.jpg',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
      <body className={`${caskaydiaCove.variable} ${googleSansFlex.variable} antialiased`}>
        <SchemeScript />
        <ThemeProvider>
          <NextIntlClientProvider>{children}</NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
