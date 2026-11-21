# Design

## Context

See `proposal.md`. Five files build an `ex.Canvas` graphic: `ui-text.ts`, `heat-bar.ts`, `button.ts`,
`pause-toggle.ts`, `audio-toggle.ts`. Between the score, the level, the banner, the FIRE label, the heat
bar, the pause and audio icons, the climb screen carries about a dozen of them.

The root cause is in the engine, not in our code:

```js
// excalibur.js, class Canvas extends Raster
execute(ctx) {
  this._options.draw?.(ctx);
  if (!this._options.cache) this.flagDirty();   // ← dirty after every draw
}
```

`Raster` only re-rasterizes when dirty. Leaving `cache` unset means "dirty after every execution", so every
canvas is repainted and re-uploaded each frame. Measured on the deployed build: 12 `clearRect` calls per
frame, 16.5 new canvases per second, and a score that changes 16 times per second because points accrue
every 20 climbed pixels.

## Goals / Non-Goals

**Goals:** zero interface rasterization on frames where nothing changed; no stale value, ever; no visual
change at all.

**Non-Goals:** rewriting the UI as sprites, layout changes, render density (a separate concern), and the
starfield or gameplay drawing.

## Decisions

### 1. `cache: true` on every canvas, and flag from the setters

The whole fix is one option plus a discipline:

```ts
new ex.Canvas({ draw: (ctx) => this.paint(ctx), cache: true })
```

and then, in the places that already exist and already know when content changed:

| component | flags on |
| --- | --- |
| `UiText` | `setLines` after a string change (it already early-returns on identical text), `setColor` |
| `HeatBar` | `setValue` when the drawn fill differs by at least one pixel of width |
| `Button` | `setLabel`, and the pressed / disabled state transitions |
| `PauseToggle`, `AudioToggle` | the icon/state change |

`Raster.flagDirty()` is the engine's own mechanism, so no custom graphic is needed and nothing about
rendering is reimplemented.

### 2. Labels that change size must resize the raster

`Raster.width`/`height` are settable and flag dirty; `UiText` already measures its lines after wrapping.
When the string changes, it sets the raster size before flagging, or a score going from `999` to `1000`
would be clipped. The existing measurement code is reused, not duplicated.

### 3. The score gets a floor on its update rate

`updateScore` keeps its "only if greater" rule and adds a wall-clock gate: at most one rebuild every
200 ms. The score is a reading, not a feedback signal; nobody sees 16 updates per second, and each one now
costs a full raster plus upload.

The calibration reading in the menu keeps a much finer gate — it is the one number that has to feel live —
and it rounds to whole degrees, so a still phone produces no rebuilds at all.

### 4. Tests compare pixels, not state

A missed `flagDirty` is invisible to a state assertion: the value in the field is right, the screen is
old. So the verification is:

- count `clearRect` calls per frame through a patched prototype while playing: it must be **0** on frames
  with nothing changing, and this number is readable from any browser;
- read the text back from the raster by sampling the canvas the graphic drew into, before and after a
  `setText`, and require the ink to change;
- drive the heat bar to two very different values and compare the painted pixels.

## Risks / Trade-offs

- **Stale interface** → every setter flags, and the tests are pixel-based. The dangerous case is a value
  that changes through a path nobody wired: the check reads the painted pixels of the score after a
  deliberate change, not the field.
- **Blurry text** → the raster is created at the same size and quality as before, so caching changes
  frequency, not appearance. A screenshot before and after must be identical.
- **A flag per frame is as bad as no cache** → the heat bar changes at most once per pixel of fill, and the
  score is throttled; the probe counts rasterizations to prove neither degenerates.
- **`Raster.width` on a cached graphic** → setting it flags dirty by itself, so the resize path cannot
  leave a stale bitmap.
