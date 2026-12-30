## ADDED Requirements

### Requirement: Persist feed filters and entry filter metadata across reloads and export/import

The system SHALL persist each feed's ingestion filter rules and each entry's categories, media types, and filtered state in the local database, preserve them across forward-only schema upgrades from earlier database versions, and include them in JSON export and import round-trips.

#### Scenario: Existing v1 database upgrades in place to v2

- **WHEN** the app opens a local database at schema version 1
- **THEN** it upgrades in place to schema version 2 with existing entries defaulting to unfiltered
- **AND** existing read and bookmark state is preserved

#### Scenario: JSON export and import preserve feed filters and filtered entries

- **WHEN** the user exports the library to JSON and imports it back
- **THEN** feed filter rules and each entry's categories, media types, and filtered state are preserved
