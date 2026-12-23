import {
    borderInset,
    isExcluded,
    resolveScene,
    stretchedHalfSize,
    type Rect,
    type Scene,
    type Shape,
} from './geometry';
import { FRAGMENT, MAX_SHAPES, VERTEX } from './shader';

export interface Renderer {
    draw: (scene: Scene, colour: string, dpr: number) => void;
    dispose: () => void;
}

const centred = ({ x, y, width, height }: Rect) => [
    x + width / 2,
    y + height / 2,
    width / 2,
    height / 2,
];

const invert = ({ deform: { xx, xy, yy } }: Shape) => {
    const determinant = xx * yy - xy * xy;
    const smallestEigenvalue = (xx + yy) / 2 - Math.hypot((xx - yy) / 2, xy);
    return [yy / determinant, -xy / determinant, xx / determinant, smallestEigenvalue];
};

const excludeMask = (shape: Shape, shapes: Shape[]) =>
    shapes.reduce((mask, other, i) => (isExcluded(shape, other) ? mask | (1 << i) : mask), 0);

const channels = (colour: string) =>
    colour
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map((channel) => Number(channel) / 255);

const compile = (gl: WebGL2RenderingContext) => {
    const program = gl.createProgram();
    for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX],
        [gl.FRAGMENT_SHADER, FRAGMENT],
    ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
};

export const createRenderer = (canvas: HTMLCanvasElement, drawFrame: boolean): Renderer | null => {
    const gl = canvas.getContext('webgl2', { antialias: false });
    const program = gl && compile(gl);
    if (!program) return null;

    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const uniforms = {
        height: uniform('uHeight'),
        dpr: uniform('uDpr'),
        colour: uniform('uColour'),
        drawFrame: uniform('uDrawFrame'),
        frame: uniform('uFrame'),
        frameRadius: uniform('uFrameRadius'),
        count: uniform('uCount'),
        rect: uniform('uRect'),
        radii: uniform('uRadii'),
        inverse: uniform('uInverse'),
        join: uniform('uJoin'),
        exclude: uniform('uExclude'),
        inset: uniform('uInset'),
        own: uniform('uOwn'),
    };

    return {
        draw: (scene, colour, dpr) => {
            const { frame, frameRadius, guests, shapes: resolved } = resolveScene(scene);
            const shapes = resolved.slice(0, MAX_SHAPES);
            gl.viewport(0, 0, canvas.width, canvas.height);
            gl.useProgram(program);
            gl.uniform1f(uniforms.height, canvas.height);
            gl.uniform1f(uniforms.dpr, dpr);
            gl.uniform3fv(uniforms.colour, channels(colour));
            gl.uniform1i(uniforms.drawFrame, Number(drawFrame));
            gl.uniform4fv(uniforms.frame, centred(frame));
            gl.uniform1f(uniforms.frameRadius, frameRadius);
            gl.uniform1i(uniforms.count, shapes.length);
            gl.uniform1i(uniforms.own, resolved.length - guests);
            gl.uniform2fv(
                uniforms.inset,
                shapes.flatMap((shape) => [borderInset(shape, scene), stretchedHalfSize(shape).y])
            );
            gl.uniform4fv(
                uniforms.rect,
                shapes.flatMap(({ rect }) => centred(rect))
            );
            gl.uniform4fv(
                uniforms.radii,
                shapes.flatMap(({ radii }) => radii)
            );
            gl.uniform4fv(uniforms.inverse, shapes.flatMap(invert));
            gl.uniform1fv(
                uniforms.join,
                shapes.map(({ join }) => join)
            );
            gl.uniform1iv(
                uniforms.exclude,
                shapes.map((shape) => excludeMask(shape, shapes))
            );
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        },
        dispose: () => gl.deleteProgram(program),
    };
};
