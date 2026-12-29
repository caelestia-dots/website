export const SCHEMES = [
    'caelestia',
    'catppuccin',
    'dracula',
    'everforest',
    'gruvbox',
    'onedark',
    'rosepine',
    'solarized',
    'tokyonight',
] as const;

export type Scheme = (typeof SCHEMES)[number];

export const DEFAULT_SCHEME: Scheme = 'caelestia';
export const SCHEME_KEY = 'scheme';
