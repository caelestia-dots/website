import { displace, type Point } from './ripples';
import { sampleOutline, type Frame, type ShapeLayer, type ShapeRenderer } from './shapes';

const OUTLINE_POINTS = 180;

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

export const createPathRenderer = (layers: ShapeLayer[]): ShapeRenderer => {
    const outlines = layers.map(({ shapes }) =>
        shapes.map(({ outline }) => sampleOutline(outline, OUTLINE_POINTS))
    );

    const draw = (ctx: CanvasRenderingContext2D, { colours, placements, ripples, now }: Frame) => {
        let shape = 0;
        layers.forEach(({ opacity }, layer) => {
            ctx.beginPath();
            for (const points of outlines[layer]) {
                const [centreX, centreY, size, angle] = placements[shape++];
                const cos = Math.cos(angle) * size;
                const sin = Math.sin(angle) * size;
                const place = ([x, y]: Point) =>
                    displace(
                        [centreX + x * cos - y * sin, centreY + x * sin + y * cos],
                        ripples,
                        now
                    );
                traceSmooth(ctx, points.map(place));
            }
            ctx.fillStyle = colours[layer];
            replaceFill(ctx, opacity);
        });
    };

    return { draw, dispose: () => {} };
};
