# Tasks

## 1. Baseline, before touching anything

- [x] 1.1 Record the current cost: rasterizations per frame and canvases created per second while climbing; check: probe output saved as the "before" number (12 per frame, 16.5 per second at the time of writing)
- [x] 1.2 Record screenshots of the climb screen and the menu; check: files kept for a pixel comparison later

## 2. Caching, component by component

- [x] 2.1 `UiText`: `cache: true`, flag in `setLines` after a change and in `setColor`, resize the raster when the measured size changes; check: probe reads the score, calls `setText` with a new value and finds the painted pixels changed
- [x] 2.2 `HeatBar`: `cache: true`, flag only when the fill width changes by at least one pixel; check: probe sets the same value ten times and counts zero rasterizations, then a very different value and counts one
- [x] 2.3 `Button`: `cache: true`, flag on `setLabel` and on every state transition; check: probe toggles disabled and pressed and reads the painted icon
- [x] 2.4 `PauseToggle` and `AudioToggle`: `cache: true`, flag on icon change; check: probe mutes and unmutes and reads the painted icon

## 3. The score and the calibration reading

- [x] 3.1 `updateScore` keeps "only if greater" and adds a 200 ms gate; check: probe climbs for three seconds and counts the rebuilds, expecting at most five per second
- [x] 3.2 The menu's tilt reading flags only when the rounded value changes; check: probe feeds a constant tilt and counts zero rasterizations, then a moving tilt and counts updates

## 4. Verification

- [x] 4.1 Count `clearRect` calls per frame while playing with nothing changing; check: zero on those frames
- [x] 4.2 Confirm no label goes stale: change the score, the level, the banner, the heat and the mute state, and read each painted graphic; check: every one shows the new value on the next frame
- [x] 4.3 Confirm a growing label is not clipped: text `999` → `1000` → `100000`; check: painted width grows, no truncation
- [x] 4.4 Compare the screenshots from 1.2 with fresh ones; check: identical, or differences only where a value legitimately changed

## 5. Device

- [x] 5.1 Play on the phone for a few minutes and judge whether the stutter is gone or only reduced; check: judgement by hand, before and after
- [x] 5.2 If stutter remains, record what is on screen when it happens; check: a note in the change, to decide whether render density is next

## Workflow follow-up

- Archive the change with `openspec-archive-change` after the device check, syncing both spec deltas
