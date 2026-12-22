const DOTS_REPO = process.env.DOTS_REPO ?? '';
const SHELL_REPO = process.env.SHELL_REPO ?? '';

export const LINKS = {
    install: `${DOTS_REPO}#installation-arch-linux`,
    docs: `${SHELL_REPO}#readme`,
    contributing: `${SHELL_REPO}/contribute`,
    contributors: `${SHELL_REPO}/graphs/contributors`,
    support: `${SHELL_REPO}#need-help-or-support`,
    modules: `${SHELL_REPO}/tree/main/modules`,
    github: 'https://github.com/caelestia-dots',
    discord: process.env.DISCORD_INVITE ?? '',
    kofi: 'https://ko-fi.com/soramane',
};
