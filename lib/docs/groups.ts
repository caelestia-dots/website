export interface DocsGroup {
    id: string;
    title: string;
    /** Fits under an icon in the phone sheet. */
    shortTitle: string;
    description: string;
    /** Has a `-fill` file in public/icons and a glyph in app/assets/GroupIcons.woff2. */
    icon: string;
    /** File name in public/shapes, also in components/docs/bar/_shapes.scss. */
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
        shortTitle: 'Start',
        description: 'New here? Install Caelestia, take your first steps and keep it up to date.',
        icon: 'rocket_launch',
        shape: 'cookie-9',
        width: 690,
        pages: ['install', 'first-steps', 'updating'],
    },
    {
        id: 'modules',
        title: 'Modules',
        shortTitle: 'Modules',
        description: 'See what each part of the shell does and how to set it up.',
        icon: 'widgets',
        shape: 'clover-4',
        width: 496,
        pages: [
            'taskbar',
            'dashboard',
            'launcher',
            'sidebar-notifications',
            'utilities',
            'osd-session',
            'lock-screen',
            'nexus',
            'screenshots',
            'background',
        ],
    },
    {
        id: 'configuring',
        title: 'Configuring',
        shortTitle: 'Configure',
        description: 'Change how the shell and CLI behave, and make them look like yours.',
        icon: 'tune',
        shape: 'sunny',
        width: 440,
        pages: ['shell', 'cli', 'keybinds', 'wallpapers', 'colour-schemes'],
    },
    {
        id: 'advanced',
        title: 'Advanced',
        shortTitle: 'Advanced',
        description: 'Install by hand, use Nix or write your own templates.',
        icon: 'terminal',
        shape: 'cookie-4',
        width: 430,
        pages: ['manual-install', 'home-manager', 'user-templates', 'shortcuts-ipc'],
    },
    {
        id: 'help',
        title: 'Help',
        shortTitle: 'Help',
        description: 'Common problems and how to get involved.',
        icon: 'help',
        shape: 'cookie-6',
        width: 300,
        pages: ['faq', 'contributing'],
    },
];
