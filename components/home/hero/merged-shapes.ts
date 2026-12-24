import { OUTLINES } from './outlines';
import { RIPPLE_GLSL, RIPPLE_STRENGTH } from './ripples';
import {
    sampleOutline,
    type Frame,
    type Outline,
    type Placement,
    type ShapeLayer,
    type ShapeRenderer,
} from './shapes';

const TAU = Math.PI * 2;
const OUTLINE_POINTS = 720;
const RADII = 512;
const MAX_RADIUS = 0.53;
const TILE_SIZE = 64;
const OUTLINE_NAMES = Object.keys(OUTLINES) as Outline[];

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in ivec3 tile;
uniform vec2 pixels;
uniform float ratio;
flat out int nearby;

void main() {
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    vec2 position = (vec2(tile.xy) + corner) * float(${TILE_SIZE}) * ratio / pixels;
    gl_Position = vec4(position.x * 2.0 - 1.0, 1.0 - position.y * 2.0, 0.0, 1.0);
    nearby = tile.z;
}`;

const fragmentShader = (layerCount: number, shapeCount: number) => `#version 300 es
precision highp float;

uniform sampler2D radii;
uniform sampler2D colours;
uniform vec2 pixels;
uniform float ratio;
uniform vec4 placements[${shapeCount}];
uniform float rows[${shapeCount}];
uniform int layerEnds[${layerCount}];
uniform float opacities[${layerCount}];
uniform float blends[${layerCount}];
flat in int nearby;
out vec4 result;

${RIPPLE_GLSL}

float smoothMin(float a, float b, float blend) {
    float overlap = max(blend - abs(a - b), 0.0) / blend;
    return min(a, b) - overlap * overlap * blend * 0.25;
}

float distanceTo(int shape, vec2 p) {
    vec4 placement = placements[shape];
    vec2 delta = p - placement.xy;
    float turns = (atan(delta.y, delta.x) - placement.w) / ${TAU};
    return length(delta) - placement.z * textureLod(radii, vec2(turns, rows[shape]), 0.0).r;
}

void main() {
    vec2 p = undisplace(vec2(gl_FragCoord.x, pixels.y - gl_FragCoord.y) / ratio);
    result = vec4(0.0);
    int shape = 0;
    for (int layer = 0; layer < ${layerCount}; layer++) {
        float edge = 1e5;
        for (; shape < layerEnds[layer]; shape++)
            if ((nearby >> shape & 1) == 1)
                edge = smoothMin(edge, distanceTo(shape, p), blends[layer]);
        if (edge == 1e5) continue;
        float pixel = max(length(vec2(dFdx(edge), dFdy(edge))), 1e-4);
        vec3 colour = texelFetch(colours, ivec2(layer, 0), 0).rgb;
        vec4 fill = vec4(colour, 1.0) * opacities[layer];
        result = mix(result, fill, clamp(0.5 - edge / pixel, 0.0, 1.0));
    }
}`;

const radiiOf = (outline: Outline) => {
    const polar = sampleOutline(outline, OUTLINE_POINTS)
        .map(([x, y]) => ({ turns: (Math.atan2(y, x) / TAU + 1) % 1, radius: Math.hypot(x, y) }))
        .sort((a, b) => a.turns - b.turns);
    const [first] = polar;
    const final = polar[polar.length - 1];
    const ring = [
        { ...final, turns: final.turns - 1 },
        ...polar,
        { ...first, turns: first.turns + 1 },
    ];
    return Array.from({ length: RADII }, (_, i) => {
        const turns = (i + 0.5) / RADII;
        const next = ring.findIndex((point) => point.turns > turns);
        const [from, to] = [ring[next - 1], ring[next]];
        const t = (turns - from.turns) / (to.turns - from.turns);
        return from.radius + (to.radius - from.radius) * t;
    });
};

const isSoftwareRendered = (gl: WebGL2RenderingContext) => {
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
    return /swiftshader|llvmpipe|softpipe|basic render/i.test(name);
};

// Lists the tiles that shapes can reach, each with a bitmask of those shapes
const findTiles = (width: number, height: number, placements: Placement[], reaches: number[]) => {
    const tiles: number[] = [];
    for (let row = 0; row * TILE_SIZE < height; row++) {
        for (let column = 0; column * TILE_SIZE < width; column++) {
            const middleX = (column + 0.5) * TILE_SIZE;
            const middleY = (row + 0.5) * TILE_SIZE;
            const nearby = placements.reduce((mask, [x, y], i) => {
                const gapX = Math.max(0, Math.abs(x - middleX) - TILE_SIZE / 2);
                const gapY = Math.max(0, Math.abs(y - middleY) - TILE_SIZE / 2);
                return gapX ** 2 + gapY ** 2 < reaches[i] ** 2 ? mask | (1 << i) : mask;
            }, 0);
            if (nearby) tiles.push(column, row, nearby);
        }
    }
    return new Int32Array(tiles);
};

const createProgram = (gl: WebGL2RenderingContext, fragment: string) => {
    const program = gl.createProgram();
    for (const [type, source] of [
        [gl.VERTEX_SHADER, VERTEX_SHADER],
        [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    return program;
};

const bindTexture = (gl: WebGL2RenderingContext, unit: number, filter: number) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
};

export const createMergedRenderer = (layers: ShapeLayer[]): ShapeRenderer | undefined => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl || isSoftwareRendered(gl)) return;

    const swatches = document.createElement('canvas');
    swatches.width = layers.length;
    swatches.height = 1;
    const swatchContext = swatches.getContext('2d')!;
    const shapes = layers.flatMap((layer) => layer.shapes);
    const shapeBlends = layers.flatMap(({ blend, shapes }) => shapes.map(() => blend));
    const radii = new Float32Array(OUTLINE_NAMES.flatMap(radiiOf));
    let uniform: (name: string) => WebGLUniformLocation | null;

    const setup = () => {
        const program = createProgram(gl, fragmentShader(layers.length, shapes.length));
        gl.useProgram(program);
        const locations = new Map<string, WebGLUniformLocation | null>();
        uniform = (name) => {
            if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
            return locations.get(name)!;
        };

        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.enableVertexAttribArray(0);
        gl.vertexAttribIPointer(0, 3, gl.INT, 0, 0);
        gl.vertexAttribDivisor(0, 1);

        bindTexture(gl, 0, gl.LINEAR);
        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.R16F,
            RADII,
            OUTLINE_NAMES.length,
            0,
            gl.RED,
            gl.FLOAT,
            radii
        );
        bindTexture(gl, 1, gl.NEAREST);

        let end = 0;
        const rowOf = ({ outline }: { outline: Outline }) =>
            (OUTLINE_NAMES.indexOf(outline) + 0.5) / OUTLINE_NAMES.length;
        gl.uniform1i(uniform('radii'), 0);
        gl.uniform1i(uniform('colours'), 1);
        gl.uniform1fv(uniform('rows'), shapes.map(rowOf));
        gl.uniform1iv(
            uniform('layerEnds'),
            layers.map((layer) => (end += layer.shapes.length))
        );
        gl.uniform1fv(
            uniform('opacities'),
            layers.map(({ opacity }) => opacity)
        );
    };

    const uploadColours = (colours: string[]) => {
        colours.forEach((colour, i) => {
            swatchContext.fillStyle = colour;
            swatchContext.fillRect(i, 0, 1, 1);
        });
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, swatches);
    };

    const draw = (
        ctx: CanvasRenderingContext2D,
        { width, height, ratio, scale, colours, placements, ripples, now }: Frame
    ) => {
        const pixelWidth = Math.floor(width * ratio);
        const pixelHeight = Math.floor(height * ratio);
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
        gl.viewport(0, 0, pixelWidth, pixelHeight);

        uploadColours(colours);
        gl.uniform2f(uniform('pixels'), pixelWidth, pixelHeight);
        gl.uniform1f(uniform('ratio'), ratio);
        gl.uniform4fv(uniform('placements'), placements.flat());
        gl.uniform1fv(
            uniform('blends'),
            layers.map(({ blend }) => blend * scale)
        );
        gl.uniform1i(uniform('rippleCount'), ripples.length);
        if (ripples.length)
            gl.uniform3fv(
                uniform('ripples'),
                ripples.flatMap(({ x, y, start }) => [x, y, (now - start) / 1000])
            );

        const rippleReach = RIPPLE_STRENGTH * ripples.length;
        const reaches = placements.map(
            ([, , size], i) => size * MAX_RADIUS + shapeBlends[i] * scale + rippleReach
        );
        const tiles = findTiles(width, height, placements, reaches);
        gl.bufferData(gl.ARRAY_BUFFER, tiles, gl.STREAM_DRAW);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, tiles.length / 3);

        ctx.save();
        ctx.resetTransform();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(canvas, 0, 0);
        ctx.restore();
    };

    setup();
    canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', setup);

    const dispose = () => {
        canvas.removeEventListener('webglcontextrestored', setup);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
    };

    return { draw, dispose };
};
