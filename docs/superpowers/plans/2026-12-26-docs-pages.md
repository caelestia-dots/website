# Docs Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a docs landing page and MDX article pages that share the landing
page's nav and use the Nexus colour layering.

**Architecture:** One ordered group list drives routes, sidebar, cards and the
next-page link. Articles are MDX files loaded by a static dynamic route. A docs
layout owns the header, border and footer, and sets one CSS variable, `--frame`,
that recolours the shared blob surfaces.

**Tech Stack:** Next.js 16 (Turbopack), React 19, `@next/mdx`,
`rehype-pretty-code`, SCSS modules, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-26-docs-pages-design.md`

## Global Constraints

- Only new dependency: `remark-gfm`, for Markdown tables.
- Colours come from `--m3*` roles. `e2e/motion.spec.ts` checks that every role
  used is registered, so add new ones to `app/palette.scss` and to the
  transition list in `app/motion.scss`.
- Transitions use the existing `--motion-*` tokens.
- Interface text goes in `i18n/en-US.json`. Docs content does not.
- On the landing page only the Install and Docs link targets change.
- Breakpoints: 1280px and 900px for docs layout, 640px for nav labels.
- Reuse `MaskIcon`, `Ripple`, `Corner`, `Brand`, `controls.state-layer`.
- New icons are Material Symbols Rounded SVGs in `public/icons`, from
  `https://fonts.gstatic.com/s/i/short-term/release/materialsymbolsrounded/`
  `<name>/default/24px.svg`, or `<name>/fill1/24px.svg` saved as
  `<name>-fill.svg`.
- Figma file `wKIuzBqHUahixpn6Sdo1rj`: article `6234:2707`, landing
  `6235:2845`, phones `6238:2971`, `6238:3082`, `6238:3217`.
- Commit through the `commit` skill, with no AI attribution. Never commit
  `.claude`.
- Run tests with `CHROMIUM_PATH=/usr/bin/chromium yarn test:e2e`.

## Review Focus

1. Opening a link to a heading: it lands below the pinned nav. (Task 4)
2. Widening the window with the phone menu open: it closes and the page
   scrolls again. (Task 7)
3. The browser refusing clipboard access: no false "Copied". (Task 5)
4. A short window: the end of the sidebar can still be reached. (Task 4)
5. Going from the docs to the landing page by the logo: the scheme picker
   still follows the hero. (Task 2)

## Files

| File                                    | Responsibility                 |
| --------------------------------------- | ------------------------------ |
| `content/docs/<group>/<page>.mdx`       | Articles                       |
| `lib/docs/groups.ts`                    | Ordered group and page list    |
| `lib/docs/pages.ts`                     | Load page details, next page   |
| `lib/docs/headings.ts`                  | Heading slugs and parsing      |
| `app/docs/layout.tsx`                   | Header, border, footer         |
| `app/docs/page.tsx`                     | Docs landing                   |
| `app/docs/[group]/layout.tsx`           | Sidebar beside the article     |
| `app/docs/[group]/[page]/page.tsx`      | One article                    |
| `components/layout/header/nav-links.tsx`| Install and Docs buttons       |
| `components/docs/frame/`                | Page surface and shapes        |
| `components/docs/nav/`                  | Page list, sidebar and menu    |
| `components/docs/toc/`                  | "On this page"                 |
| `components/docs/group-card/`           | Docs landing card              |
| `components/docs/toolbar/`              | Phone buttons and menu         |
| `components/docs/mdx/`                  | Article element styles, code   |
|                                         | block, callout, tabs           |

---

### Task 1: Content and routes

**Files:**

- Create: `lib/docs/{groups,pages,headings}.ts`, 17 files in `content/docs`,
  `app/docs/[group]/[page]/page.tsx`
- Modify: `next.config.ts`, `package.json`
- Test: `e2e/docs-content.spec.ts`

**Interfaces:**

- Produces:

```ts
// lib/docs/groups.ts
export interface DocsGroup {
    id: string;
    title: string;
    description: string;
    icon: string; // file name in public/icons
    shape: string; // file name in public/shapes
    width: number; // preferred card width in px
    pages: readonly string[]; // MDX file names, in order
}
export const GROUPS: readonly DocsGroup[];

// lib/docs/pages.ts
export interface DocsPage { href: string; title: string; description: string }
export interface DocsSection extends Omit<DocsGroup, 'pages'> {
    pages: DocsPage[];
}
export const loadSections: () => Promise<DocsSection[]>;
export const nextPage: (
    sections: DocsSection[], href: string
) => DocsPage | undefined; // continues into the next group

// lib/docs/headings.ts
export interface Heading { id: string; text: string }
export const slugify: (text: string) => string;
export const parseHeadings: (source: string) => Heading[];
```

- Each MDX file starts with
  `export const metadata = { title: '...', description: '...' };`.

- [ ] **Step 1: Write the failing tests**

```ts
test('headings skip code and drop formatting', () => {
    const source = '## Full desktop\n```sh\n## no\n```\n### Deep\n## Use `qs`';
    expect(parseHeadings(source)).toEqual([
        { id: 'full-desktop', text: 'Full desktop' },
        { id: 'use-qs', text: 'Use qs' },
    ]);
});

test('repeated headings are rejected', () => {
    expect(() => parseHeadings('## A\n## A')).toThrow(/A/);
});

test('every listed page opens with its title', async ({ page }) => {
    for (const { id, pages } of GROUPS)
        for (const name of pages) {
            const response = await page.goto(`/docs/${id}/${name}`);
            expect(response!.status()).toBe(200);
            const title = page.getByRole('heading', { level: 1 });
            await expect(title).toHaveText(/.+/);
        }
});

test('unknown docs pages are not found', async ({ page }) => {
    for (const path of ['nope/install', 'getting-started/nope'])
        expect((await page.goto(`/docs/${path}`))!.status()).toBe(404);
});
```

- [ ] **Step 2: Run them**

Run: `yarn test:e2e e2e/docs-content.spec.ts`
Expected: FAIL, `lib/docs/groups` not found.

- [ ] **Step 3: Set up MDX in `next.config.ts`**

Add `remark-gfm`. Wrap the config with `createMDX` inside `withNextIntl`.
Turbopack needs plugins named as strings with plain-data options:

```ts
rehypePlugins: [['rehype-pretty-code', {
    theme: createCssVariablesTheme({ variablePrefix: '--code-' }),
    keepBackground: false,
}]]
```

`createCssVariablesTheme` comes from `shiki`. Pass it through
`JSON.parse(JSON.stringify(...))` if Turbopack rejects the object.

- [ ] **Step 4: Write `groups.ts`**

| id                | shape      | icon                 | width |
| ----------------- | ---------- | -------------------- | ----- |
| `getting-started` | `cookie-9` | `rocket_launch-fill` | 700   |
| `using-caelestia` | `clover-4` | `widgets-fill`       | 480   |
| `configuring`     | `pentagon` | `tune-fill`          | 440   |
| `advanced`        | `cookie-9` | `terminal-fill`      | 430   |
| `help`            | `clover-4` | `help-fill`          | 300   |

Page file names, in order:

- `getting-started`: `install`, `first-steps`, `updating`
- `using-caelestia`: `keybinds`, `launcher`, `wallpapers`, `colour-schemes`
- `configuring`: `shell`, `hyprland`, `monitors`, `cli`
- `advanced`: `manual-install`, `home-manager`, `user-templates`,
  `shortcuts-ipc`
- `help`: `faq`, `contributing`

Titles are in the spec's Pages table. Descriptions, in order:

- New here? Install Caelestia, take your first steps and keep it up to date.
- Find your way around the desktop and make it look like yours.
- Change how the shell, Hyprland and CLI behave.
- Install by hand, use Nix or write your own templates.
- Common problems and how to get involved.

- [ ] **Step 5: Write `headings.ts`, `pages.ts`, the MDX files and the route**

- `loadSections` imports each MDX file's `metadata`.
- The route exports `generateStaticParams`, `dynamicParams = false` and
  `generateMetadata`. It renders the title in an `h1`, then the MDX body.
- Every page but Install has a one-line description and the body
  `This page is still being written.` Install gets its text in Task 5; until
  then use the same body.

- [ ] **Step 6: Run the tests again.** Expected: PASS.
- [ ] **Step 7: Commit** `feat: add docs content and routes`

---

### Task 2: Docs border and surfaces

**Files:**

- Create: `app/docs/layout.tsx`, `components/docs/frame/`
- Modify: `components/ui/blob/blob.module.scss`, `app/_surfaces.scss`,
  `components/layout/header/header.module.scss`,
  `components/layout/scheme-picker/{index.tsx,scheme-picker.module.scss}`,
  `components/layout/footer/{index.tsx,footer.module.scss}`
- Test: `e2e/docs-frame.spec.ts`

**Interfaces:**

- Produces: CSS variable `--frame`; `<Footer flush />` (default `false`);
  `<DocsFrame>{children}</DocsFrame>`, which renders `main`.

- [ ] **Step 1: Write the failing tests**, on `/docs/getting-started/updating`

| Test                                 | Assertion                            |
| ------------------------------------ | ------------------------------------ |
| nav matches the landing page         | Main nav box is `{ x: 240, y: 0,     |
|                                      | width: 1440, height: 76 }`, also     |
|                                      | after scrolling 900px                |
| surfaces use the container colour    | Computed colour of the header canvas |
|                                      | and background of the footer equal   |
|                                      | `--m3surfaceContainer`; `main`       |
|                                      | equals `--m3surface`                 |
| footer joins the border              | `main` bottom equals footer top      |
| scheme picker works without a hero   | No page errors, the picker opens     |
|                                      | and Light sets `data-theme="light"`  |
| picker follows the hero after docs   | Click the logo, scroll 1200px,       |
|                                      | `data-past-hero` becomes `true`      |
| no sideways scroll                   | At 1920, 1280, 899, 640 and 360px    |

- [ ] **Step 2: Run them.** Expected: FAIL on colours and a page error from
  `scheme-picker/index.tsx`, which assumes `#hero` exists.

- [ ] **Step 3: Recolour the shared surfaces**

- Replace `var(--m3surface)` with `var(--frame, var(--m3surface))` in the blob
  canvas, `under-border`, and the header and picker backgrounds. Leave
  `.swatch` alone: it previews the scheme.
- The picker skips its observer when there is no `#hero`, so `pastHero` stays
  `false` and the side borders stay for the full page.
- `flush` drops the footer's 60px margin and its corners.

- [ ] **Step 4: Build the layout and frame**

- `layout.tsx`: a wrapper with `--frame: var(--m3surfaceContainer)` as its
  background, holding `Header`, `DocsFrame` and `Footer flush`. The wrapper
  must contain the whole page so the header stays pinned.
- `main`: 8px margin at the top and sides, `--m3surface`, radius 24px at the
  top (the nav join radius) and 48px at the bottom, 32px all round under
  900px. Use `overflow: clip`, which keeps sticky children working. Minimum
  height fills the viewport above the footer.
- Background shapes are `aria-hidden` cookies masked from
  `/shapes/cookie-9.svg`, in 25% `--m3primaryContainer` on `--m3surface`:

| Width         | Shapes (size, position inside `main`)                   |
| ------------- | ------------------------------------------------------- |
| 1280px and up | 280px at left -90, top -60; 360px at right 114, top     |
|               | -120; 56px at right 58, top 210                         |
| Under 1280px  | 120px at right -24, top 84                              |

- [ ] **Step 5: Run the new tests and `header`, `scheme-picker`, `blob`,
  `motion` and `page` specs.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: add docs border and surfaces`

---

### Task 3: Nav buttons and links

**Files:**

- Create: `components/layout/header/nav-links.tsx`
- Modify: `components/layout/header/{index.tsx,header.module.scss}`,
  `lib/links.ts`, `components/home/hero/index.tsx`,
  `components/layout/footer/index.tsx`, `e2e/hero.spec.ts`, `e2e/page.spec.ts`
- Test: `e2e/docs-nav.spec.ts`

**Interfaces:**

- Produces: `LINKS.install = '/docs/getting-started/install'`,
  `LINKS.docs = '/docs'`; client component `NavLinks`.

- [ ] **Step 1: Write the failing tests**

- For `/` and Install, the Install button has the `--m3primary` background and
  Docs has `--m3secondaryContainer`. For `/docs` and
  `/docs/configuring/shell` they are swapped.
- `aria-current="page"` is on Install only at its page, and on Docs only at
  `/docs`.
- Clicking Docs on Install swaps the colours without a full page load.
- Update the hero test to expect the two `LINKS` paths, and the link test to
  allow `/^(\/|https:\/\/)/`.

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement**

`NavLinks` uses `usePathname`. Docs is primary when the path starts with `/docs`
and is not `LINKS.install`; otherwise Install is. The primary button has a 20px
radius and a filled icon. The tonal one has an 8px radius on its inner edge and
an outlined icon. Add `description-fill` and `download_2` icons. Internal links
in the nav, hero and footer use `next/link`. `/docs` needs a temporary
`app/docs/page.tsx` with only its `h1`, `Documentation`; Task 6 fills it in.

- [ ] **Step 4: Run the new, `header`, `hero`, `page` and `ripple` specs.**
  Expected: PASS.
- [ ] **Step 5: Commit** `feat: link the nav to the docs`

---

### Task 4: Article layout

**Files:**

- Create: `app/docs/[group]/layout.tsx`, `components/docs/nav/`,
  `components/docs/toc/`
- Modify: `app/docs/[group]/[page]/page.tsx`, `mdx-components.tsx`,
  `i18n/en-US.json`
- Test: `e2e/docs-article.spec.ts`

**Interfaces:**

- Consumes: `loadSections`, `nextPage`, `parseHeadings`, `slugify`.
- Produces: client components
  `DocsNav({ sections }: { sections: DocsSection[] })` and
  `Toc({ headings }: { headings: Heading[] })`. Both are lists only; callers
  wrap them in a labelled `nav`. Labels: `Docs.pages` = "Docs pages",
  `Docs.onThisPage` = "On this page", `Docs.next` = "Next".

- [ ] **Step 1: Write the failing tests**

Placeholders have no headings, so use Install and give it its three `##`
headings now: Full desktop, Shell only, Start the shell.

| Test                       | Assertion                                      |
| -------------------------- | ---------------------------------------------- |
| sidebar lists everything   | 17 links in list order; only the current one   |
|                            | has `aria-current="page"`                      |
| article is centred         | At 1920px, 760px wide at x 580                 |
| heading links land clear   | Open `#shell-only`: heading top is over 76px   |
|                            | and in view, and its link is                   |
|                            | `aria-current="location"`                      |
| columns stay in place      | Sidebar y is unchanged once pinned             |
| short window               | At 1920x500, Contributing can be scrolled to   |
|                            | and clicked                                    |
| next page                  | Updating leads to Keybinds; Contributing has   |
|                            | no next link                                   |
| no empty "On this page"    | Absent on Updating                             |
| breakpoints                | 1279px: no "On this page". 899px: no sidebar   |

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement the layout**

- Grid: `minmax(240px, 1fr) minmax(0, 760px) minmax(180px, 1fr)`, gap
  `clamp(32px, 4vw, 80px)`, 140px above the article. The sidebar is 240px wide
  at the end of its column. Between 900 and 1279px drop the third column;
  under 900px use one column with 16px side padding and 96px above.
- Side columns are sticky at 100px from the top and scroll on their own.
- `[group]/layout.tsx` renders the sidebar, so it keeps its scroll position
  between pages.
- Page rows are 36px high with an 18px radius. The current one is a
  `--m3secondaryContainer` pill. Group titles are 14px medium `--m3primary`.
- The current heading is the last one whose top is at most 140px from the top
  of the window. It has a 4px `--m3primary` marker; others use
  `--m3outlineVariant`.
- Header text: group 16px medium `--m3primary`, title 57/64 medium, intro
  20/30 `--m3onSurfaceVariant`. Under 900px the title is 45/52, intro 18/28.
- `mdx-components.tsx` gives each `h2` the id `slugify(text)`, 32/40, or 28/36
  under 900px, and a `scroll-margin-top` that clears the nav.
- The next link is a 32px-radius `--m3primaryContainer` card with a 56px
  `--m3primary` cookie and arrow.

- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add docs article layout`

---

### Task 5: Article elements and Install

**Files:**

- Create: `components/docs/mdx/{code-block,callout,tabs}.tsx` and styles
- Modify: `mdx-components.tsx`, `app/palette.scss`, `app/motion.scss`,
  `i18n/en-US.json`, `content/docs/getting-started/install.mdx`
- Test: `e2e/docs-elements.spec.ts`

**Interfaces:**

- Produces, for use in any MDX file without an import:

```tsx
<Callout kind="note" /> // or "warning"; children are the text
<Tabs labels={['Arch Linux', 'Nix', 'Manual']}>
  <Tab>...</Tab> {/* one per label, in order */}
</Tabs>
```

- [ ] **Step 1: Write the failing tests**, on the Install page

| Test                     | Assertion                                        |
| ------------------------ | ------------------------------------------------ |
| copies exactly           | First Copy button puts                           |
|                          | `paru -S caelestia-cli\ncaelestia install` on    |
|                          | the clipboard and a status says "Copied"         |
| refused clipboard        | With `writeText` rejecting, no "Copied" and no   |
|                          | page error                                       |
| tabs                     | Arch Linux is selected; Right Arrow selects Nix  |
|                          | and shows only its panel; Left Arrow from the    |
|                          | first wraps to Manual                            |
| tabs without JavaScript  | All three panels are visible                     |
| long code scrolls        | At 412px no code block widens the page           |
| code follows the theme   | A token's colour differs between dark and light  |
| callouts                 | A note and a warning, each with its title        |

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Build the elements**

- `CodeBlock` replaces `pre`, keeps the highlighted children and copies the
  text of the code element. 24px radius, `--m3surfaceContainer`, 15/24
  Caskaydia Cove. The 40px copy button is `--m3surfaceContainerHigh`.
- Map the `--code-*` variables: foreground `onSurface`, function `primary`,
  string and string-expression `tertiary`, keyword and constant `secondary`,
  comment and punctuation `onSurfaceVariant`.
- `Callout`: 24px radius with a 40px cookie. Note uses `secondaryContainer`
  with a `primary` cookie and `info-fill`; warning uses `tertiaryContainer`
  with a `tertiary` cookie and `warning-fill`.
- `Tabs` pairs panels to labels by position, as reading a child's props does
  not work across the server boundary. Follow the WAI-ARIA tabs pattern with
  automatic selection. Inactive panels are `hidden`; a `noscript` style shows
  them, each under its label.
- Style paragraphs (16/26 `--m3onSurfaceVariant`), lists, links (`--m3primary`,
  underlined), inline code, `h3`, tables (scroll sideways when too wide),
  images and `details` to match.

- [ ] **Step 4: Write Install**

Sources are sibling repos of this one. Use their commands unchanged.

- **Full desktop** (`caelestia/README.md` 21-30, 51-58): the AUR install, then
  a note that there is no login manager, suggesting greetd with tuigreet.
- **Shell only** (`shell/README.md`), in three tabs:
  - Arch Linux (27-37): `paru -S caelestia-shell`, the `-git` package, and the
    warning not to edit installed files.
  - Nix (39-67): `nix run`, the flake input and the `with-cli` package.
  - Manual (69-133): dependencies in a `details`, then clone, build, install.
- **Start the shell** (`shell/README.md` 135-142): it starts at login with the
  dots; otherwise run `caelestia shell -d`.

Description: `Set up the full Caelestia desktop on Arch Linux, or add just the
shell to a system you already have.`

- [ ] **Step 5: Run the new and `motion` specs.** Expected: PASS.
- [ ] **Step 6: Commit** `feat: add docs elements and install guide`

---

### Task 6: Docs landing

**Files:**

- Create: `components/docs/group-card/`
- Modify: `app/docs/page.tsx`, `i18n/en-US.json`
- Test: `e2e/docs-landing.spec.ts`

**Interfaces:**

- Consumes: `loadSections`, `DocsSection`.
- Produces: `GroupCard({ section, featured }: { section: DocsSection;
  featured: boolean })`.

- [ ] **Step 1: Write the failing tests**

- Five level 2 headings match `GROUPS` titles in order, and 17 links inside
  `main` match their pages.
- At 1920px the cards form rows of two and three, 1200px wide in total, and
  cards in a row share a height.
- Only the first card is `--m3primaryContainer`, and only its first link is
  `--m3primary`.
- At 412px every card has the same x and width.

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement**

- Centred title "Documentation" (57/64 medium) and intro "Set up Caelestia,
  learn your way around and make it your own." Under 900px they are 40/48 and
  18/28, aligned left.
- Cards sit in one wrapping flex row, 1200px at most, 12px gaps, each
  `flex: 1 1 <width>px` with a 276px minimum height and 28px padding. Page
  links sit at the bottom of the card.
- Featured: 40px radius, title 32/40, 120px `--m3primary` cookie on the right.
  Others: 32px radius, `--m3surfaceContainer`, title 22/28, 56px
  `--m3primaryContainer` shape on the left.
- Page links are 36px pills in `--m3secondaryContainer`. On the featured card,
  the others are 20% `--m3primary` on its background.
- Under 900px: one column, no minimum height, 24px padding, 80px featured
  shape, and the background cookie moves to top -60.

- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add docs landing page`

---

### Task 7: Phone toolbar and menu

**Files:**

- Create: `components/docs/toolbar/`
- Modify: `app/docs/[group]/[page]/page.tsx`, `i18n/en-US.json`
- Test: `e2e/docs-phone.spec.ts`

**Interfaces:**

- Consumes: `DocsNav`, `Toc`.
- Produces: `DocsToolbar({ sections, headings })`, client, shown under 900px.

- [ ] **Step 1: Write the failing tests**, on Install at 412x917

| Test                    | Assertion                                         |
| ----------------------- | ------------------------------------------------- |
| menu opens and closes   | Menu shows a dialog with 17 links. Escape, a tap  |
|                         | at x 390 and choosing a page each close it        |
| focus                   | Tab never reaches the page behind; Escape returns |
|                         | focus to Menu                                     |
| menu joins the nav      | Panel top is 76px, left 0, width 312              |
| widening the window     | At 1280px the dialog is closed and the page       |
|                         | scrolls                                           |
| toolbar stays pinned    | After scrolling 900px it sits below the nav       |
| "On this page"          | Lists three headings; choosing one closes the     |
|                         | list and shows the heading below the toolbar      |
| page without headings   | On Updating, only Menu is shown                   |

- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement**

- Two joined 48px buttons, 2px apart, in `--m3surfaceContainer`. The active
  one is `--m3primary`. Sticky at 84px from the top.
- The menu is a native `<dialog>` opened with `showModal()`, filling the area
  below the nav. Inside are a scrim and the 312px panel in `--frame`, with
  44px rows. This gives focus trapping and Escape for free.
- Close it on a pointer press outside the panel, on a path change, and when a
  `(width >= 900px)` media query starts matching. Lock scrolling with
  `:root:has(dialog[open])`.
- `Corner` pieces with a 28px radius join the panel to the nav at the top and
  to an 8px `--frame` strip along the bottom. Panel, strip and corners slide in
  together with `--motion-default-spatial`.
- "On this page" is a `<details>`, so it works without JavaScript. Escape or
  choosing a heading closes it.
- Raise the `h2` scroll margin under 900px to clear the toolbar.

- [ ] **Step 4: Run the tests again.** Expected: PASS.
- [ ] **Step 5: Commit** `feat: add docs phone menu`

---

### Task 8: Final check

- [ ] **Step 1:** Run `yarn lint`, `yarn prettier:test`, `npx tsc --noEmit` and
  the full e2e suite. Expected: no errors, all tests pass.
- [ ] **Step 2:** Screenshot Install and `/docs` at 1920 and 412px in dark mode,
  plus the open menu, and compare them with the Figma frames. Fix differences
  in size, spacing or colour role.
- [ ] **Step 3:** Look over both pages at 1024px, and in light mode at every
  width, for overlaps and poor contrast. Check the menu and tabs with reduced
  motion.
- [ ] **Step 4:** Commit any fixes as `style: match docs pages to the design`.
