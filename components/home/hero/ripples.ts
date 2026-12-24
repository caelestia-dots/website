export type Point = [x: number, y: number];
export type Ripple = { x: number; y: number; start: number };

export const MAX_RIPPLES = 24;
export const RIPPLE_SPEED = 700;
export const RIPPLE_WIDTH = 110;
export const RIPPLE_STRENGTH = 36;
const RIPPLE_FALLOFF = 900;

export const displace = ([x, y]: Point, ripples: Ripple[], now: number): Point => {
    let [offsetX, offsetY] = [0, 0];
    for (const ripple of ripples) {
        const dx = x - ripple.x;
        const dy = y - ripple.y;
        const distance = Math.hypot(dx, dy) || 1;
        const age = (now - ripple.start) / 1000;
        const phase = (distance - RIPPLE_SPEED * age) / RIPPLE_WIDTH;
        const wave = Math.exp(-phase * phase) * Math.cos(phase * 2.2);
        const easeIn = Math.min(1, distance / 60) * Math.min(1, age / 0.12);
        const push = RIPPLE_STRENGTH * wave * easeIn * Math.exp(-distance / RIPPLE_FALLOFF);
        offsetX += (dx / distance) * push;
        offsetY += (dy / distance) * push;
    }
    return [x + offsetX, y + offsetY];
};

// The shader needs the point that displace would move to p, so it solves for it iteratively
export const RIPPLE_GLSL = `
uniform vec3 ripples[${MAX_RIPPLES}];
uniform int rippleCount;

vec2 rippleOffset(vec2 p) {
    vec2 offset = vec2(0.0);
    for (int i = 0; i < rippleCount; i++) {
        vec2 delta = p - ripples[i].xy;
        float reach = max(length(delta), 0.001);
        float age = ripples[i].z;
        float phase = (reach - float(${RIPPLE_SPEED}) * age) / float(${RIPPLE_WIDTH});
        float wave = exp(-phase * phase) * cos(phase * 2.2);
        float easeIn = min(1.0, reach / 60.0) * min(1.0, age / 0.12);
        float falloff = exp(-reach / float(${RIPPLE_FALLOFF}));
        offset += delta / reach * float(${RIPPLE_STRENGTH}) * wave * easeIn * falloff;
    }
    return offset;
}

vec2 undisplace(vec2 p) {
    vec2 source = p;
    for (int i = 0; i < 4 && rippleCount > 0; i++) source = p - rippleOffset(source);
    return source;
}
`;
