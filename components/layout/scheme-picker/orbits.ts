import type { Scheme } from '@/lib/schemes';

interface Orbit {
    orbit: number;
    /** Degrees from straight down towards the left. */
    angle: number;
}

export const ORBIT_RADII = [75, 155, 235];

const [INNER, MIDDLE, OUTER] = ORBIT_RADII;

/** Equal steps over a quarter turn, so the ends of the orbits form a column and a row. */
export const ORBITS: Record<Scheme, Orbit> = {
    caelestia: { orbit: INNER, angle: 90 },
    catppuccin: { orbit: MIDDLE, angle: 0 },
    dracula: { orbit: OUTER, angle: 90 },
    everforest: { orbit: OUTER, angle: 60 },
    gruvbox: { orbit: MIDDLE, angle: 90 },
    rosepine: { orbit: OUTER, angle: 0 },
    solarized: { orbit: OUTER, angle: 30 },
    tokyonight: { orbit: MIDDLE, angle: 45 },
};
