const SHELL_REPO = process.env.SHELL_REPO ?? '';

export const LINKS = {
    install: '/docs/getting-started/install',
    docs: '/docs',
    contributing: `${SHELL_REPO}/contribute`,
    contributors: `${SHELL_REPO}/graphs/contributors`,
    support: `${SHELL_REPO}#need-help-or-support`,
    modules: `${SHELL_REPO}/tree/main/modules`,
    github: 'https://github.com/caelestia-dots',
    discord: process.env.DISCORD_INVITE ?? '',
    kofi: 'https://ko-fi.com/soramane',
};
