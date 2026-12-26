import type { NextConfig } from 'next';
import path from 'path';
import createMDX from '@next/mdx';
import createNextIntlPlugin from 'next-intl/plugin';
import { createCssVariablesTheme } from 'shiki';

const nextConfig: NextConfig = {
    async redirects() {
        return [
            {
                source: '/landing',
                destination: '/',
                permanent: false,
                has: [
                    {
                        type: 'host',
                        value: 'caelestiashell.com',
                    },
                ],
            },
        ];
    },
    experimental: { viewTransition: true },
    pageExtensions: ['ts', 'tsx', 'mdx'],
    env: {
        BASE_URL: process.env.BASE_URL,
        DISCORD_INVITE: process.env.DISCORD_INVITE,
        DOTS_REPO: process.env.DOTS_REPO,
        SHELL_REPO: process.env.SHELL_REPO,
        CLI_REPO: process.env.CLI_REPO,
    },
    outputFileTracingRoot: path.join(__dirname),
};

const withMDX = createMDX({
    options: {
        remarkPlugins: ['remark-gfm'],
        rehypePlugins: [
            [
                'rehype-pretty-code',
                {
                    theme: createCssVariablesTheme({ variablePrefix: '--code-' }),
                    keepBackground: false,
                },
            ],
        ],
    },
});

const withNextIntl = createNextIntlPlugin('./lib/i18n.ts');

export default withNextIntl(withMDX(nextConfig));
