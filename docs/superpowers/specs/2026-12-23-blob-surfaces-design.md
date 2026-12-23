# Blob surfaces design

## Intent

Make the hero border, nav, scheme button, scheme picker and scroll
prompt read as one fluid surface, like the Caelestia shell. Real joins
matter most, then a shadow that follows the true shape, then stretch.

## Scope

| Goals                                | Non-goals                        |
| ------------------------------------ | -------------------------------- |
| Joins form as shapes approach        | Restyling the page               |
| One shadow per merged outline        | Footer, cards, buttons, carousel |
| Moving shapes stretch and settle     | New entrance animations          |
| Usable without JavaScript or WebGL   | A general-purpose blob library   |

It has failed if shapes trail their text while scrolling, the page
flashes on load, or a seam or doubled shadow shows on the border.

## Approaches

| Approach                     | Trade-off                              |
| ---------------------------- | -------------------------------------- |
| 1. Shader for everything     | Consistent; two WebGL contexts         |
| 2. Shader for the header     | One context; prompt shadow stays faked |
| 3. Animated CSS corners      | Lightest; joins are approximate        |

Picked: 1, so the border and prompt also share one shape and shadow.

## Design

### Canvases

- Header canvas, inside the sticky header: nav, scheme button tab,
  picker, and their joins to the border, but not the border itself.
- Hero canvas, inside the hero: the whole border and the prompt.
- Each scrolls with its own content, so nothing trails its text.
- Both sit behind the existing HTML, ignore the pointer and are hidden
  from assistive technology. Links, focus and text do not change.

### Shapes and joins

- Port the distance functions, circular blend and corner filling from
  the shell to raw WebGL2, with no new dependency. Its blend narrowing is
  not needed here.
- Read shape positions from the existing elements. CSS keeps control of
  layout and of the picker's slide.
- Join radii: 24px for the nav (down from 36px), scheme button and
  picker; 11.5px for the prompt. The CSS fallback uses the same sizes.
- A closed picker must not bulge the border. It parks 24px behind the
  border's inner edge, one join radius, where the blend is exactly flush.

### Border inset

- As in the shell, the border recedes from a shape sitting just behind
  it. Only the right border does this, for the picker.
- The inset fades out one join radius behind the border, so the parked
  picker leaves no dent.
- While an inset is active, the hero canvas also draws the header's
  shapes, but only inside the border strip.

### Holding still

- The nav, scheme button and picker keep their position and full height
  as the border scrolls away. Only the inverted corners follow it.
- The header tracks how much of the top border is on screen, so this
  also works in the CSS fallback.

### Shadow

- Apply CSS `drop-shadow` to what each canvas draws, as the shell does
  with its blob layer. Keep 70% of `--m3shadow` and the 8px softness.
- The two canvases never draw the same area, so their shadows add up
  like one shape's, at any scroll position.
- Past the hero, the joins to the screen edge remain, with no shadow
  running down the sides of the page.

### Stretch

- Port the shell's velocity-driven spring from `BlobRect`.
- Measure movement relative to the canvas, so scrolling and resizing
  never cause a stretch.
- Text and buttons stretch with their background: the same matrix is
  applied to the contents as a CSS transform, about the shape's centre.
- Measure shapes from elements that do not carry that transform, so the
  stretch never feeds back into itself.

### Drawing

- Draw only while something changes: picker motion, the edge gap closing,
  theme fades or resizing.
- Render at device pixel ratio, capped at 2.

### Fallback

- Today's CSS surfaces are the first paint. They hide only once a canvas
  has drawn its first frame, and return if WebGL fails or is lost.
- Forced colours always use the CSS surfaces.
- With reduced motion, shapes still join, but do not slide or stretch.
- `Corner` stays for the fallback and the footer.

## Order of work

1. Border and prompt, with their shadow.
2. Nav, scheme button and picker. Check the shadow where the canvases
   meet, in both themes and mid-scroll. If it is not clean, stop and
   discuss.
3. Stretch.
4. Fallbacks and tests.

## Checks

- Existing end-to-end tests still pass.
- New tests cover the canvas taking over, WebGL being unavailable or
  lost, reduced motion, and drawing stopping when idle.
- Pixel checks cover the joins and the shadow where the canvases meet.
- Compare screenshots at 1920, 800 and 360px wide, in both themes, with
  the picker closed, moving and open.

## Left to the builder

File layout and uniform format.
