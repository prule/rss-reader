## ADDED Requirements

### Requirement: Confirm before an import replaces the library

The system SHALL ask for confirmation before an import replaces the library. The question SHALL name the file, state how many feeds and entries the library holds and how many of those entries are bookmarked when there are any, and state how many feeds and entries the file holds. Nothing SHALL be changed unless the reader confirms.

#### Scenario: Choosing a file is not enough

- **WHEN** the reader chooses a valid file to import
- **THEN** the system asks for confirmation, and the stored library is unchanged

#### Scenario: The question says what will be lost

- **WHEN** the library has bookmarked entries
- **THEN** the question states how many feeds, entries and bookmarked entries will be replaced, and what the file holds

#### Scenario: Backing out

- **WHEN** the reader cancels or presses Escape
- **THEN** the library is exactly as it was

#### Scenario: Agreeing

- **WHEN** the reader confirms
- **THEN** the library is replaced by the file's contents and the selection resets

### Requirement: Refuse an import that is not valid

The system SHALL check every feed, folder and entry in a file before it asks to import it. If any is not valid, the system SHALL refuse the whole file, state the reason, and leave the library unchanged. An item is not valid when a field is missing or has the wrong type, when its id is repeated, or when folders contain each other. A CSV file is also not valid when it has no title column, when a row does not match the header, or when a date, read or bookmarked value cannot be understood.

#### Scenario: Invalid entry or feed

- **WHEN** the reader chooses a file in which one feed or entry is not valid
- **THEN** the system states which one and why, does not ask to import it, and the library is unchanged

#### Scenario: Not a library file

- **WHEN** the reader chooses a file that is not a library export
- **THEN** the system says so, and the library is unchanged

#### Scenario: Backup from an older build

- **WHEN** the reader chooses a file exported by an earlier version of the app
- **THEN** it is accepted
