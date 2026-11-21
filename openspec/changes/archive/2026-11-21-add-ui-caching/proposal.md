# Proposal

## Why

The game re-draws its whole interface every frame. Every label, the heat bar, the buttons and the icons
are `ex.Canvas` graphics, and Excalibur's implementation marks a canvas dirty after **every** execution
unless `cache` is set — so each one is re-rasterized into its own bitmap and re-uploaded as a texture on
every frame. Measured on the live build: **12 rasterizations per frame**, which at 60 fps is around 720
texture uploads per second. On a phone that is the background noise behind the occasional stutter, and
it costs the same whether the text changed or not.

## What Changes

- **Every canvas graphic is cached**: each one is rasterized once and re-rasterized only when its content
  actually changes. Steady state — a climbing run with nothing to show — becomes **zero** rasterizations
  per frame instead of twelve.
- **Each component flags its own redraw**: the text flags when its string or colour changes, the heat bar
  when its value moves, the buttons and icons when their state changes. Nothing else has to know.
- **The score is throttled**: it now updates at most five times per second instead of sixteen. This is a
  no-op for the player and a five-fold cut in rebuilds, which matters now that a rebuild is a deliberate
  act rather than a constant.
- Out of scope: rewrite of the UI to sprites, changes to layout or look, and the render density.

## Capabilities

### New Capabilities

- `presentation/ui-cost`: how often interface graphics may be re-rasterized and uploaded.

### Modified Capabilities

- `ui/start-menu`: the labels still change when their value changes; only the cost of doing so changes.

## Impact

- `src/ui/ui-text.ts`, `heat-bar.ts`, `button.ts`, `pause-toggle.ts`, `audio-toggle.ts` — the five places
  that build a canvas graphic — plus the score update in `src/game/climb-scene.ts`.
- No assets, no layout, no gameplay constants.
- Risk: a forgotten `flagDirty` shows stale content — the hardest class of bug to notice, because the UI
  simply keeps showing the old value. Every setter that changes what is painted must flag, and the tests
  have to compare pixels rather than state.
- Risk: caching a canvas whose size changes with the text (a score that grows a digit) needs the raster
  size to be updated too, or the label is clipped.
