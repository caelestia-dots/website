# Blob Surfaces Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Draw the hero border, scroll prompt, nav, scheme button and scheme
picker as merging, stretching blobs with one true shadow.

**Architecture:** A client `BlobCanvas` measures tagged elements in its nearest
`[data-blob-root]` and draws them with one WebGL2 distance-field shader. The
hero canvas draws the border and prompt; the header canvas draws everything
else, cut off at the border. CSS keeps owning layout, radii and motion, and
today's CSS surfaces stay as the first paint and fallback.

**Tech Stack:** Next.js 16, React 19, SCSS modules, raw WebGL2, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-23-blob-surfaces-design.md`

## Global Constraints

- No new dependency.
- Join radii: nav, tab and picker 24px at every width, prompt 11.5px. The CSS
  fallback matches, so the nav's `Corner` radius drops from 36px to 24px.
- Shadow: `drop-shadow(0 0 8px)` in 70% `--m3shadow`, as the header has now.
- Spring: stiffness 200, damping 16, max stretch 0.35, ignore speeds under
  5px/s, skip steps outside 1–100ms. Picker stretch scale: 0.000025.
- Device pixel ratio is capped at 2.
- Scrolling and resizing never stretch a shape.
- Transitions use existing `--motion-*` tokens (`e2e/motion.spec.ts`).
- `Corner` and the footer are unchanged.
- Commit through the `commit` skill, with no AI attribution. Never commit
  `.claude`.
- Run tests with `CHROMIUM_PATH=/usr/bin/chromium yarn test:e2e`.

## Review Focus

1. Toggling the picker rapidly: the drawer reverses smoothly, with no stuck
   stretch. (Task 4)
2. Resizing across 900px with the picker open: shapes follow, with no wobble.
   (Task 4)
3. Loading part-way down the page: the edge gap and joins are right. (Task 3)
4. Switching theme with the picker open: canvas and CSS colours fade together.
   (Task 3)
5. Returning to a hidden tab mid-animation: the picker settles. (Task 4)

## Files

| File                                  | Responsibility                    |
| ------------------------------------- | --------------------------------- |
| `components/ui/blob/geometry.ts`      | Pure shape, join and corner maths |
| `components/ui/blob/spring.ts`        | Pure stretch physics              |
| `components/ui/blob/shader.ts`        | GLSL source                       |
| `components/ui/blob/renderer.ts`      | WebGL2 setup and drawing          |
| `components/ui/blob/measure.ts`       | DOM to `Scene`                    |
| `components/ui/blob/index.tsx`        | `BlobCanvas`: lifecycle and loop  |
| `components/ui/blob/blob.module.scss` | Canvas placement                  |
| `e2e/pixels.ts`                       | Screenshot pixel reader for tests |

DOM contract, used because `Header` and `Hero` are server components:

| Attribute or property       | Meaning                                   |
| --------------------------- | ----------------------------------------- |
| `data-blob-root`            | Scope; gains `data-blob-ready` once drawn |
| `data-blob-frame`           | Element whose box is the border's inside  |
| `data-blob-shape="name"`    | A blob; radii come from `border-radius`   |
| `data-blob-exclude="name"`  | Never blend with that shape               |
| `data-blob-content`         | Child that stretches with its shape       |
| `--join`, `--bleed-right`   | Join radius; hidden extra width           |
| `--stretch`                 | Stretch scale; unset means rigid          |

---

### Task 1: Geometry and spring

**Files:**

- Create: `components/ui/blob/geometry.ts`, `components/ui/blob/spring.ts`
- Test: `e2e/blob-geometry.spec.ts` (pure, like `e2e/keylines.spec.ts`)

**Interfaces (produces):**

```ts
// geometry.ts
export interface Rect { x: number; y: number; width: number; height: number }
export type Radii = [tl: number, tr: number, br: number, bl: number];
export interface Deform { xx: number; xy: number; yy: number }
export const RIGID: Deform; // { xx: 1, xy: 0, yy: 1 }
export interface Shape {
  name: string;
  rect: Rect;
  radii: Radii;
  join: number;
  deform: Deform;
  excludes: string[];
}
export interface Scene { frame: Rect; frameRadius: number; shapes: Shape[] }
export const resolveScene: (scene: Scene) => Scene;

// spring.ts
export interface Spring { deform: Deform; velocity: Deform }
export const restingSpring: () => Spring;
export const isResting: (spring: Spring) => boolean;
export const stepSpring: (
  spring: Spring, vx: number, vy: number, dt: number, scale: number
) => Spring;
```

- [ ] **Step 1: Write the failing tests**

```ts
const frame = { x: 8, y: 8, width: 1904, height: 1000 };
const drawer = (x: number) => ({ x, y: 76, width: 238, height: 130 });

test('a corner squares off only where a neighbour meets it', () => {
  // tab: x 1844, y 8, 68 x 68, radii [0, 0, 0, 30], join 24
  const bottomLeft = (x: number) =>
    resolveScene(sceneWith(drawer(x))).shapes[0].radii[3];
  expect(bottomLeft(1880)).toBe(30);
  expect(bottomLeft(1704)).toBe(0);
});

test('excluded neighbours leave corners alone', () => {
  // same open scene, tab.excludes = ['drawer']
  expect(resolved.shapes[0].radii[3]).toBe(30);
});

test('stretches along its motion, then settles', () => {
  let spring = restingSpring();
  for (let i = 0; i < 6; i++)
    spring = stepSpring(spring, -1500, 0, 1 / 60, 0.000025);
  expect(spring.deform.xx).toBeGreaterThan(1);
  expect(spring.deform.yy).toBeLessThan(1);
  for (let i = 0; i < 120; i++)
    spring = stepSpring(spring, 0, 0, 1 / 60, 0.000025);
  expect(spring.deform).toEqual(RIGID);
  expect(isResting(spring)).toBe(true);
});

test('ignores crawling and long frames', () => {
  const rest = restingSpring();
  expect(stepSpring(rest, 4, 0, 1 / 60, 1)).toEqual(rest);
  expect(stepSpring(rest, 1500, 0, 0.5, 1)).toEqual(rest);
});
```

- [ ] **Step 2: Run** `yarn test:e2e blob-geometry`. Expected: FAIL, module not
  found.

- [ ] **Step 3: Implement `geometry.ts`**

- `resolveScene`: scale each corner radius by the lowest
  `cornerFillFactor(sd, k)` over non-excluded neighbours. `sd` is the signed
  distance from that corner to the neighbour's box and `k` the smaller join.
  Exclusion counts in either direction. Port `cornerFillFactor` from the
  shell's `blobshape.cpp`; `k = 0` returns 1.

- [ ] **Step 4: Implement `spring.ts`** by porting `BlobRect::updatePhysics`
  and `checkAtRest` from the shell's `blobrect.cpp`, including implicit
  damping. Rest thresholds: 0.002 per component, speed under 5. A step outside
  1–100ms returns the spring unchanged.

- [ ] **Step 5: Run** the same command. Expected: PASS.

- [ ] **Step 6: Commit** `feat: add blob geometry and spring`

---

### Task 2: Canvas, border and prompt

**Files:**

- Create: `components/ui/blob/{shader,renderer,measure}.ts`,
  `components/ui/blob/index.tsx`, `components/ui/blob/blob.module.scss`,
  `e2e/pixels.ts`
- Modify: `components/home/hero/index.tsx`,
  `components/home/hero/hero.module.scss`, `playwright.config.ts`
- Test: `e2e/blob.spec.ts`

**Interfaces:**

- Consumes: `Scene`, `Shape`, `resolveScene`, `RIGID` from Task 1.
- Produces:

```ts
// renderer.ts
export interface Renderer {
  draw: (scene: Scene, colour: string, origin: DOMRect, dpr: number) => void;
  dispose: () => void;
}
export const createRenderer: (
  canvas: HTMLCanvasElement, drawFrame: boolean
) => Renderer | null; // null without WebGL2 or on a compile failure

// measure.ts: coordinates are relative to the canvas
export const measureScene: (root: Element, canvas: HTMLCanvasElement) => Scene;

// index.tsx
export const BlobCanvas: (props: {
  drawFrame?: boolean; className?: string;
}) => JSX.Element;

// e2e/pixels.ts
export const pixels: (
  page: Page, points: [x: number, y: number][]
) => Promise<[r: number, g: number, b: number][]>;
```

- [ ] **Step 1: Prepare tests.** Add
  `args: ['--enable-unsafe-swiftshader']` to `launchOptions`. `pixels` takes a
  screenshot, loads it into an in-page 2D canvas and reads the points.

- [ ] **Step 2: Write the failing tests** at 1920x1080, where the prompt's box
  comes from `getByText('Scroll to explore')` (check the exact copy in
  `i18n/en-US.json`)

```ts
const SURFACE = [10, 15, 15];

test('hero canvas takes over', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#hero')).toHaveAttribute('data-blob-ready', '');
});

test('prompt joins the border with an arc', async ({ page }) => {
  // left = prompt box x, bottom = 1072; join radius 11.5
  const [filled, open] = await pixels(page, [
    [left - 2, bottom - 2],
    [left - 9, bottom - 9],
  ]);
  expect(filled).toEqual(SURFACE);
  expect(open).not.toEqual(SURFACE);
});

test('keeps the CSS surface without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await expect(page.getByText('Scroll to explore')).toHaveCSS(
    'background-color', 'rgb(10, 15, 15)');
  await expect(page.locator('[data-blob-ready]')).toHaveCount(0);
});

test('stops drawing when idle', async ({ page }) => {
  // init script wraps WebGL2RenderingContext.prototype.drawArrays to count
  // wait until ready plus 1s, record count, wait 500ms
  expect(after).toBe(before);
});
```

- [ ] **Step 3: Run** `yarn test:e2e blob.spec`. Expected: FAIL on takeover,
  arc and idle setup; the WebGL-less test may already pass.

- [ ] **Step 4: Write the shader.** Full-screen triangle, up to 8 shapes in
  uniform arrays. Port `sdRoundedBox4` and `smin` from `blob.frag`. The core:

```glsl
float blend(float a, float b, float k) {
  return k < 0.01 ? min(a, b) : smin(a, b, k);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uDpr;
  float frame = -roundedBox(p, uFrame, vec4(uFrameRadius));
  float merged = uDrawFrame ? frame : 1e10;
  for (int i = 0; i < uCount; i++) {
    d[i] = shapeDistance(p, i); // inverse deform about the centre, x min eigen
    merged = min(merged, blend(d[i], frame, uJoin[i]));
  }
  for (int i = 0; i < uCount; i++)
    for (int j = i + 1; j < uCount; j++)
      if ((uExclude[i] & (1 << j)) == 0)
        merged = min(merged, blend(d[i], d[j], min(uJoin[i], uJoin[j])));
  float alpha = clamp(0.5 - merged * uDpr, 0.0, 1.0);
  if (!uDrawFrame) alpha *= clamp(0.5 + frame * uDpr, 0.0, 1.0);
  outColour = vec4(uColour * alpha, alpha);
}
```

  The last cut keeps the header's silhouette off the border, so the two
  shadows never double up.

- [ ] **Step 5: Implement `renderer.ts` and `measure.ts`.** `measureScene`
  reads boxes with `getBoundingClientRect` minus the canvas's, radii and custom
  properties with `getComputedStyle`, and widens a rect by `--bleed-right`.
  `deform` is `RIGID` for now.

- [ ] **Step 6: Implement `BlobCanvas`.** An `aria-hidden` canvas with
  `pointer-events: none` and `color: var(--m3surface)`; its computed `color`
  is the draw colour.
  - Wake a `requestAnimationFrame` loop on document `transitionrun`, a
    `ResizeObserver` on the canvas, frame and shapes, and mount.
  - Each frame, measure and draw only if the scene, colour or size changed.
    Stop after 10 unchanged frames.
  - On resize, set the backing size and draw in the same callback, so the
    canvas is never shown blank.
  - Set `data-blob-ready` on the root after the first draw; remove it on
    unmount.

- [ ] **Step 7: Wire up the hero.** Root on the section, frame on `.window`,
  shape `prompt` on `.prompt` with `--join: 11.5px`. Put the canvas after
  `.window` in an `overflow: clip` wrapper with `inset: 0`; the canvas itself
  has `inset: -24px` and the drop shadow, because an 8px border alone would
  cast too thin a shadow. The text must sit above the canvas. When ready:
  prompt background transparent and `filter: none`, its corners
  `visibility: hidden`, `.window::after` shadow off.

- [ ] **Step 8: Run** `yarn test:e2e`. Expected: all PASS.

- [ ] **Step 9: Compare** before and after screenshots of the border corners
  and prompt in both themes. Expected: same outline, softness and strength.

- [ ] **Step 10: Commit** `feat: draw hero border and prompt as blobs`

---

### Task 3: Nav, scheme button and picker

**Files:**

- Modify: `components/layout/header/index.tsx`, `header.module.scss`,
  `components/layout/scheme-picker/index.tsx`, `scheme-picker.module.scss`
- Test: `e2e/blob.spec.ts`

**Interfaces:** consumes `BlobCanvas` and the DOM contract. Produces the
`drawer` shape and its `data-blob-content` wrapper for Task 4.

- [ ] **Step 1: Write the failing tests**

| Test                                  | Assertion                           |
| ------------------------------------- | ----------------------------------- |
| `nav joins the border with an arc`    | At nav left `x`: `(x-3, 11)` is     |
|                                       | surface, `(x-12, 20)` is not        |
| `closed picker leaves the border`     | `(1911, 160)` is not surface        |
| `open picker joins the button`        | `(1841, 73)` is surface once open   |
| `picker joins the nav when narrow`    | At 800px, open: 3px left of and     |
|                                       | below the drawer's top left is      |
|                                       | surface                             |
| `shadow is even where canvases meet`  | Down `x = 1908`, `y` 130 to 400:    |
|                                       | neighbouring pixels differ by < 6   |
| `no side shadow past the hero`        | Scrolled 1200, `(2, 400)` equals    |
|                                       | `(60, 400)`                         |
| `loads part-way down the page`        | Reload at 1200: tab right edge 1920 |
|                                       | and `(1917, 71)` is surface         |
| `canvas fades with the theme`         | Picker open, during a switch: nav   |
|                                       | and `body` colours within 12        |

  For the shadow test, first hide `.artwork` and set the window background to
  white. Repeat it scrolled by 200px.

- [ ] **Step 2: Run** `yarn test:e2e blob.spec`. Expected: the new join tests
  FAIL.

- [ ] **Step 3: Wire up the header.**
  - Root on `<header>`, with `BlobCanvas` as its first child: absolute, top 0,
    full width, 320px tall. The header's existing filter and clip-path stay
    and supply the shadow.
  - Add an empty `aria-hidden` frame element: top 8px,
    `inset-inline: var(--edge)`, 600px tall, no pointer events.
  - Shapes, all with `--join: 24px`: `nav` (excludes `tab`), `tab`, and
    `drawer` (`--bleed-right: 30px`).
  - Change `--radius` on `.cornerLeft` and `.cornerRight` from 36px to 24px.
  - When ready: the three backgrounds are transparent, corners and
    `.drawer::after` are hidden, and the open tab keeps its 30px radius, since
    `resolveScene` now squares it.

- [ ] **Step 4: Keep the slide in step with the canvas.** Browsers run
  `translate` transitions off the main thread, so text could lead its
  background. Register `--slide` (`<number>`, not inherited, initial 0), set it
  to 1 when closed, transition it with `--motion-default-spatial`, and use
  `translate: calc(var(--slide) * (100% + var(--join))) 0`. That parks it 24px
  behind the border, where the blend is exactly flush; 8px bulges by 3.5px.

- [ ] **Step 5: Wrap the drawer's contents** in one `data-blob-content`
  element, leaving padding on the drawer.

- [ ] **Step 6: Run** `yarn test:e2e`. Expected: all PASS.

- [ ] **Step 7: Shadow gate.** Screenshot 1920, 800 and 360px, both themes,
  picker closed, moving and open, at scroll 0, 200 and 1200. If a seam or
  doubled shadow shows, stop and discuss with the user.

- [ ] **Step 8: Commit** `feat: draw nav and scheme picker as blobs`

---

### Task 4: Stretch

**Files:**

- Modify: `components/ui/blob/index.tsx`, `components/ui/blob/measure.ts`,
  `scheme-picker.module.scss`
- Test: `e2e/blob.spec.ts`

**Interfaces:** consumes `stepSpring`, `restingSpring`, `isResting`. Changes
`measureScene` to
`(root, canvas, deforms: ReadonlyMap<string, Deform>) => Scene`.

- [ ] **Step 1: Write the failing tests.** Sample the drawer content's
  computed `transform` each frame for 1.5s.

| Test                                | Assertion                            |
| ----------------------------------- | ------------------------------------ |
| `picker contents stretch, settle`   | Some frame has `a > 1.004` and       |
|                                     | `d < 1`; the last is `none`          |
| `rapid toggling settles`            | 5 clicks 80ms apart: ends `none`     |
| `resizing never stretches`          | Open, resize 1920 to 800: all `none` |
| `scrolling never stretches`         | Open, scroll to 600: all `none`      |
| `reduced motion joins, no stretch`  | All `none`; open join still filled   |
| `settles after a stalled frame`     | Open, block 400ms: ends `none`       |

- [ ] **Step 2: Run** `yarn test:e2e blob.spec`. Expected: the stretch test
  FAILS.

- [ ] **Step 3: Implement.** Set `--stretch: 0.000025` on `.drawer`. Keep a
  spring and last centre per shape with a `--stretch`.
  - Velocity is the centre's movement relative to the canvas over real time.
  - When the canvas size changes, or on the first frame after waking, reset
    the last centre without stepping.
  - With `prefers-reduced-motion`, skip springs.
  - Pass deforms to `measureScene` and set
    `transform: matrix(xx, xy, xy, yy, 0, 0)` on the content, with its origin
    at the blob's centre, bleed included. Clear it at rest.
  - The loop stops only when every spring is resting.

- [ ] **Step 4: Run** `yarn test:e2e`. Expected: all PASS.

- [ ] **Step 5: Commit** `feat: stretch scheme picker as it moves`

---

### Task 5: Context loss and final checks

**Files:**

- Modify: `components/ui/blob/index.tsx`
- Test: `e2e/blob.spec.ts`

- [ ] **Step 1: Write the failing test** `falls back when WebGL is lost`: use
  `WEBGL_lose_context` on the header canvas. After `loseContext()`, the header
  has no `data-blob-ready` and the nav background is `rgb(10, 15, 15)`. After
  `restoreContext()`, `data-blob-ready` returns.

- [ ] **Step 2: Run it.** Expected: FAIL.

- [ ] **Step 3: Implement.** On `webglcontextlost`, call `preventDefault`,
  stop the loop, remove the attribute and clear content transforms. On
  `webglcontextrestored`, create a new renderer and wake.

- [ ] **Step 4: Run everything.** `yarn test:e2e`, `yarn lint`,
  `yarn prettier:test`, `npx tsc --noEmit`,
  `npx stylelint "**/*.scss"`. Expected: no failures.

- [ ] **Step 5: Commit** `feat: restore CSS surfaces on WebGL loss`
