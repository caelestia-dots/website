# Homepage Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder homepage with the Figma design: hero,
showcase carousel, highlighted modules, footer, sticky nav, scheme picker with
a light/dark toggle.

**Architecture:** Server components for all static markup; only the scheme
picker, carousel and hero edge observer are client components. Every colour is
an `--m3*` role, so switching `data-theme` recolours the whole page. One-colour
icons are drawn through CSS masks and the hero is inline SVG, so both follow it.
The carousel maps native scrolling to Material keylines in a pure module.

**Tech Stack:** Next.js 16, React 19, SCSS modules, next-intl, next-themes,
Playwright (new, dev only).

**Spec:** Figma file `wKIuzBqHUahixpn6Sdo1rj`, frame **Desktop - 7**
(`6095:1430`), plus its open comments. `Desktop - 6` (`6065:1120`) is the
full-length render to compare against at 1920px wide.

## Decisions

Agreed with the user on 2026-12-23:

- No docs or install pages exist, so those links go to the repo READMEs.
- The Screenshot and Lock screen previews ship as they are.
- Every scheme has a light and a dark mode, with a toggle in the scheme panel.
  Only Caelestia ships for now.
- "Unofficial Live Image" is dropped.
- The carousel shows clips from two recordings, follows the Material 3
  carousel, changes its item count with width, and has parallax.

## Global Constraints

- Colours only through `--m3*` roles, never Figma hex values.
- Role values are the ones already in `globals.scss`. They match lib's
  Caelestia `dark.txt` and `light.txt` exactly (checked 2026-12-23).
- The site follows **Material 3 Expressive**. Shapes are M3 Expressive shapes:
  use the Figma exports, never hand-drawn substitutes.
- Motion uses the tokens from Task 1, never ad hoc curves.
- Controls have M3 state layers in their content colour: 8% on hover, 10% on
  focus and press. Buttons morph to a 16px radius while pressed, using
  `--motion-fast-spatial`.
- Text: Google Sans Flex, `ROND` 25. Weights 400, 500, 600 and 800 only.
- Module cards keep different corner radii. Never normalise them.
- No idle interface animation; motion follows user input. The one exception is
  the focused carousel clip, which plays while on screen and can be paused.
- No install section, stats, badges, copyright line or feature list.
- All copy lives in `i18n/en-US.json`.
- No code comments unless the code cannot be made clear without one.
- Commit through the `commit` skill, with no AI attribution. Never stage
  `.claude`.
- Subagents run on the latest Sonnet.

Figma colour to role:

| Figma     | Role                   | Figma     | Role                 |
| --------- | ---------------------- | --------- | -------------------- |
| `#0e1514` | `surface`              | `#80d4d5` | `primary`            |
| `#1a2121` | `surfaceContainer`     | `#003737` | `onPrimary`          |
| `#dde4e3` | `onSurface`            | `#004f50` | `primaryContainer`   |
| `#bec9c8` | `onSurfaceVariant`     | `#9cf1f1` | `onPrimaryContainer` |
| `#889392` | `outline`              | `#324b4b` | `secondaryContainer` |
| `#cce8e7` | `onSecondaryContainer` | `#3f4948` | `outlineVariant`     |

"Get started" uses `onPrimary`, although Figma paints its label `#0e1514`.

## Requirements from the Figma comments

| Comment                                                | Task |
| ------------------------------------------------------ | ---- |
| Hero text and buttons need a dim or blur behind them   | 3    |
| Border has a shadow all around, like the shell         | 3    |
| Nav has the same shadow, also when stuck               | 6    |
| Top border scrolls away; only nav and corners stick    | 6    |
| Narrow: header fills the width, merges with the picker | 6, 7 |
| Corners close the 8px gap to the edge past the hero    | 7    |
| Centre carousel image keeps its ratio, sides shrink    | 4    |

The "full size logo" comment waits on an asset that does not exist yet.

## Review Focus

1. 360px wide phone: nothing overflows sideways, nav stays usable (Task 8).
2. Landscape phone, 400px tall: carousel stays a sensible size (Task 4).
3. Unknown theme in `localStorage`: falls back to dark, still legible
   (Task 1).
4. Keyboard only: closed picker is skipped by Tab, Escape closes it and
   returns focus (Task 7).
5. Reduced motion: no transitions and no video autoplay (Tasks 4 and 5).

## File Structure

| Path                               | Responsibility                   |
| ---------------------------------- | -------------------------------- |
| `app/motion.scss`                  | M3 Expressive motion tokens      |
| `lib/links.ts`                     | Every outbound URL               |
| `components/ui/mask-icon/`         | One-colour SVG in `currentColor` |
| `components/ui/corner/`            | Inverted corner                  |
| `components/ui/brand/`             | Logo and wordmark                |
| `components/layout/header/`        | Sticky nav (replaces current)    |
| `components/layout/scheme-picker/` | Palette button and drawer        |
| `components/layout/footer/`        | Footer                           |
| `components/home/hero/`            | Hero, border and themed artwork  |
| `components/home/carousel/`        | Showcase panel, keylines, clips  |
| `components/home/modules/`         | Grid, card and all modules tile  |
| `e2e/*.spec.ts`                    | Playwright checks, one per task  |

Each component folder holds `index.tsx` and `<name>.module.scss`, matching the
existing header.

---

### Task 1: Font, motion tokens and test harness

**Files:**

- Create: `app/motion.scss`, `playwright.config.ts`, `e2e/theme.spec.ts`
- Modify: `app/globals.scss`, `app/layout.tsx`, `package.json`, `.gitignore`

**Interfaces:**

- Produces: CSS variables `--font-google-sans-flex` and the motion tokens
  below, each usable as `transition: <property> var(--motion-...)`

| Token                      | Value                                       |
| -------------------------- | ------------------------------------------- |
| `--motion-fast-spatial`    | `350ms cubic-bezier(0.42, 1.67, 0.21, 0.9)` |
| `--motion-default-spatial` | `500ms cubic-bezier(0.38, 1.21, 0.22, 1)`   |
| `--motion-default-effects` | `200ms cubic-bezier(0.34, 0.8, 0.34, 1)`    |
| `--motion-emphasized`      | `400ms cubic-bezier(0.05, 0.7, 0.1, 1)`     |

These are the shell's own tokens (`tokens.hpp`), and Figma's prototype uses
the first and last. Spatial tokens overshoot: use them for position, size and
shape. Use effects for colour and opacity.

- [ ] **Step 1: Add Playwright**

`yarn add -D @playwright/test`, then a `test:e2e` script running
`playwright test`. Config: `testDir: 'e2e'`, `fullyParallel: true`, `baseURL`
`http://localhost:3001`, viewport 1920x1080, `colorScheme: 'dark'`,
`webServer.command` `yarn build && yarn start`, `reuseExistingServer: true`,
`webServer.timeout` 120000 and
`launchOptions.executablePath: process.env.CHROMIUM_PATH`. Ignore
`test-results/` and `playwright-report/`.

`reuseExistingServer` serves the old build if a server is still running. Stop
it, or run against `yarn dev`, before trusting a result.

- [ ] **Step 2: Write the tests**

```ts
const cases = [
  ['dark', 'rgb(10, 15, 15)'],
  ['light', 'rgb(246, 250, 249)'],
  ['not-a-theme', 'rgb(10, 15, 15)'],
];
for (const [theme, surface] of cases) {
  test(`stored theme ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
    await page.goto('/');
    await expect(page.locator('body')).toHaveCSS('background-color', surface);
  });
}

test('body uses Google Sans Flex', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveCSS('font-family', /Google Sans/);
});
```

- [ ] **Step 3: Run them**

Run: `CHROMIUM_PATH=/usr/bin/chromium yarn test:e2e`
Expected: the font test FAILS. The theme tests pin what already works.

- [ ] **Step 4: Implement**

- `layout.tsx`: replace Rubik with
  `Google_Sans_Flex({ axes: ['ROND', 'wdth'], subsets: ['latin'],
  variable: '--font-google-sans-flex' })`. Keep Caskaydia Cove.
- `body`: that font, `font-variation-settings: 'ROND' 25`.
- `globals.scss`: `@use './motion'`, plus one reduced-motion rule setting
  `transition-duration: 0s !important` on everything.

- [ ] **Step 5: Run the tests, expect PASS, then commit**

Subject: `feat: add expressive font and motion tokens`

---

### Task 2: Assets and shared pieces

**Files:**

- Create: `public/images/modules/*.webp`, `public/showcase/*`,
  `public/icons/*.svg`, `public/shapes/*.svg`,
  `lib/links.ts`, `components/ui/{mask-icon,corner,brand}/`
- Modify: `i18n/en-US.json`

**Interfaces:**

- Produces:
  - `MaskIcon({ src, className }: { src: string; className?: string })`
  - `Corner({ fill, className }: { fill: 'tl' | 'tr' | 'bl' | 'br';
    className?: string })`, where `fill` names the solid corner
  - `Brand()`
  - `LINKS`, with the keys in the table below

- [ ] **Step 1: Download from Figma**

Load `figma-design-to-code`, call `get_design_context` on the nodes below and
`curl` the returned URLs. They expire after 7 days. Save photos as WebP
(`magick in.png -quality 90 out.webp`) at source size.

| File in `public/images`   | Node        | Size      |
| ------------------------- | ----------- | --------- |
| `modules/nexus.webp`      | `6095:1464` | 1791x1007 |
| `modules/launcher.webp`   | `6095:1465` | 1215x736  |
| `modules/utilities.webp`  | `6095:1466` | 484x568   |
| `modules/dashboard.webp`  | `6095:1468` | 2277x594  |
| `modules/lock.webp`       | `6095:1469` | 1920x1080 |
| `modules/screenshot.webp` | `6132:1369` | 3440x1440 |
| `modules/session.webp`    | `6132:1381` | 866x519   |

SVGs, unmodified. Shapes are named by their number of lobes:

| File                                         | Node                     |
| -------------------------------------------- | ------------------------ |
| `shapes/corner.svg` (45x36)                  | `6095:1517`              |
| `shapes/cookie-9.svg`, `icons/nexus.svg`     | Icon in `6095:1464`      |
| `shapes/cookie-12.svg`, `icons/launcher.svg` | `6031:1221`              |
| `shapes/cookie-6.svg`, `icons/dashboard.svg` | Icon in `6095:1468`      |
| `shapes/lobed-5.svg`, `icons/lock.svg`       | Icon in `6095:1469`      |
| `shapes/discord.svg` (9 lobes)               | `6095:1514`              |
| `icons/article.svg`                          | `6095:1443`              |
| `icons/github.svg`, `icons/discord.svg`      | `6095:1491`, `6095:1492` |

- [ ] **Step 2: Cut the showcase clips**

Sources are in `~/Videos/Recordings/showcases`, both 1920x1080. Run the six
encodes two at a time to keep the machine responsive:

```bash
ffmpeg -ss START -t LENGTH -i SOURCE -an -vf fps=60 -c:v libx264 \
  -preset slow -crf 26 -pix_fmt yuv420p -movflags +faststart NAME.mp4
ffmpeg -ss POSTER -i NAME.mp4 -frames:v 1 -quality 85 NAME.webp
```

| `public/showcase` | Source     | Start | Length | Poster | Shows             |
| ----------------- | ---------- | ----- | ------ | ------ | ----------------- |
| `dashboard`       | `full.mp4` | 0     | 4.5    | 1.5    | Dashboard, media  |
| `wallpaper`       | `full.mp4` | 22    | 9      | 6      | Recolouring       |
| `notifications`   | `full.mp4` | 38    | 5      | 2      | Notifications     |
| `nexus`           | `v2.mp4`   | 17.5  | 8      | 5      | Sidebar, settings |
| `media`           | `v2.mp4`   | 39.5  | 6      | 3      | Media tab         |
| `schemes`         | `v2.mp4`   | 51    | 11     | 6      | More recolouring  |

Expect 1 to 2 MB each. H.264 alone is enough: it plays everywhere, and came
out smaller than AV1 in a trial.

**Check every clip at 4 frames per second before committing.** `v2.mp4` lists
nearby Wi-Fi networks around 0:10 and 0:26, which can be used to find a home
address, and shows local weather around 0:46. No clip may include those.

- [ ] **Step 3: Copy the Material Symbols**

From `npm pack @material-symbols/svg-400@0.51.0`, folder `rounded/`:
`palette`, `check`, `arrow_forward`, `arrow_forward-fill`, `description`,
`download_2-fill`, `local_cafe`, `tune`, `screenshot_region`,
`power_settings_new`, `light_mode`, `dark_mode`, `pause`, `play_arrow`.
Fourteen small SVGs replace a 5.3 MB icon font, so do not
import `material-symbols` (installed but unused).

- [ ] **Step 4: Write the components, links and copy**

- `MaskIcon`: a `span`, `aria-hidden`, `background: currentColor`,
  `mask: var(--src) center / contain no-repeat`, default size 24px.
- `Corner`: same technique with `corner.svg` and `mask-size: 100% 100%`. The
  file is solid at bottom right; mirror it with `scale` for the others. Size
  comes from `className`, colour from `color`.
- `Brand`: links to `/`. Existing `logo.svg` through `react-inlinesvg`, 32px
  tall, 4px bottom padding, 10px gap, then "Caelestia" at 26px weight 600,
  `'ROND' 25, 'wdth' 110`. Reserve 45px width so late loading cannot shift it.

| Key            | URL                                    |
| -------------- | -------------------------------------- |
| `install`      | `${DOTS_REPO}#installation-arch-linux` |
| `docs`         | `${SHELL_REPO}#readme`                 |
| `contributing` | `${SHELL_REPO}/contribute`             |
| `contributors` | `${SHELL_REPO}/graphs/contributors`    |
| `support`      | `${SHELL_REPO}#need-help-or-support`   |
| `modules`      | `${SHELL_REPO}/tree/main/modules`      |
| `github`       | `https://github.com/caelestia-dots`    |
| `discord`      | `${DISCORD_INVITE}`                    |
| `kofi`         | `https://ko-fi.com/soramane`           |

Add `Nav`, `Hero`, `Showcase`, `Modules` and `Footer` namespaces to
`en-US.json` using the copy in the later tasks.

- [ ] **Step 5: Verify and commit**

Run: `file public/images/*/*.webp` (sizes match the table), then
`npx tsc --noEmit && yarn lint && yarn spellcheck`. Expected: clean, apart
from the existing `NavItemProps` warning.
Subject: `feat: add homepage assets and icon helpers`

---

### Task 3: Hero

**Files:**

- Create: `components/home/hero/{index,artwork}.tsx`,
  `components/home/hero/hero.module.scss`, `e2e/hero.spec.ts`
- Modify: `app/page.tsx` (replace the old content, keep the JSON-LD)

**Interfaces:**

- Consumes: `MaskIcon`, `Corner`, `LINKS`
- Produces: `Hero()`, whose root has `id="hero"`

**Artwork source:** `~/Downloads/aqua-metaball-background-1920x1080.svg`,
supplied by the user. It matches Figma's PNG (`6095:1433`) and, unlike the
PNG, runs cleanly to the edges.

| Element     | Values                                                       |
| ----------- | ------------------------------------------------------------ |
| Section     | `100svh`, background `surface`                               |
| Window      | Inset 8px top and sides, 0 bottom; radius `45px / 36px`      |
| Artwork     | Inline SVG, `aria-hidden`, fills the window                  |
| Border glow | Inset `0 0 15px`, `shadow` at 70%, above the artwork         |
| Title       | "Caelestia", 96/100px, weight 800, `wdth` 110                |
| Subtitle    | 24/30px, `onSurfaceVariant`, 10px below the title            |
| Buttons     | 15px gap, 61px tall, pill, 17px weight 500                   |
| Get started | `primary`, padding 20 18 20 30, 22px `arrow_forward-fill`    |
| Docs button | `secondaryContainer`, padding 20 30, 18px `article`, gap 10  |
| Prompt      | "Scroll to explore", 12px `outline`, padding 4 60, `surface` |

Subtitle: "A fluid, morphing interface for your Linux desktop". The prompt
sits centred on the bottom edge with a 10px top radius and a 12x10 `Corner`
each side. The 70% shadow matches the shell's own window shadow.

- [ ] **Step 1: Write the failing tests**

```ts
test('hero fills the viewport and links out', async ({ page }) => {
  await page.goto('/');
  const box = await page.locator('#hero').boundingBox();
  expect(box).toMatchObject({ x: 0, y: 0, width: 1920, height: 1080 });
  const hero = page.locator('#hero');
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Caelestia');
  await expect(hero.getByRole('link', { name: 'Get started' })).toHaveAttribute(
    'href',
    /#installation-arch-linux$/
  );
  await expect(
    hero.getByRole('link', { name: 'Documentation' })
  ).toHaveAttribute('href', /#readme$/);
});

test('hero title fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/');
  const box = await page.getByRole('heading', { level: 1 }).boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(16);
  expect(box!.x + box!.width).toBeLessThanOrEqual(344);
});
```

- [ ] **Step 2: Run, expect FAIL**
- [ ] **Step 3: Convert the artwork to `artwork.tsx`**

Copy the SVG as JSX. Keep the geometry, `viewBox` and
`preserveAspectRatio="xMidYMid slice"`; set width and height to 100%. Prefix
the filter ids with `hero-`. Replace each colour, in both `fill` and the
filters' `flood-color`, with a class or style set to
`color-mix(in srgb, var(--m3primary) N%, var(--m3surfaceContainerLowest))`:

| Source    | N   | Source    | N   | Source    | N   |
| --------- | --- | --------- | --- | --------- | --- |
| `#041d1f` | 0   | `#0f3739` | 12  | `#1c6062` | 30  |
| `#082a2c` | 6   | `#0e3b3d` | 13  | `#247072` | 38  |
| `#0c3234` | 9   | `#114648` | 18  | `#2c8082` | 45  |

`var()` only works in CSS, so use `style` or a class, not the attributes.
Checked in Chromium with the dark, light, Nord and Mocha colours. If the blur
filters make scrolling stutter in Firefox, report it before changing the art.

- [ ] **Step 4: Implement `Hero`**

Title size `clamp(48px, 14vw, 96px)`; buttons wrap. For legibility, put a
`radial-gradient(closest-side, ...)` behind the text block, from
`surfaceContainerLowest` at 65% to transparent. Do not add Figma's 20% black
overlay: it would dirty light schemes, and the gradient does its job.

- [ ] **Step 5: Run, expect PASS**
- [ ] **Step 6: Compare with Figma in `dark`, then check `light` for contrast**
- [ ] **Step 7: Commit** as `feat: add homepage hero`

---

### Task 4: Showcase carousel

**Files:**

- Create: `components/home/carousel/{index,carousel}.tsx`,
  `components/home/carousel/keylines.ts`,
  `components/home/carousel/carousel.module.scss`, `e2e/carousel.spec.ts`
- Modify: `app/page.tsx`

**Interfaces:**

- Produces: `Showcase()` (server: panel and text) wrapping `Carousel()`
  (client); `arrange`, `widthsAt` and `mediaShift` from `keylines.ts`

Panel: 60px below the hero, `min-height: calc(100svh + 120px)`,
`surfaceContainer`, radius 60, padding 160 40, 20px gap, content centred.
Below 640px: radius 36, side padding 20. Heading 45/52px "A peek at the shell
in motion"; body 16/24px, tracking 0.5px, "Transforms, morphs, slides and other
smooth animations". Track: max 1840px, padding 8 16, item radius 28.

**How it behaves:** a Material hero carousel. One large item keeps 16:9 and
the others are masked down to what is left. Width decides the item count:

| Track width | Layout                    | Items |
| ----------- | ------------------------- | ----- |
| Under 600px | Large, small              | 2     |
| Medium      | Side, large, side         | 3     |
| Wide        | Small, medium, large, ... | 5     |

It switches to 5 when each side has at least 184px spare. At either end the
large item moves to the edge, so there is never an empty slot.

**How it works:** the scroller holds a sticky stage plus one snap point per
clip. `scrollLeft / step` gives a fractional position; `widthsAt` turns that
into item widths, which always add up to the track. Touch, trackpad and snapping
therefore stay native. Each item is a window onto a clip laid out at full size:
the clip is clipped, never squashed, and slides inside its window for parallax.

- [ ] **Step 1: Write the failing tests for the keylines**

```ts
const COUNT = 6;
const tracks = [
  { width: 1808, height: 758, slots: 5 },
  { width: 1168, height: 398, slots: 5 },
  { width: 770, height: 240, slots: 3 },
  { width: 308, height: 418, slots: 2 },
];
for (const { width, height, slots } of tracks) {
  test(`keylines at ${width}px`, () => {
    const layout = arrange(width, height, COUNT);
    expect(layout.slots).toBe(slots);
    for (let p = 0; p <= COUNT - 1; p += 0.05) {
      const widths = widthsAt(layout, COUNT, p);
      const total = widths.reduce((a, b) => a + b, 0);
      expect(total).toBeCloseTo(width + 8, 3);
      let x = 0;
      for (const w of widths) {
        const visible = Math.max(0, w - 8);
        const shift = mediaShift(layout, visible, x + visible / 2, width);
        expect(Math.abs(shift)).toBeLessThanOrEqual(
          (layout.large - visible) / 2 + 1e-6
        );
        x += w;
      }
    }
  });
}
```

- [ ] **Step 2: Run, expect FAIL**
- [ ] **Step 3: Write `keylines.ts`**

Prototyped and checked across all four widths above:

```ts
const GAP = 8;
const SMALL = 56;
const MIN_SMALL = 40;

export interface Layout {
  large: number;
  slots: number;
  others: number[];
}

export function arrange(
  width: number,
  maxHeight: number,
  count: number
): Layout {
  const compact = width < 600;
  const reserved = (compact ? 1 : 2) * (MIN_SMALL + GAP);
  const large = Math.min((maxHeight * 16) / 9, width - reserved);
  const rest = width - large;
  if (compact) return { large, slots: Math.min(2, count), others: [rest] };

  const side = rest / 2;
  if (side < 184) return { large, slots: 3, others: [side, side] };
  const small = SMALL + GAP;
  const medium = side - small;
  return { large, slots: 5, others: [medium, medium, small, small] };
}

function restingWidths({ large, slots, others }: Layout, count: number,
  focus: number) {
  const before = slots === 2 ? 0 : (slots - 1) / 2;
  const start = Math.max(0, Math.min(focus - before, count - slots));
  const widths = Array<number>(count).fill(0);
  widths[focus] = large + GAP;
  Array.from({ length: slots }, (_, i) => start + i)
    .filter((i) => i !== focus)
    .sort((a, b) => Math.abs(a - focus) - Math.abs(b - focus))
    .forEach((i, rank) => (widths[i] = others[rank]));
  return widths;
}

export function widthsAt(layout: Layout, count: number, position: number) {
  const from = Math.floor(position);
  const a = restingWidths(layout, count, from);
  const b = restingWidths(layout, count, Math.min(from + 1, count - 1));
  return a.map((w, i) => w + (b[i] - w) * (position - from));
}

export function mediaShift(
  { large }: Layout,
  visible: number,
  centre: number,
  width: number
) {
  const offset = Math.max(-1, Math.min(1, (centre * 2) / width - 1));
  return -offset * 0.3 * (large - visible);
}
```

Each width includes its 8px gap. The shift is zero for the large item, and
0.3 stays below the 0.5 at which a clip would run out and show a gap.

- [ ] **Step 4: Write the failing browser tests**

```ts
const items = (page: Page) => page.getByTestId('showcase-item');
const boxAt = (page: Page, i: number) => items(page).nth(i).boundingBox();

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('showcase').scrollIntoViewIfNeeded();
});

test('clicking a side clip focuses and plays it', async ({ page }) => {
  await expect(items(page).nth(1)).toHaveAttribute('aria-current', 'true');
  await items(page).nth(2).click();
  await expect(items(page).nth(2)).toHaveAttribute('aria-current', 'true');
  const paused = () =>
    page.locator('video').evaluateAll((v: HTMLVideoElement[]) =>
      v.map((e) => e.paused)
    );
  await expect
    .poll(paused)
    .toEqual([true, true, false, true, true, true]);
});

const viewports = [
  [1920, 1080, 5],
  [844, 400, 3],
  [360, 740, 2],
];
for (const [width, height, visible] of viewports) {
  test(`${visible} clips at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await expect(items(page).filter({ visible: true })).toHaveCount(visible);
    await expect
      .poll(async () => {
        const box = await boxAt(page, 1);
        return box!.width / box!.height;
      })
      .toBeCloseTo(16 / 9, 1);
    expect((await boxAt(page, 1))!.width).toBeGreaterThan(200);
  });
}

test('reduced motion does not autoplay', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.getByTestId('showcase').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible();
});
```

- [ ] **Step 5: Run, expect FAIL**
- [ ] **Step 6: Implement both components**

- Clip order: dashboard, wallpaper, nexus, media, schemes, notifications.
  Start on `wallpaper` (index 1).
- `maxHeight` is `max(100svh - 322px, 240px)`; 322px is the panel's own
  padding, text and gaps. Set the resulting stage height in CSS as well, so
  nothing shifts when the script loads.
- Recompute with a `ResizeObserver`, keeping the focused clip. Update styles
  through refs in `requestAnimationFrame`, not React state. Only the rounded
  position is state.
- One step is `large + 8`, so dragging tracks the pointer. Snap points use
  `scroll-snap-stop: always`, as Material moves one item at a time.
- Items are buttons with an `aria-label` and `aria-current`. Clicking scrolls
  to that clip, smoothly unless motion is reduced. Zero-width items get
  `visibility: hidden`, which also takes them out of the tab order.
- The scroller has `role="region"`, `aria-roledescription="carousel"` and a
  label, and moves with the left and right arrow keys.
- Videos: `muted loop playsInline preload="none"` with a poster, 16:9 at
  `large` width, centred in the item, moved with `translateX(mediaShift)`.
  Only the focused one plays, and only while on screen.
- A small play/pause button sits inside the bottom right corner of the large
  item, 16px from both edges: 32px circle, `primaryContainer`, 20px icon in
  `onPrimaryContainer`. Extend its hit area to 48px with a pseudo-element. It
  is a sibling of the item, not nested in it, and a manual pause sticks when
  the focus changes.

- [ ] **Step 7: Run, expect PASS**
- [ ] **Step 8: Check scrolling by hand** in Chromium and Firefox: drag,
  trackpad, arrow keys, and both ends.
- [ ] **Step 9: Commit** as `feat: add showcase carousel`

---

### Task 5: Highlighted modules

**Files:**

- Create: `components/home/modules/{index,module-card,all-modules-tile}.tsx`,
  `components/home/modules/modules.module.scss`,
  `components/home/modules/_shapes.scss`, `e2e/modules.spec.ts`
- Modify: `app/page.tsx`

**Interfaces:**

- Consumes: `MaskIcon`, `LINKS.modules`
- Produces: `Modules()`

Section: padding 60 40, 30px gap, max 1840px. Heading 45/52px "Some
highlighted modules"; body "Launcher and its action UIs, workspaces, quick
utilities". Three wrapping flex rows with 10px gaps, centred.

| Row | Module        | Max  | Radius | Shape     | Icon                 |
| --- | ------------- | ---- | ------ | --------- | -------------------- |
| 1   | Nexus         | none | 32     | cookie-9  | `nexus`              |
| 1   | Launcher      | 600  | 24     | cookie-12 | `launcher`           |
| 1   | Utilities     | 500  | 24     | cookie-12 | `tune`               |
| 2   | Dashboard     | none | 40     | cookie-6  | `dashboard`          |
| 2   | Lock screen   | 783  | 32     | lobed-5   | `lock`               |
| 3   | Screenshot    | none | 36     | cookie-12 | `screenshot_region`  |
| 3   | Session & OSD | 700  | 24     | cookie-12 | `power_settings_new` |

Descriptions, in the same order:

1. Wallpaper, colours, network, audio and every setting in one place
2. Launch applications, search files, run commands, use action widgets & more
3. Keep awake, screen recording and quick toggles
4. Calendar, media controls, system performance and weather at a glance
5. Clock, weather, media and notifications, right on the lock screen
6. Capture a region, window or screen, then annotate it before saving
7. Power controls, volume and brightness sliders

Card: `flex: 1 0 0`, `min-width: min(360px, 100%)`, 455px tall,
`surfaceContainer`. Preview fills the space above the info bar, radius 24,
cropped with `cover`. Info bar: padding 15, 15px gap, 56px shape in
`primaryContainer` with a 28px icon in `onPrimaryContainer`, title 16/24px
weight 500, text 12/16px. Cards are not links.

Tile: links to `LINKS.modules`, 240x455, radius 36, padding 24, 176px shape
with a 72px `arrow_forward`, then "All modules" and "Bar, sidebar,
notifications, OSD and more". Below 760px it takes the full row at 300px tall.

- [ ] **Step 1: Generate the morph shapes**

Both Figma shapes have 241 points, so `clip-path: polygon()` can interpolate
between them in every browser. Default is `shape` in `6129:1345`, hover is
`shape` in `6129:1353`. Run this once per SVG and store the results in
`_shapes.scss` as `$tile-rest` and `$tile-hover`:

```js
const svg = require('fs').readFileSync(process.argv[2], 'utf8');
const [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/).map(Number);
const d = svg.match(/<path[^>]* d="([^"]*)"/)[1];
let x = 0;
let y = 0;
const points = [];
for (const [, cmd, args] of d.matchAll(/([MLHV])([^MLHVZ]*)/g)) {
  const n = args.match(/-?[\d.]+(?:e-?\d+)?/g).map(Number);
  if (cmd === 'H') x = n[0];
  else if (cmd === 'V') y = n[0];
  else [x, y] = n;
  const pct = (v, size) => (((v + (176 - size) / 2) / 176) * 100).toFixed(2);
  points.push(`${pct(x, w)}% ${pct(y, h)}%`);
}
console.log(`polygon(${points.join(', ')})`);
```

- [ ] **Step 2: Write the failing tests**

```ts
test('rows match the design', async ({ page }) => {
  await page.goto('/');
  const cards = page.getByTestId('module-card');
  const widths = await cards.evaluateAll((els) =>
    els.map((e) => Math.round(e.getBoundingClientRect().width))
  );
  expect(widths).toEqual([720, 600, 500, 1047, 783, 880, 700]);
});

test('hover zooms the preview', async ({ page }) => {
  await page.goto('/');
  const card = page.getByTestId('module-card').first();
  await card.hover();
  await expect(card.locator('img')).toHaveCSS('scale', '1.1');
});

test('reduced motion skips transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(
    page.getByTestId('module-card').first().locator('img')
  ).toHaveCSS('transition-duration', '0s');
});
```

- [ ] **Step 3: Run, expect FAIL**
- [ ] **Step 4: Implement**

All hover motion uses `--motion-emphasized`. The tile's shape goes from
`$tile-rest` to `$tile-hover` and rotates -30 degrees while the arrow moves
10px right; apply the same on `:focus-visible`.

- [ ] **Step 5: Run, expect PASS**
- [ ] **Step 6: Commit** as `feat: add highlighted modules grid`

---

### Task 6: Header

**Files:**

- Rewrite: `components/layout/header/`
- Create: `e2e/header.spec.ts`
- Modify: `app/page.tsx`
- Delete: `components/ui/navbar/index.tsx` (unused stub)

**Interfaces:**

- Consumes: `Brand`, `Corner`, `MaskIcon`, `LINKS`
- Produces: `Header()`; CSS variable `--edge` on `<header>` (8px over the
  hero, 0px past it, set in Task 7); merged layout below 900px

**The sticky trick:** `<header>` is a sibling before `Hero`, with `height: 0`,
`position: sticky` and `top: -8px`, children positioned absolutely. The top
border belongs to the page, so it scrolls away; the nav rises 8px with it and
then sticks, which puts its corners exactly on the screen edge. No JS needed.

Shadow and clipping go on `<header>` itself, so nav and picker share a single
outline, and the shadow never lands on the hero border:

```scss
filter: drop-shadow(
    0 0 8px color-mix(in srgb, var(--m3shadow) 70%, transparent)
);
clip-path: inset(8px var(--edge) -600px var(--edge));
```

| Element     | Values                                                         |
| ----------- | -------------------------------------------------------------- |
| Nav         | `min(80%, 1440px, 100% - 290px)` wide, centred, 76px tall      |
| Nav style   | `surface`, padding 8 20, bottom radius 30px                    |
| Nav corners | 45x36 at `top: 8px`, outside each side (`tr` left, `tl` right) |
| Button pair | 2px gap, 40px tall, 14px text, padding 0 20 0 16, icon 20px    |
| Install     | `primary`/`onPrimary`, `download_2-fill`, radius 20            |
| Docs        | `secondaryContainer`, `description`, radius 8 20 20 8          |
| GitHub      | 40px target, 20px icon, `onSurface`                            |
| Discord     | 40px `discord` shape in `secondaryContainer`, 20px icon        |

20px between the button pair and the icons, 10px between the icons.

- [ ] **Step 1: Write the failing tests**

```ts
const navBox = (page: Page) => page.getByRole('navigation').boundingBox();

test('nav sticks after the border scrolls away', async ({ page }) => {
  await page.goto('/');
  expect(await navBox(page)).toMatchObject({ x: 240, y: 0, width: 1440 });
  await page.evaluate(() => scrollTo(0, 900));
  await expect.poll(async () => (await navBox(page))!.y).toBe(-8);
});

test('nav fills the width when narrow', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto('/');
  expect(await navBox(page)).toMatchObject({ x: 0, width: 800 });
});
```

- [ ] **Step 2: Run, expect FAIL**
- [ ] **Step 3: Implement `Header`**

`<nav aria-label>` is the measured box. Icon-only links need an `aria-label`.
Below 900px the nav is full width with no bottom radius or outer corners, and
its right padding is 88px to clear the palette button. Below 640px hide the
GitHub and Discord links (the footer has both) and the Install and Docs
labels, keeping accessible names. Below 400px hide the wordmark.

- [ ] **Step 4: Run, expect PASS**
- [ ] **Step 5: Commit** as `feat: add sticky homepage nav`

---

### Task 7: Scheme picker and light/dark toggle

**Files:**

- Create: `components/layout/scheme-picker/`, `e2e/scheme-picker.spec.ts`
- Modify: `components/layout/header/`

**Interfaces:**

- Consumes: `Corner`, `MaskIcon`, `--edge`, `#hero`
- Produces: `SchemePicker()`, rendered inside `<header>`

| Element     | Values                                                        |
| ----------- | ------------------------------------------------------------- |
| Tab         | `right: var(--edge)`, `top: 8px`, `surface`                   |
| Tab padding | 10 10 18 18; bottom-left radius 30, or 0 while open           |
| Button      | 40px circle, `secondaryContainer`, 24px `palette`             |
| Tab corners | 30x24 left of the tab (`tr`) and below it at the edge (`tr`)  |
| Drawer      | 208px wide, starts 68px below the tab's top                   |
| Panel       | `surface`, padding 8 10 18 18, left radii 24 top, 30 bottom   |
| Joins       | 24x24 `br` above the panel at x=116; 30x24 `tr` below, right  |
| Mode toggle | 180px wide, 40px tall, first in the panel, 8px below it       |
| Scheme row  | 180x48, padding 0 14 0 10, 12px gap, 16px text                |
| Row style   | `secondaryContainer`, radius 24, 20px `check`                 |
| Swatch      | 28px circle, 1px `outlineVariant`; `surface` / `primary` half |

**Mode toggle:** an M3 Expressive connected button group, matching Install and
Docs in the nav. Two equal segments, 2px gap, 20px icon and 14px label:
`light_mode` "Light" and `dark_mode` "Dark". Outer corners are 20px and inner
ones 8px. The selected segment is `primary` and morphs to 20px all round with
`--motion-fast-spatial`; the other is `secondaryContainer`.

**Scheme list:** one selected row, "Caelestia". It is plain text, not a button,
since there is nothing to switch to. The mode stays in next-themes' `dark` and
`light`. A second scheme would add a separate `data-scheme` attribute, so do
not build scheme switching now.

Motion: `translateX(216px)` to `0` with `--motion-fast-spatial`. It overshoots,
so extend the panel 30px past its right side with a pseudo-element, or a gap
flashes there. Never animate the height.

- [ ] **Step 1: Write the failing tests**

```ts
const open = async (page: Page) => {
  const toggle = page.getByRole('button', { name: 'Colour scheme' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  return toggle;
};

test('switches mode and remembers it', async ({ page }) => {
  await page.goto('/');
  await open(page);
  const light = page.getByRole('button', { name: 'Light' });
  const dark = page.getByRole('button', { name: 'Dark' });
  await expect(dark).toHaveAttribute('aria-pressed', 'true');
  await light.click();
  await expect(light).toHaveAttribute('aria-pressed', 'true');
  await expect(dark).toHaveAttribute('aria-pressed', 'false');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('follows the system until a mode is picked', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await open(page);
  await expect(page.getByRole('button', { name: 'Light' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});

test('keyboard use', async ({ page }) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Colour scheme' });
  const focused = page.locator('#scheme-drawer :focus');
  await toggle.focus();
  await page.keyboard.press('Tab');
  await expect(focused).toHaveCount(0);
  await toggle.press('Enter');
  await page.keyboard.press('Tab');
  await expect(focused).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('closes the edge gap past the hero', async ({ page }) => {
  await page.goto('/');
  const right = async () => {
    const box = await page.getByTestId('scheme-tab').boundingBox();
    return box!.x + box!.width;
  };
  expect(await right()).toBe(1912);
  await page.evaluate(() => scrollTo(0, 1200));
  await expect.poll(right).toBe(1920);
});
```

- [ ] **Step 2: Run, expect FAIL**
- [ ] **Step 3: Implement `SchemePicker`**

- Compare against `resolvedTheme` from `useTheme()`, so the system default
  shows as selected. Read it only after hydration (`useSyncExternalStore` with
  a `false` server snapshot), or React reports a mismatch.
- The closed drawer is `inert`. Close it on Escape and outside `pointerdown`,
  but not on a mode change, so the user can compare the two.
- `--edge`: an `IntersectionObserver` on `#hero` with `rootMargin`
  `-76px 0px 0px 0px` toggles a data attribute on `<header>`. Register `--edge`
  with `@property` as a `<length>` so it can use `--motion-emphasized`.
- Merged layout: drop the tab's left corner, keep the one below it, and add a
  matching 30x24 `tl` at the left edge. The nav is already 76px tall, so the
  drawer lines up unchanged.

- [ ] **Step 4: Run, expect PASS**
- [ ] **Step 5: Commit** as `feat: add scheme panel with mode toggle`

---

### Task 8: Footer, cleanup and full check

**Files:**

- Create: `components/layout/footer/`, `e2e/page.spec.ts`
- Modify: `app/page.tsx`, `app/globals.scss`, `i18n/en-US.json`

**Interfaces:**

- Consumes: `Brand`, `Corner`, `MaskIcon`, `LINKS`
- Produces: `Footer()`

Footer: 60px below the modules, `surfaceContainer`, padding 24 40, content max
1440px, wrapping with a 16px gap. Brand left (min 240px); links centred, 16px
`onSurfaceVariant`, 40px gap: Install, Docs, Contributing, Contributors,
Support; GitHub, Discord and Ko-fi (`local_cafe`) right, 24px icons, 20px gap.
Corners in `surfaceContainer` sit on its top edge: 45x35 `bl` on the left,
36x46 `br` on the right.

- [ ] **Step 1: Write the failing tests**

```ts
for (const width of [1920, 1280, 899, 640, 360]) {
  test(`no sideways scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth
    );
    expect(extra).toBeLessThanOrEqual(0);
  });
}

test('every link has a name and a destination', async ({ page }) => {
  await page.goto('/');
  for (const link of await page.getByRole('link').all()) {
    await expect(link).toHaveAccessibleName(/.+/);
    await expect(link).toHaveAttribute('href', /^(\/$|https:\/\/)/);
  }
});

test('console stays clean', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/', { waitUntil: 'networkidle' });
  expect(errors).toEqual([]);
});
```

- [ ] **Step 2: Run, expect FAIL**
- [ ] **Step 3: Implement `Footer`; let the links wrap on phones**
- [ ] **Step 4: Remove what the old page left behind**

From `globals.scss`: `.content-frame`, `.links`, `.join-discord`,
`.surface-container`, the `a span` underline, `h1`, and `--radius-lg`. Keep
`h2`, which `not-found.tsx` uses. From `en-US.json`: the `Common` keys with no
remaining caller; check each with `grep -rn`.

- [ ] **Step 5: Run every check**

```bash
npx tsc --noEmit && yarn lint && yarn prettier:test && yarn spellcheck
npx stylelint "**/*.scss" && npx markdownlint-cli2
CHROMIUM_PATH=/usr/bin/chromium yarn test:e2e
```

Expected: all pass. Rewriting the header also clears its existing stylelint
error, a trailing `//` comment.

- [ ] **Step 6: Compare by eye**

Screenshot the full page at 1920x1080 in `dark` and `light`, and at 1280, 800
and 360px in `dark`. Compare `dark` with `Desktop - 6` section by section, and
report any difference that is not explained by the lib palette. Open the
picker and hover the tile in Firefox too.

- [ ] **Step 7: Commit** as `feat: add footer and finish homepage`
