# presentation/ui-cost Specification

## Purpose

TBD - created by archiving change add-ui-caching. Update Purpose after archive.

## Requirements

### Requirement: Interface graphics are rasterized only when they change

Interface graphics built with the 2D canvas API — labels, the heat bar, the buttons and their icons —
SHALL be rasterized once and reused while their content stays the same. A frame that changes nothing on
screen MUST NOT re-rasterize or re-upload any interface graphic. When a value shown on screen changes,
the graphic SHALL be re-rasterized before the next frame is drawn, so the display is never stale.

#### Scenario: Still interface

- **WHEN** the game runs and no interface value changes during a frame
- **THEN** no interface graphic is re-rasterized in that frame

#### Scenario: Changed value

- **WHEN** a value shown by the interface changes
- **THEN** the graphic showing it is re-rasterized and the new value appears on the next frame

#### Scenario: Score label

- **WHEN** the run climbs and the score grows
- **THEN** the score label is rebuilt at most five times per second

#### Scenario: Growing label

- **WHEN** a label grows longer, for example the score gaining a digit
- **THEN** the whole new text is visible, not clipped

#### Scenario: Heat bar

- **WHEN** the cannon heats or cools
- **THEN** the bar follows the value without being rebuilt in frames where the value is unchanged
