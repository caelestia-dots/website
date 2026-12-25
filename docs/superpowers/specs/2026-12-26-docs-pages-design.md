# Docs pages design

## Intent

Make the website the home of the Caelestia docs. Today Install and Docs
link to GitHub READMEs. Once the site is ready, the READMEs shrink to a
short intro and link here.

The docs should feel like part of Caelestia: the landing page's nav and
shapes, with the colour layering of the Nexus settings app.

## Scope

| Goals                                 | Non-goals                      |
| ------------------------------------- | ------------------------------ |
| A docs landing page                   | Search                         |
| One layout for every article          | Restyling the landing page     |
| Install as the first article          | Shrinking the READMEs          |
| Pages written in MDX                  | Writing the other articles     |
| Desktop, tablet and phone             | Config reference, versions     |

It has failed if:

- the docs are organised by repo instead of by what the reader is doing
- adding a page means editing the sidebar and landing page separately
- the nav moves when going between the landing page and the docs

## Figma

File `wKIuzBqHUahixpn6Sdo1rj`. These frames are the reference for layout
and sizes; the other `Docs -` and `Sidebar` frames are rejected ideas.

| Frame                        | Node        |
| ---------------------------- | ----------- |
| Docs - 6, article            | `6234:2707` |
| Docs - 7, docs landing       | `6235:2845` |
| Docs - 6 Phone               | `6238:2971` |
| Docs - 6 Phone, menu open    | `6238:3082` |
| Docs - 7 Phone               | `6238:3217` |

Figma's hex values only show which role a layer uses. Colours in code
come from the `--m3*` roles, in both light and dark mode.

## Approaches

### Page layout

| Approach                          | Trade-off                         |
| --------------------------------- | --------------------------------- |
| 1. Sidebar joined to the border   | Most like the shell; nav moves    |
| 2. Separate floating panels       | Simple; loses the cut-out look    |
| 3. Open page, groups under nav    | Nav stays; hides other groups     |
| 4. Nexus-style sidebar cards      | Familiar; heavy beside an article |

Picked: 3, with the full sidebar from 1 and 2 instead of the group row,
and the colour layering from 4.

### Docs landing

| Approach                          | Trade-off                         |
| --------------------------------- | --------------------------------- |
| 1. No landing, Docs opens Install | Less to maintain; Docs is vague   |
| 2. Cards of uneven width          | More character; a width per group |
| 3. Regular two-column grid        | No tuning; plainer                |

Picked: 2.

### Content

| Approach                          | Trade-off                         |
| --------------------------------- | --------------------------------- |
| 1. MDX in this repo               | Tooling is mostly installed       |
| 2. Pull in the READMEs            | Ties the docs to repo structure   |

Picked: 1. The READMEs will not hold the docs, which rules out 2.

## Design

Items marked (call) were settled while writing this, not in discussion.

### Content and structure

- Docs are split into groups, and groups into pages.
- One ordered list defines the groups. Each has a title, description,
  icon, shape, card width and an ordered list of pages.
- The sidebar, phone menu, docs landing and next-page link all read from
  that list. Page titles and intros come from each MDX file.
- Routes are `/docs` and `/docs/<group>/<page>`, so Install is
  `/docs/getting-started/install`. (call)
- Pages are statically generated. An unknown path gives the existing
  404 page. (call)

### Pages

Every page exists from the start. Install is written in full and the
rest are placeholders. The site is not live yet, so names can change.

| Group           | Pages                                              |
| --------------- | -------------------------------------------------- |
| Getting started | Install, First steps, Updating                     |
| Using Caelestia | Keybinds, Launcher, Wallpapers, Colour schemes     |
| Configuring     | Shell, Hyprland, Monitors, CLI                     |
| Advanced        | Manual install, Home Manager, User templates,      |
|                 | Shortcuts and IPC                                  |
| Help            | FAQ, Contributing                                  |

- A placeholder has its title, a one-line intro and a line of
  placeholder text. It looks like any other page in the sidebar and on
  the docs landing.

### Install page

The sections follow Docs - 6. Commands and requirements come from the
current READMEs and are checked against them, not against Figma. (call)

| Section         | Covers                              | Source            |
| --------------- | ----------------------------------- | ----------------- |
| Full desktop    | The CLI from the AUR, then          | `caelestia` repo  |
|                 | `caelestia install`. Arch only      |                   |
| Shell only      | Tabs for Arch Linux, Nix and Manual | `shell` repo      |
| Start the shell | Autostart, and starting it by hand  | `shell` repo      |

Installing the dots by hand belongs in Manual install. The CLI or lib
alone is not covered.

### Border and colours

| Part                                     | Role                      |
| ---------------------------------------- | ------------------------- |
| Page                                     | `surface`                 |
| Nav, border, footer, scheme picker       | `surfaceContainer`        |
| Code blocks, landing cards               | `surfaceContainer`        |
| Copy button                              | `surfaceContainerHigh`    |
| Current page, note callout, page buttons | `secondaryContainer`      |
| Warning callout                          | `tertiaryContainer`       |
| Getting started card, next-page link     | `primaryContainer`        |
| Large background shapes                  | 25% `primaryContainer` on |
|                                          | `surface`, as in the hero |

- The nav keeps its landing page size and position on desktop.
- The border runs down both sides of the page and into the footer, with
  no gap above the footer. The page's bottom corners are rounded.
- The nav, scheme picker and their joins stay drawn as blobs, so the
  blob colour has to follow the page instead of always being `surface`.
- The top border scrolls away under the pinned nav, as on the landing
  page. The side borders stay for the full page. (call)
- The landing page keeps its `surface` nav, so the nav changes shade
  between the two. Matching them is a possible follow-up.

### Nav and links

The primary button shows where you are. The other is tonal.

| Page                             | Primary | Tonal   |
| -------------------------------- | ------- | ------- |
| Landing page                     | Install | Docs    |
| Install                          | Install | Docs    |
| Docs landing, all other articles | Docs    | Install |

- The primary button is a full pill with a filled icon. The tonal one
  has an outlined icon and an 8px inner edge.
- Install, and Get started in the hero, open the Install page.
- Docs, and Documentation in the hero, open the docs landing.
- The footer's Install and Docs links follow the same targets.

### Article

- Three columns: sidebar, 760px article, "On this page". The article is
  centred on the page.
- The sidebar lists every group and page as plain text on the page, with
  no cards, border or collapsing. Only the current page gets a pill.
- "On this page" lists the second-level headings and marks the current
  one. It is hidden on pages with none. (call)
- Both side columns stay in place while the article scrolls. Each
  scrolls on its own if it is taller than the screen.
- The article shows its group, title and intro, then the body, then a
  link to the next page. The last page has no link. (call)

### Article elements

- Headings, paragraphs, lists, links, inline code, tables, images and
  collapsible sections are styled for plain Markdown.
- Code blocks are highlighted and have a copy button. Colours come from
  the `--m3*` roles so they follow the scheme. Long lines scroll. (call)
- Callouts come as note and warning, each with an icon in a cookie
  shape.
- Tabs switch between platforms, such as Arch Linux, Nix and Manual.
  They are a connected button group above the content they switch.
- Elements not drawn in Figma follow the drawn ones. (call)

### Docs landing layout

- A centred title and intro, then one card per group.
- Each card has an icon in an M3E shape, a title, a description and a
  button for each page. Only the buttons are links. (call)
- The first group is the largest card and the only `primaryContainer`
  one, and its first page button is primary.
- Cards wrap by their preferred width, then grow to fill the row. Cards
  in a row share a height. No image previews.

### Smaller screens

| Width         | Layout                                             |
| ------------- | -------------------------------------------------- |
| 1280px and up | All three columns                                  |
| 900 to 1279px | Sidebar and article, no "On this page" (call)      |
| Under 900px   | One column with Menu and "On this page" buttons    |

Under 900px:

- The nav is a full-width bar. Under 640px its buttons are icons only
  and the socials move to the footer, as they do today.
- Menu and "On this page" are two joined buttons above the article.
  They stay pinned under the nav while scrolling.
- Menu slides the page list out of the left edge. It joins the nav at
  the top and a border at the bottom with inverted corners. That border
  slides in and out with it.
- The menu dims the page. It closes on a page choice, a tap outside or
  Escape, and keeps keyboard focus inside while open. (call)
- "On this page" opens a short list below its button. (call)
- Docs landing cards stack in one column.
- The footer stacks and centres its logo, links and icons.

### Accessibility and motion

- The sidebar and "On this page" are labelled navigation landmarks, and
  the current page is marked for assistive technology. (call)
- Tabs work with the arrow keys, and copying is announced. (call)
- All content is readable without JavaScript. Tabs show every panel, and
  pages stay reachable through the docs landing. (call)
- Motion uses the existing tokens and respects reduced motion. Nothing
  moves on its own. (call)

## Left to the builder

- The format and location of the group list and MDX files
- How MDX, page metadata and highlighting are wired up
- How the blob colour is passed to the canvas
- Exact card widths, within the look of Docs - 7

## Checks

- End-to-end tests cover navigation, the current page and heading,
  copying, tabs, the phone menu and the primary button rule.
- Existing landing page tests still pass, with link targets updated.
- Screens are compared with Figma at 1920 and 412px. There is no tablet
  or light mode frame, so 1024px and light mode are checked by eye.
