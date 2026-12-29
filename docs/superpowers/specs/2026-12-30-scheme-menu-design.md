# Scheme menu design

## Intent

The scheme menu is a plain list with small swatches, under a bright
light/dark toggle that looks out of place. Replace it with a menu that
shows each scheme's colours and fits a site about space, in the Material
3 Expressive style.

Figma: the `E2` frames, below Desktop - 7.

## Scope

| Goals                           | Non-goals                       |
| ------------------------------- | ------------------------------- |
| Every scheme visible and named  | Changing which schemes ship     |
| A quieter light/dark toggle     | Changing how a choice is stored |
| Planets that never change place | Changing the palette button     |

It has failed if:

- a scheme cannot be reached in a short or narrow window
- the open menu blocks the nav

## Approaches

| Approach            | Trade-off                                    |
| ------------------- | -------------------------------------------- |
| D. Desktop previews | Shows the most; built, but felt too heavy    |
| E. Orbit            | Playful and on theme; has a limit on schemes |
| F. Paint chips      | Compact; plain                               |
| G. One at a time    | Large preview; slow to compare               |
| H. Nav bar          | No menu shape; crowds the nav                |

Picked: E, on a 9-sided cookie instead of a circle.

## Layout

All sizes are for a full-size menu. Everything orbits one point, 4px
left of the palette button's centre and 67px below it, so the orbits
clear the nav. From 2240px wide the menu fits beside the nav, and the
point is the button's centre.

| Part        | Size                                       |
| ----------- | ------------------------------------------ |
| Cookie      | 332px radius, scallops 6% deep, one at 45° |
| Orbits      | 75px, 155px and 235px radius               |
| Planets     | 44px, evenly spaced along each orbit       |
| Mode button | 44px, on the inner orbit with Caelestia    |
| Names       | 12px, under each planet                    |

- A planet and its name are one button.
- Each orbit spans a quarter turn in equal steps, which can differ
  between orbits. The ends form a column on the right and a row on top.
- The same menu is used on phones, down to 360px wide.
- In a window under 445px tall the whole menu shrinks to fit.
- Each scheme's place is set in `orbits.ts`. The eight schemes fit
  comfortably; many more need another orbit.

## Planets

A planet uses its own scheme's colours, in the current mode: a primary
lit side, a secondary shadow and a tertiary moon.

| State    | Shape          | Fill             | Name               |
| -------- | -------------- | ---------------- | ------------------ |
| Unpicked | Circle         | Lit and shadowed | `onSurfaceVariant` |
| Picked   | 9-sided cookie | All primary      | `onSurface`        |

The picked planet also grows and shows a check. Planets grow slightly on
hover and shrink on press, instead of a state layer and ripple.

## Light and dark

One button on the inner orbit shows the current mode's icon. Its
accessible name is "Dark mode", and it is pressed when the mode is dark.

## Motion

- Opening grows the cookie out of the palette button as it turns, and
  the planets swing out along their orbits.
- A pick morphs the planet with `--motion-fast-spatial`. Colours fade
  with `--motion-slow-effects`, like the page does.
- The menu stays open, so schemes can be compared.

## Drawing the cookie

The blob canvas gains a cookie shape, so the menu joins the nav and the
border as the old drawer did. Without WebGL, CSS draws the same cookie
with a mask, but without the smooth joins.

The drawer was the only shape that stretched as it moved, so the stretch
code is removed with it.

## Testing

- Every planet fits and can be clicked at desktop, phone and short
  window sizes.
- Planets keep their places after a pick.
- The nav stays usable while the menu is open.
- The cookie's outline and its join to the nav are checked by pixel.
