import { OUTLINES } from './outlines';

type Point = [x: number, y: number];
type Shape = [outline: keyof typeof OUTLINES, x: number, y: number, size: number];
type Ripple = { x: number; y: number; start: number };

const TAU = Math.PI * 2;
const OUTLINE_SIZE = 100;
const OUTLINE_POINTS = 180;

const DRIFT_RANGE = 0.015;
const SPIN_SPEED = 0.05;
const PARALLAX = 0.35;

const MAX_STARS = 320;
const AREA_PER_STAR = 13000;

const RIPPLE_STRENGTH = 36;
const RIPPLE_SPEED = 700;
const RIPPLE_WIDTH = 110;
const RIPPLE_FALLOFF = 900;

// x runs from -1 (left edge) to 1 (right edge), y from 0 (top) to 1 (bottom)
const LAYERS: { colour: string; opacity: number; shapes: Shape[] }[] = [
    {
        colour: '--large',
        opacity: 0.5,
        shapes: [
            ['cookie9', -1.04, 0.3, 0.86],
            ['cookie7', -0.72, 1, 0.46],
            ['cookie12', 1.06, 0.8, 0.74],
            ['cookie7', 0.92, 0.36, 0.42],
        ],
    },
    {
        colour: '--medium',
        opacity: 0.5,
        shapes: [
            ['cookie4', -0.5, 0.14, 0.3],
            ['cookie12', -0.93, 0.68, 0.2],
            ['cookie9', 0.4, 0.04, 0.26],
            ['cookie6', 0.75, 0.15, 0.22],
        ],
    },
    {
        colour: '--small',
        opacity: 1,
        shapes: [
            ['cookie9', -0.5, 0.61, 0.11],
            ['circle', -0.8, 0.87, 0.09],
            ['circle', -0.61, 0.5, 0.07],
            ['cookie6', -0.33, 0.9, 0.07],
            ['cookie4', 0.55, 0.84, 0.13],
            ['circle', 0.6, 0.5, 0.1],
            ['cookie9', 0.7, 0.65, 0.06],
            ['circle', 0.35, 0.94, 0.045],
        ],
    },
];
const LARGEST = Math.max(...LAYERS.flatMap(({ shapes }) => shapes.map(([, , , size]) => size)));

const seededRandom = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const createStars = () => {
    const random = seededRandom(7);
    return Array.from({ length: MAX_STARS }, () => ({
        x: random(),
        y: random(),
        radius: 0.5 + random() ** 2,
        opacity: 0.4 + random() * 0.6,
    }));
};

const cubicAt = (a: number, b: number, c: number, d: number, t: number) =>
    (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c + t ** 3 * d;

const sampleOutline = (path: string) => {
    const coords = path.match(/[\d.-]+/g)!.map((value) => Number(value) / OUTLINE_SIZE - 0.5);
    const curves = (coords.length - 2) / 6;
    const steps = Math.ceil(OUTLINE_POINTS / curves);
    return Array.from({ length: curves * steps }, (_, i): Point => {
        const [x0, y0, x1, y1, x2, y2, x3, y3] = coords.slice(Math.floor(i / steps) * 6);
        const t = (i % steps) / steps;
        return [cubicAt(x0, x1, x2, x3, t), cubicAt(y0, y1, y2, y3, t)];
    });
};

const createLayers = () => {
    let index = 0;
    return LAYERS.map(({ shapes, ...layer }) => ({
        ...layer,
        shapes: shapes.map(([outline, x, y, size]) => ({
            points: sampleOutline(OUTLINES[outline]),
            x,
            y,
            size,
            phase: index * 2.4,
            spin: index++ % 2 ? SPIN_SPEED : -SPIN_SPEED,
        })),
    }));
};

const displace = ([x, y]: Point, ripples: Ripple[], now: number): Point => {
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

const traceSmooth = (ctx: CanvasRenderingContext2D, points: Point[]) => {
    for (let i = 0; i <= points.length; i++) {
        const [x, y] = points[i % points.length];
        const [nextX, nextY] = points[(i + 1) % points.length];
        const middle: Point = [(x + nextX) / 2, (y + nextY) / 2];
        if (i === 0) ctx.moveTo(...middle);
        else ctx.quadraticCurveTo(x, y, ...middle);
    }
};

const replaceFill = (ctx: CanvasRenderingContext2D, opacity: number) => {
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fill();
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fill();
};

export const startScene = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const target = canvas.parentElement!;
    const theme = getComputedStyle(canvas);
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const stars = createStars();
    const layers = createLayers();
    let ripples: Ripple[] = [];
    let width = 0;
    let height = 0;
    let time = 0;
    let last = 0;
    let request = 0;

    const drawStarsBehind = (now: number) => {
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = theme.getPropertyValue('--m3secondary');
        for (const star of stars.slice(0, (width * height) / AREA_PER_STAR)) {
            const [x, y] = displace([star.x * width, star.y * height], ripples, now);
            ctx.globalAlpha = star.opacity;
            ctx.beginPath();
            ctx.arc(x, y, star.radius, 0, TAU);
            ctx.fill();
        }
    };

    const drawShapes = (now: number) => {
        const scale = Math.min(height, width * 0.9);
        const range = scale * DRIFT_RANGE;
        const scroll = reducedMotion.matches ? 0 : scrollY;

        for (const { colour, opacity, shapes } of layers) {
            ctx.beginPath();
            for (const { points, x, y, size, phase, spin } of shapes) {
                const driftX =
                    0.6 * Math.sin(time * 0.42 + phase) + 0.4 * Math.sin(time * 0.26 + phase * 2);
                const driftY =
                    0.6 * Math.cos(time * 0.34 + phase) + 0.4 * Math.sin(time * 0.22 + phase);
                const centreX = ((1 + x) * width) / 2 + range * driftX;
                const centreY =
                    y * height + range * driftY - scroll * PARALLAX * (1 - size / LARGEST);
                const cos = Math.cos(phase + time * spin) * size * scale;
                const sin = Math.sin(phase + time * spin) * size * scale;
                const outline = points.map(([px, py]) =>
                    displace(
                        [centreX + px * cos - py * sin, centreY + px * sin + py * cos],
                        ripples,
                        now
                    )
                );
                traceSmooth(ctx, outline);
            }
            ctx.fillStyle = theme.getPropertyValue(colour);
            replaceFill(ctx, opacity);
        }
    };

    const draw = (now: number) => {
        if (!reducedMotion.matches) time += Math.min(0.05, (now - last) / 1000);
        last = now;
        const lifetime = ((Math.hypot(width, height) + RIPPLE_WIDTH * 3) / RIPPLE_SPEED) * 1000;
        ripples = ripples.filter(({ start }) => now - start < lifetime);
        ctx.clearRect(0, 0, width, height);
        drawShapes(now);
        drawStarsBehind(now);
        request = requestAnimationFrame(draw);
    };

    const addRipple = (event: MouseEvent) => {
        if (reducedMotion.matches || (event.target as Element).closest('a')) return;
        const { left, top } = canvas.getBoundingClientRect();
        ripples.push({ x: event.clientX - left, y: event.clientY - top, start: performance.now() });
    };

    const resizeObserver = new ResizeObserver(() => {
        const ratio = Math.min(devicePixelRatio, 2);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        ctx.scale(ratio, ratio);
    });
    const visibilityObserver = new IntersectionObserver(([{ isIntersecting }]) => {
        cancelAnimationFrame(request);
        if (isIntersecting) request = requestAnimationFrame(draw);
    });

    resizeObserver.observe(canvas);
    visibilityObserver.observe(canvas);
    target.addEventListener('click', addRipple);

    return () => {
        cancelAnimationFrame(request);
        resizeObserver.disconnect();
        visibilityObserver.disconnect();
        target.removeEventListener('click', addRipple);
    };
};
