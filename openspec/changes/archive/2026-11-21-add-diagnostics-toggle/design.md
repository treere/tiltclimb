# Design

## Context

See `proposal.md`. `src/game/diagnostics.ts` already builds the overlay: a DOM `div` over the canvas,
updated twice a second, fed by its own `requestAnimationFrame` loop that records frame durations and the
worst frame around each level change. Today it is installed only when the URL carries `?diag=1`.

The fire button is a `Button` (a `ScreenElement` drawing itself with a cached canvas) whose
`pointerup` calls `onPress` when it was armed. The fire band in `InputRouter` also fires on a tap and
ignores taps inside the button's rectangle, so the two never both fire.

## Goals / Non-Goals

**Goals:** open and close the overlay without reloading, on a phone, without adding a visible control.

**Non-Goals:** a progress cue for the hold, persistence across reloads, exporting the numbers.

## Decisions

### 1. The hold is measured on the button, not on a timer per frame

`Button` reports a long press itself:

```ts
type ButtonOptions = { …, onLongPress?: () => void; longPressMs?: number };
```

On `pointerdown` it starts a `setTimeout` of `DIAG_HOLD_MS` (5000) and sets `longPressed = false`; the
timer sets `longPressed = true` and calls `onLongPress`. On `pointerup` it clears the timer and skips
`onPress` when `longPressed` is true, which is what keeps the shot from firing. On `pointerleave` and
`pointercancel` the timer is cleared: sliding the thumb off the button cancels the gesture.

A timeout rather than a per-frame check because the button already owns its own pointer state, and
because a wall-clock timeout keeps working when the frame rate collapses — which is exactly the situation
the overlay is there to diagnose.

### 2. The overlay hides when the panel itself is tapped

The panel currently has `pointer-events: none`. It becomes `pointer-events: auto` while visible and gets a
`pointerup` handler that hides it. Because it is a DOM element above the canvas, a tap on it never reaches
Excalibur: no shot, no steering, no resume from pause. Taps outside the panel still reach the game, which
is why "tap anywhere else hides it" is explicitly *not* the behaviour.

The panel is attached to the top-left corner and sized to its text. It sits over the score while it is
open, which is the trade the player asked for: a debugging panel belongs in the corner, and the score is
not what is being debugged. It never reaches the fire band at the bottom, so pointing at it cannot cost a
shot.

### 3. The scene arms it, the module owns it

`ClimbScene` passes `onLongPress: () => diagnostics.show()` to the fire button and nothing else. The
module keeps a single instance, created on first show, and a `visible` flag. Scene changes do not touch
it: the overlay belongs to the page, not to a scene.

The `?diag=1` parameter stays as an escape hatch for the headless tests, which cannot hold a finger down
for five seconds reliably.

### 4. Cost when hidden is exactly zero

The `requestAnimationFrame` loop only exists while the overlay is visible: `show()` starts it, `hide()`
cancels it and removes the element. A hidden feature that still measures would be the same mistake this
whole line of work was about.

### 5. Presses are resolved on the canvas, not by Excalibur

Building the hold turned up a real bug that predates this change: with our canvas setup, Excalibur
delivers `pointerdown` and then `pointerleave` for a press held more than a frame or two, and never
delivers `pointerup`. Every button press that lasted more than a moment was therefore lost — taps are fast
enough to slip through, which is why it hid for so long. A five-second hold built on that mechanism would
work by luck, not by design.

So the press lives in a new `src/ui/press-router.ts`: one set of listeners on the canvas, the page
position converted against the canvas rectangle (the same maths as `InputRouter` and the pause control),
and a hit test against the button's own rectangle. Excalibur keeps the hover visuals and nothing else.

The consequence for `Button`: `onPressStart` and `onPressEnd(heldMs)` instead of actor handlers, and a
cancelled pointer (infinite duration) never presses.

### 6. The panel's own tap is caught in the capture phase

After a press on the canvas the pointer is captured by it, so a listener on the panel would never see the
closing tap. The panel therefore installs a `pointerdown` listener on `window` in the capture phase,
checks whether the point is inside its own rectangle, and stops the event so it cannot become a shot or a
resume.

## Risks / Trade-offs

- **A hold that does not shoot may read as a bug** → five seconds is long; the moment the overlay appears
  explains itself, and the release afterward does nothing unexpected.
- **The panel could cover the score** → it is placed below the top-left score block, and it is thin.
- **Two independent toggles** (`?diag=1` and the gesture) → both call the same `show()`, so there is one
  code path with two entry points.
- **Two input paths for buttons** → there is now exactly one: everything that is not decided by
  Excalibur's hover state goes through the canvas listeners, which is also how the fire band and the pause
  control already worked.
- **The overlay measures its own repaint** → it updates twice a second and only writes text when the
  numbers are rendered into a single string, so its contribution is constant and visible in the numbers.
