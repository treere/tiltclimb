# presentation/diagnostics Specification

## Purpose

TBD - created by archiving change add-diagnostics-toggle. Update Purpose after archive.

## Requirements

### Requirement: Performance overlay

The game SHALL provide an on-screen overlay reporting its own performance: frames per second, the median
and the worst frame over the last three seconds, the current level, and the worst frame measured around
the most recent level changes. The overlay SHALL be hidden by default and MUST NOT appear on its own. While
hidden it MUST NOT add work per frame.

#### Scenario: Hidden by default

- **WHEN** the game starts without any gesture
- **THEN** no overlay is visible and nothing is measured on screen

#### Scenario: Numbers are live

- **WHEN** the overlay is visible and the run continues
- **THEN** the reported figures update at least twice per second

#### Scenario: Level changes are reported

- **WHEN** a level change happens while the overlay is visible
- **THEN** the overlay records the worst frame around that change

### Requirement: A press is resolved on release, whatever its length

Every press started on a button of the game SHALL be resolved when the pointer is released, regardless of
how long the finger stayed down. A press that lasts a few hundred milliseconds MUST NOT be lost. A pointer
that is cancelled, for example leaving the window, SHALL NOT count as a press. The long press defined
above builds on the same mechanism, so it cannot be reached only by luck.

#### Scenario: A held press still presses

- **WHEN** the player presses a button and holds it for half a second before releasing
- **THEN** the button presses, exactly as with a quick tap

#### Scenario: A cancelled pointer does not press

- **WHEN** the pointer is cancelled before release
- **THEN** nothing is pressed and no shot is fired

### Requirement: The overlay is toggled from the game

Holding the fire button for five consecutive seconds SHALL show the overlay. That press MUST NOT fire a
shot when it is released. Tapping the overlay itself SHALL hide it. A tap anywhere else MUST NOT hide it,
so a stray touch during play does not lose the numbers being watched.

#### Scenario: Hold to show

- **WHEN** the player holds the fire button for five seconds without releasing
- **THEN** the overlay appears

#### Scenario: The long press does not shoot

- **WHEN** the player releases the button after the overlay appeared
- **THEN** no shot is fired

#### Scenario: Short press still shoots

- **WHEN** the player presses the button for less than five seconds
- **THEN** a shot is fired as always and no overlay appears

#### Scenario: Tap the panel to hide

- **WHEN** the overlay is visible and the player taps the panel
- **THEN** the overlay disappears

#### Scenario: A tap elsewhere leaves it alone

- **WHEN** the overlay is visible and the player taps the play area
- **THEN** the overlay stays visible and the game behaves as always

#### Scenario: It survives a scene change

- **WHEN** the overlay is visible and the run ends or the player returns to the menu
- **THEN** the overlay stays visible

### Requirement: The overlay does not disturb the game

The overlay SHALL NOT pause the run, intercept the steering, or sit over the controls at the bottom of
the screen. Its own cost MUST NOT exceed two updates per second.

#### Scenario: Playing with the overlay open

- **WHEN** the overlay is visible during a run
- **THEN** the ship still steers, the fire band still works outside the panel, and the game does not pause
