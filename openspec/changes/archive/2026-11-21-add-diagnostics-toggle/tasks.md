# Tasks

## 1. Long press on the button

- [x] 1.1 Add `DIAG_HOLD_MS = 5000` and `onLongPress` to `ButtonOptions`; start the timer on `pointerdown`, clear it on `pointerup`, `pointerleave` and `pointercancel`; check: Node probe on the state machine — short press, long press, press then slide off
- [x] 1.2 Skip `onPress` when the release follows a long press; check: browser test holding three seconds and counting one shot, then holding six seconds and counting none

## 2. The overlay module

- [x] 2.1 Turn `diagnostics.ts` into a module with `show()`, `hide()` and `isVisible`; build the element on `show`, remove it and cancel the loop on `hide`; check: probe shows, hides, shows again and finds exactly one element
- [x] 2.2 Make the panel close itself on its own tap (`pointer-events: auto` while visible); check: browser test tapping the panel and finding it gone
- [x] 2.3 Keep `?diag=1` as an entry point through the same `show()`; check: page opened with the parameter shows the overlay on the menu

## 3. Wiring

- [x] 3.1 `ClimbScene` passes `onLongPress: () => diagnostics.show()` to the fire button; check: browser test holding the button and reading the overlay text
- [x] 3.2 Confirm the overlay survives a scene change; check: browser test opens it, returns to the menu and finds it still there
- [x] 3.3 Confirm nothing changes when the overlay is hidden; check: probe counts zero listeners and zero rasterizations attributable to it

## 4. Coexistence with the rest of the input

- [x] 4.1 A short press on the button still fires exactly one shot; check: browser test
- [x] 4.2 Taps outside the panel do not hide it, and the fire band still fires there; check: browser test tapping the band and reading both the projectile count and the overlay state
- [x] 4.3 With the pause screen open, a tap on the panel hides the overlay and does not resume the run; check: browser test

## 5. Device and docs

- [x] 5.1 On the phone: hold five seconds, read the numbers, tap to close; check: judgement by hand
- [x] 5.2 Document the gesture in `README.md`; check: `npm run check` green

## 6. The press bug this uncovered

- [x] 6.1 Resolve presses on the canvas instead of by Excalibur's actor events (`src/ui/press-router.ts`); check: browser test holding the menu's Start button for 400 ms and finding the scene changed — it did not before
- [x] 6.2 `Button` reports `onPressStart` / `onPressEnd(heldMs)` and ignores a cancelled pointer; check: probe cancels the pointer and counts no press

## Workflow follow-up

- Archive the change with `openspec-archive-change` after the device check
