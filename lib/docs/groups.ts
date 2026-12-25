export interface DocsGroup {
    id: string;
    title: string;
    description: string;
    /** File name in public/icons. */
    icon: string;
    /** File name in public/shapes. */
    shape: string;
    /** Preferred card width in px. */
    width: number;
    /** MDX file names, in order. */
    pages: readonly string[];
}

export const GROUPS: readonly DocsGroup[] = [
    {
        id: 'getting-started',
        title: 'Getting started',
        description: 'New here? Install Caelestia, take your first steps and keep it up to date.',
        icon: 'rocket_launch-fill',
        shape: 'cookie-9',
        width: 700,
        pages: ['install', 'first-steps', 'updating'],
    },
    {
        id: 'using-caelestia',
        title: 'Using Caelestia',
        description: 'Find your way around the desktop and make it look like yours.',
        icon: 'widgets-fill',
        shape: 'clover-4',
        width: 480,
        pages: ['keybinds', 'launcher', 'wallpapers', 'colour-schemes'],
    },
    {
        id: 'configuring',
        title: 'Configuring',
        description: 'Change how the shell, Hyprland and CLI behave.',
        icon: 'tune-fill',
        shape: 'pentagon',
        width: 440,
        pages: ['shell', 'hyprland', 'monitors', 'cli'],
    },
    {
        id: 'advanced',
        title: 'Advanced',
        description: 'Install by hand, use Nix or write your own templates.',
        icon: 'terminal-fill',
        shape: 'cookie-9',
        width: 430,
        pages: ['manual-install', 'home-manager', 'user-templates', 'shortcuts-ipc'],
    },
    {
        id: 'help',
        title: 'Help',
        description: 'Common problems and how to get involved.',
        icon: 'help-fill',
        shape: 'clover-4',
        width: 300,
        pages: ['faq', 'contributing'],
    },
];
