# Spec Delta

## MODIFIED Requirements

### Requirement: Live calibration reading in the menu

The menu SHALL show in real time the detected left/right tilt, expressed as a deviation from the current zero, updating while the user moves the device. The reading SHALL be understandable without knowing the sensor's raw values. The reading SHALL update whenever the displayed value changes, and MUST NOT be rebuilt in frames where the displayed value is unchanged.

#### Scenario: The value follows the tilt

- **WHEN** the user tilts the phone to the right by about ten degrees
- **THEN** the reading in the menu moves to the right and shows a consistent positive value

#### Scenario: Reading still with a still phone

- **WHEN** the user holds the phone motionless at the neutral tilt
- **THEN** the reading stays close to zero, without visible oscillation

#### Scenario: Still phone, no work

- **WHEN** the phone is motionless and the reading does not change
- **THEN** the reading is not rebuilt on every frame
