## ADDED Requirements

### Requirement: Node actions without a mouse

On a device that cannot hover, the system SHALL show the rename and delete actions on the selected node, and SHALL NOT let a tap on any other node trigger them.

#### Scenario: Rename or delete by touch

- **WHEN** the reader selects a node on a touch screen and returns to the tree
- **THEN** its rename and delete actions are visible and work by touch

#### Scenario: Stray tap

- **WHEN** the reader taps anywhere on the row of a node that is not selected
- **THEN** the node is selected or, on its arrow, collapsed or expanded, and never deleted
