import { RIGID, type Deform } from './geometry';

export interface Spring {
    deform: Deform;
    velocity: Deform;
}

const STIFFNESS = 200;
const DAMPING = 16;
const MAX_STRETCH = 0.35;
const MIN_SPEED = 5;
const MIN_STEP = 0.001;
const MAX_STEP = 0.1;
const REST_EPSILON = 0.002;

const STILL: Deform = { xx: 0, xy: 0, yy: 0 };
const AXES = ['xx', 'xy', 'yy'] as const;

export const restingSpring = (): Spring => ({ deform: RIGID, velocity: STILL });

export const isResting = ({ deform, velocity }: Spring) =>
    AXES.every(
        (axis) =>
            Math.abs(deform[axis] - RIGID[axis]) < REST_EPSILON &&
            Math.abs(velocity[axis]) < REST_EPSILON
    );

const targetDeform = (vx: number, vy: number, speed: number, scale: number): Deform => {
    if (speed <= MIN_SPEED) return RIGID;
    const stretch = 1 + Math.min(speed * scale, MAX_STRETCH);
    const squash = 1 / stretch;
    const cos = vx / speed;
    const sin = vy / speed;
    return {
        xx: stretch * cos * cos + squash * sin * sin,
        xy: (stretch - squash) * cos * sin,
        yy: stretch * sin * sin + squash * cos * cos,
    };
};

export const stepSpring = (
    spring: Spring,
    vx: number,
    vy: number,
    dt: number,
    scale: number
): Spring => {
    if (dt < MIN_STEP || dt > MAX_STEP) return spring;
    const speed = Math.hypot(vx, vy);
    if (speed < MIN_SPEED && isResting(spring)) return restingSpring();

    const target = targetDeform(vx, vy, speed, scale);
    const next: Spring = { deform: { ...RIGID }, velocity: { ...STILL } };
    for (const axis of AXES) {
        const pull = STIFFNESS * (target[axis] - spring.deform[axis]) * dt;
        next.velocity[axis] = (spring.velocity[axis] + pull) / (1 + DAMPING * dt);
        next.deform[axis] = spring.deform[axis] + next.velocity[axis] * dt;
    }
    return speed < MIN_SPEED && isResting(next) ? restingSpring() : next;
};
