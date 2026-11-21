# Proposal

## Why

The performance overlay exists but can only be switched on with `?diag=1` in the URL. On a phone that
means typing a query string into the address bar of an installed app — impossible, and even in a browser
it means a reload, which is exactly what you must not do when you are trying to catch a stutter that
happens mid-run. The overlay has to be reachable while playing, and it has to go away again without
reloading.

## What Changes

- **Open it by holding FIRE for five seconds**: a deliberate gesture, not a button on screen — the
  overlay is a debugging tool and must not advertise itself to a player. Five seconds is long enough that
  no one triggers it by accident and short enough to be usable.
- **The long press does not shoot**: a press that lasts long enough to arm the overlay fires nothing when
  it is released, so opening the panel never costs a shot.
- **Close it by tapping the panel itself**: the overlay is a real element of the page and swallows that
  tap, so it cannot be confused with a tap on the fire band or with the resume gesture of the pause
  screen.
- **It survives scene changes**: the overlay measures the app, not a scene, so going back to the menu or
  starting a new run does not close it.
- Out of scope: any visible progress feedback for the hold (a hidden gesture should not announce itself),
  persistence across reloads, and remote logging of the numbers.

## Capabilities

### New Capabilities

- `presentation/diagnostics`: the performance overlay, what it shows, and the gesture that toggles it.

## Impact

- `src/game/diagnostics.ts` (already present as a prototype behind the query parameter, gains the
  gesture and the tap-to-close), `src/ui/button.ts` (long-press reporting) and `src/game/climb-scene.ts`
  (arming the overlay on the hold and suppressing the shot).
- A new constant for the hold duration; no assets, no storage, no gameplay change.
- Cost when hidden: nothing, no listener and no per-frame work.
- Risk: a player holding FIRE for five seconds gets no shot and a panel — acceptable, since the state
  costs one shot and disappears with a tap.
- Risk: the panel is a DOM element over the canvas, so a tap on it never reaches the game — the intended
  behaviour, but it also means the panel must not sit over the fire band.
