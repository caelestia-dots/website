# Module docs design

## Intent

Give every shell module a docs page: a short tour of what it does, then
a reference of its settings. The module cards on the home page link to
these pages, so a visitor can see what a module is before configuring it.

## Scope

| Goals                                | Non-goals                       |
| ------------------------------------ | ------------------------------- |
| A Modules group, written in full     | Writing the other placeholders  |
| Settings laid out as an API          | Generating docs from the code   |
| Home page cards link to the docs     | New screenshots or videos       |

It has failed if:

- a setting is missing, or its type, default or values are wrong
- a description only repeats the setting's name
- someone clicking a home page card lands on a wall of settings

## Approaches

### Where modules live

| Approach                           | Trade-off                          |
| ---------------------------------- | ---------------------------------- |
| 1. Settings pages in Configuring   | No tours, so no target for cards   |
| 2. Tours and settings kept apart   | Shorter pages, but twice as many   |
| 3. Modules group, tour + settings  | One page each; Taskbar is long     |

Picked: 3. Using Caelestia merges into Configuring, which keeps the
phone bar at five groups.

### How settings are written

| Approach                           | Trade-off                          |
| ---------------------------------- | ---------------------------------- |
| 1. A `<Setting>` MDX component     | Same layout everywhere; by hand    |
| 2. Plain headings and lists        | No new code; drifts between pages  |
| 3. Generated from the C++ headers  | Never stale; has no descriptions   |

Tables were rejected by the user. Proposed: 1.

## Groups

| Group           | Pages                                                 |
| --------------- | ----------------------------------------------------- |
| Getting started | Unchanged                                             |
| Modules         | See below                                             |
| Configuring     | Shell, CLI, Keybinds, Wallpapers, Colour schemes      |
| Advanced, Help  | Unchanged                                             |

- Modules takes over the icon, shape and position of Using Caelestia.
- The Hyprland and Monitors pages are deleted. Per-monitor overrides
  will be a section of the Shell page when that is written.
- Moved pages get no redirects, as the site is not live.

## Pages

| Page                    | `shell.json` sections                      |
| ----------------------- | ------------------------------------------ |
| Taskbar                 | `bar`                                      |
| Dashboard               | `dashboard`, some `services`               |
| Launcher                | `launcher`                                 |
| Sidebar & notifications | `sidebar`, `notifs`                        |
| Utilities               | `utilities`                                |
| OSD & session           | `osd`, `session`, some `services`          |
| Lock screen             | `lock`                                     |
| Nexus                   | `nexus`                                    |
| Screenshots             | None, tour only                            |
| Background              | `background`, `services.visualiserBars`    |

`services` settings go on the page of the module they affect:

- Dashboard: weather, sensor and data units, GPU, players and lyrics
- OSD & session: volume and brightness steps, maximum volume
- `clockFormat` affects several modules, so it waits for the Shell page

Each page has, in order:

1. What the module is, in a sentence or two
2. How to open it, and what can be done in it
3. Settings, under one heading per group of related settings

Pages covering two modules give each its own heading, so a card can link
straight to it.

## Settings

    bar.workspaces.displayType                          #
    Type     string
    Default  "Shapes"
    Values   "Shapes", "Text", "Icons"

    What each workspace is drawn as. ...

- The full path is the title, and links to itself.
- Values appear only when the set is fixed. Numbers with a real limit
  give their range.
- Types are JSON types, not C++ ones: boolean, integer, number, string,
  list of strings, list of objects, object.
- Settings that ignore per-monitor overrides are marked "Global only".
- The description covers what the name does not: units, what an empty
  value does, the expected format, and what it depends on. For example,
  `services.weatherLocation` takes a city name or `lat,long`, and finds
  the location from the IP address when empty.
- For lists of objects, each field is an entry nested under the setting.
- "On this page" lists the headings, not every setting.

Every fact comes from reading where the shell uses the setting, not from
its name. The source is `shell` at `6dfba122`, which is ahead of v2.6.0.

## Home page

- Each of the seven cards becomes a link to its module page.
- Session & OSD opens the OSD & session page.
- All modules opens the first page of the group instead of GitHub.

## Checks

- A throwaway script compares every documented path, default and set of
  values with the C++ headers, and lists anything missing.
- End-to-end tests cover the card links and the `<Setting>` layout, and
  existing tests are updated for the new groups.
- Setting entries are checked at phone width, in light and dark mode.
