# Module Docs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use
> superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use
> checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Modules docs group with a tour and settings reference for every
shell module, and link the home page cards to it.

**Architecture:** `GROUPS` already drives routes, sidebar, phone sheet and
landing cards, so the regrouping is data plus MDX files. A `<Setting>` MDX
component renders every setting. A throwaway checker compares the MDX with the
shell's C++ config headers, and acts as the test for the written pages.

**Tech Stack:** Next.js 16, React 19, `@next/mdx`, SCSS modules, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-27-module-docs-design.md`

## Global Constraints

- No new dependencies.
- The source of facts is `../shell` at `6dfba122`. Do not modify that repo.
- Every description comes from reading where the setting is used, in QML or
  C++. The shell README and existing home page copy are not evidence.
- British spelling and plain, short sentences. No marketing.
- Settings are never in tables.
- Colours use `--m3*` roles, transitions use `--motion-*` tokens.
- Interface text goes in `i18n/en-US.json`; docs content stays in MDX.
- Commit through the `commit` skill, with no AI attribution.
- Tests: `CHROMIUM_PATH=/usr/bin/chromium yarn test:e2e <file>`.

## Review Focus

1. A long default or path at 360px wide wraps, with no sideways page scroll.
   Pinned in Task 2.
2. Opening a link to a setting shows its title below the fixed nav, not under
   it. Pinned in Task 2.
3. Ten pages in the phone sheet on a 360x640 screen: the last page can still be
   reached. Pinned in Task 1.
4. An empty string default shows as `""`, not as a blank. Pinned in Task 2.
5. A home page card works from the keyboard and has a sensible name. Pinned in
   Task 6.

---

### Task 1: Regroup the docs

**Files:**

- Modify: `lib/docs/groups.ts`
- Create: `content/docs/modules/<slug>.mdx`, ten files
- Move: `keybinds`, `wallpapers`, `colour-schemes` from
  `content/docs/using-caelestia/` to `content/docs/configuring/`
- Delete: `content/docs/using-caelestia/launcher.mdx`,
  `content/docs/configuring/{hyprland,monitors}.mdx`
- Test: `e2e/docs-article.spec.ts`, `e2e/docs-phone.spec.ts`

**Interfaces:**

- Produces: these routes, used by every later task.

| Slug under `/docs/modules/` | Title                   |
| --------------------------- | ----------------------- |
| `taskbar`                   | Taskbar                 |
| `dashboard`                 | Dashboard               |
| `launcher`                  | Launcher                |
| `sidebar-notifications`     | Sidebar & notifications |
| `utilities`                 | Utilities               |
| `osd-session`               | OSD & session           |
| `lock-screen`               | Lock screen             |
| `nexus`                     | Nexus                   |
| `screenshots`               | Screenshots             |
| `background`                | Background              |

- [ ] **Step 1: Update the tests**

  In `docs-article.spec.ts`, `Using Caelestia` becomes `Modules`, `Keybinds`
  becomes `Taskbar`, and the next link after Updating is
  `/docs/modules/taskbar`. In `docs-phone.spec.ts`, the Hyprland case opens
  `CLI` at `/docs/configuring/cli` and expects `CLI Configuring · 2 of 5`.
  Add to `docs-phone.spec.ts`:

  ```ts
  test('a long group can be scrolled to its last page', async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 640 });
      await openSheet(page);
      await group(page, 'Modules').click();
      const last = sheet(page).getByRole('link', { name: 'Background' });
      await last.click();
      await expect(page).toHaveURL('/docs/modules/background');
  });
  ```

- [ ] **Step 2: Run both files.** Expected: the changed cases fail.

- [ ] **Step 3: Edit `GROUPS`**

  Replace `using-caelestia` with `modules`, keeping its icon, shape and width:
  title and short title `Modules`, description
  `See what each part of the shell does and how to set it up.`
  Configuring gets pages `shell`, `cli`, `keybinds`, `wallpapers`,
  `colour-schemes` and description
  `Change how the shell and CLI behave, and make them look like yours.`

- [ ] **Step 4: Create the ten pages** in the table's order, each with its
  `metadata` title, a one-line description of the module, and the existing
  placeholder sentence. Make the phone sheet scroll if the new test needs it.

- [ ] **Step 5: Run all `e2e/docs-*.spec.ts` and `page-transition.spec.ts`.**
  Expected: pass. Look at `/docs` at 1920, 1000 and 360px wide, and adjust the
  two groups' `width` if the cards look unbalanced.

- [ ] **Step 6: Commit** the spec and plan as
  `docs: add module docs design and plan`, then the rest as
  `feat: group the docs by module`.

### Task 2: Setting component, with OSD & session

**Files:**

- Create: `components/docs/mdx/setting.tsx`, `setting.module.scss`
- Modify: `mdx-components.tsx`, `i18n/en-US.json`,
  `content/docs/modules/osd-session.mdx`
- Test: `e2e/docs-settings.spec.ts`

**Interfaces:**

- Produces, registered as `Setting` for MDX:

  ```ts
  interface SettingProps {
      /** Full path. Fields of list items use `launcher.actions[].name`. */
      name: string;
      type: string;
      /** JSON source, such as `""` or `true`. Omit if shown in the text. */
      default?: string;
      /** Every allowed value, when the set is fixed. */
      values?: readonly (string | number)[];
      /** A real limit on a number, such as `0 to 1`. */
      range?: string;
      globalOnly?: boolean;
      children: ReactNode;
  }
  ```

- [ ] **Step 1: Write the failing tests** in `docs-settings.spec.ts`, against
  `/docs/modules/osd-session`:
  - `osd.hideDelay` has an `h3` with id `osd-hidedelay`, whose link points to
    `#osd-hidedelay`, and shows Type `integer` and Default `2000`.
  - A setting with an empty string default shows `""`. Use
    `/docs/modules/dashboard#services-weatherlocation`; mark it `test.fixme`
    until Task 3 writes that page.
  - `services.maxVolume` shows `Global only`; `osd.enabled` does not.
  - Opening `#session-commands-logout` leaves the title's top at least 80px
    from the top of the window, below the nav.
  - At 360px wide, `document.documentElement.scrollWidth` is 360.

- [ ] **Step 2: Run it.** Expected: FAIL, no such headings.

- [ ] **Step 3: Build the component**

  A `section` labelled by its `h3`. The id is `slugify(name)`. The `h3` is a
  link in the code font, with a `#` that appears on hover and focus. Below it a
  `dl` of Type, Default, Values and Range, skipping absent ones, then the
  description. Values and defaults are `code`; string values get JSON quotes.
  Labels come from `Docs.setting.{type,default,values,range,globalOnly}`.
  Separate settings with an `outlineVariant` line, and indent a `Setting`
  nested in another. No card background.

- [ ] **Step 4: Write `osd-session.mdx`**

  Headings: `OSD`, `Session`, `OSD settings`, `Session settings`,
  `Session icons`, `Session commands`. Settings: all of `osd` and `session`,
  plus `services.{audioIncrement,brightnessIncrement,maxVolume}`. This page is
  the model for the rest: the tour says what the module is, every way to open
  it (hover, drag, shortcut, IPC), and what can be done there, then one short
  `shell.json` example.

- [ ] **Step 5: Run the tests.** Expected: pass, one fixme. Look at the page at
  1920 and 360px wide in light and dark mode.

- [ ] **Step 6: Commit** as `feat: add OSD and session docs`.

### Task 3: Settings checker, Taskbar and Dashboard

**Files:**

- Create: `<scratchpad>/check_settings.py`, never committed
- Modify: `content/docs/modules/{taskbar,dashboard}.mdx`
- Test: `e2e/docs-settings.spec.ts`, remove the fixme

**Interfaces:**

- Produces: `python3 check_settings.py <page>...`, which prints one line per
  problem and exits 1 if there are any.

- [ ] **Step 1: Write the checker**

  It walks the `CONFIG_*` macros in
  `../shell/plugin/src/Caelestia/Config/*.hpp` from each section's root class.
  Sub-objects extend the path, list types add `[]`. A `GLOBAL` macro makes the
  setting and everything under it global only. It compares name, type, default,
  enum values and `globalOnly` with the `<Setting>` props. Without a `default`
  prop, it reads the first `json` fence inside the setting. It reports missing,
  unknown and repeated settings. The page to section map is the spec's Pages
  table, with `services` split as the spec lists; `services.clockFormat` is the
  only one expected on no page.

- [ ] **Step 2: Run it on `osd-session`, then `taskbar dashboard`.** Expected:
  the first passes, once any real mistakes are fixed. The second lists every
  `bar`, `dashboard` and matching `services` setting as missing.
  Change one default in `osd-session.mdx`, see it reported, and undo it.

- [ ] **Step 3: Write `taskbar.mdx`**

  Cover the entries, workspaces, status icons and tray, their popouts, window
  info, and scroll actions. Setting headings: `General`, `Entries`,
  `Workspaces`, `Active window`, `Tray`, `Clock`, `Status icons`,
  `Scroll actions`, `Popouts`. For `bar.entries` and `bar.statusIcons`, list
  the allowed ids from the QML that draws them, not only the defaults, and say
  what happens to an id left out of the list.

- [ ] **Step 4: Write `dashboard.mdx`**

  Cover the Dashboard, Media, Performance and Weather tabs. Setting headings:
  `General`, `Tabs`, `Performance`, `Weather and units`, `Media and lyrics`.
  `services.weatherLocation` takes a city or `lat,long`; when empty it uses
  the IP address, through ip-api.com.

- [ ] **Step 5: Run the checker and `docs-settings.spec.ts`.** Expected: both
  pass with no fixme.

- [ ] **Step 6: Commit** as `feat: add taskbar and dashboard docs`.

### Task 4: Launcher, Sidebar & notifications, Utilities

**Files:**

- Modify: `content/docs/modules/{launcher,sidebar-notifications,utilities}.mdx`

**Interfaces:**

- Consumes: `<Setting>` from Task 2 and the checker from Task 3.

- [ ] **Step 1: Run the checker on the three pages.** Expected: every
  `launcher`, `sidebar`, `notifs` and `utilities` setting is missing.

- [ ] **Step 2: Write `launcher.mdx`.** Document both prefixes, the special
  `command` forms of an action (`autocomplete`, `setMode`, `ipc` and the
  others the code accepts), what makes an action dangerous, and whether
  `favouriteApps` and `hiddenApps` take ids or patterns. The default actions go
  in a folded `details` with a `json` fence.

- [ ] **Step 3: Write `sidebar-notifications.mdx`.** Headings: `Sidebar`,
  `Notifications`, `Sidebar settings`, `Notification settings`.

- [ ] **Step 4: Write `utilities.mdx`.** Setting headings: `General`, `Cards`,
  `Quick toggles`, `Toasts`, `VPN`, `Game mode`. `utilities.toasts.fullscreen`
  is a plain string in C++, so take its values from the code that reads it.

- [ ] **Step 5: Run the checker and `docs-content.spec.ts`.** Expected: pass.

- [ ] **Step 6: Commit** as `feat: add launcher, sidebar and utility docs`.

### Task 5: Lock screen, Nexus, Screenshots, Background

**Files:**

- Modify:
  `content/docs/modules/{lock-screen,nexus,screenshots,background}.mdx`

**Interfaces:**

- Consumes: `<Setting>` from Task 2 and the checker from Task 3.

- [ ] **Step 1: Run the checker on the four pages.** Expected: every `lock`,
  `nexus` and `background` setting, and `services.visualiserBars`, is missing.

- [ ] **Step 2: Write `lock-screen.mdx`.** Say what fingerprint and face
  unlock need installed, from what `Pam.qml` checks.

- [ ] **Step 3: Write `nexus.mdx`.** List only the pages enabled in
  `PageRegistry.qml`.

- [ ] **Step 4: Write `screenshots.mdx`,** tour only: how to start a capture,
  picking a region or window, and what happens to the result.

- [ ] **Step 5: Write `background.mdx`.** Setting headings: `Wallpaper`,
  `Desktop clock`, `Visualiser`. `background.desktopClock.position` is a plain
  string in C++, so take its values from `Background.qml` and
  `DesktopClock.qml`.

- [ ] **Step 6: Run the checker on all pages and `docs-content.spec.ts`.**
  Expected: pass, with only `services.clockFormat` undocumented.

- [ ] **Step 7: Commit** as `feat: add the remaining module docs`.

### Task 6: Link the home page

**Files:**

- Modify: `components/home/modules/{index,module-card,all-modules-tile}.tsx`,
  `lib/links.ts`, `modules.module.scss` if the focus ring needs it
- Test: `e2e/modules.spec.ts`

**Interfaces:**

- Consumes: the routes from Task 1.
- Produces: `ModuleCard` takes `href: string` and renders a `next/link`.
  `LINKS.modules` is `/docs/modules/taskbar`.

- [ ] **Step 1: Write the failing test**

  ```ts
  test('cards link to their docs', async ({ page }) => {
      await page.goto('/');
      const hrefs = await page
          .getByTestId('module-card')
          .evaluateAll((all) => all.map((card) => card.getAttribute('href')));
      expect(hrefs).toEqual(
          [
              'nexus',
              'launcher',
              'utilities',
              'dashboard',
              'lock-screen',
              'screenshots',
              'osd-session',
          ].map((slug) => `/docs/modules/${slug}`)
      );
      const nexus = page.getByRole('link', { name: /^Nexus/ });
      await nexus.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL('/docs/modules/nexus');
  });
  ```

  Change the all modules tile's expected `href` to `/docs/modules/taskbar`.

- [ ] **Step 2: Run `modules.spec.ts`.** Expected: both cases fail.

- [ ] **Step 3: Make the cards links.** Add a docs slug to each entry in
  `ROWS`. Both the cards and the tile use `Link`. Keep the test id, the
  `data-fade` attribute and the layout, and show the focus ring used elsewhere.

- [ ] **Step 4: Run the full suite,** then `yarn lint`, `yarn prettier:test`,
  `npx tsc --noEmit` and markdownlint. Expected: pass. Follow a card and go
  back in the browser, and check the page reveal still plays.

- [ ] **Step 5: Commit** as `feat: link module cards to their docs`.
