## Purpose

Keeps the entire library on the device across sessions and lets the user back it up and restore it via file export and import, so no server or account is required to own one's data.

Reducing the likelihood of eviction, for example by requesting persistent storage, is a separate concern and is not specified here.

## Requirements

### Requirement: Local persistence of the library

The system SHALL persist the full library — feed/folder nodes and entries, including read, bookmark, and collapsed state — to a local on-device database, and SHALL restore it on next launch. All changes (subscribe, move, rename, delete, read, bookmark, refresh) SHALL be persisted.

#### Scenario: State survives reload

- **WHEN** the user reloads the app after making changes
- **THEN** the tree, entries, and their read/bookmark/collapsed state are restored as they were

#### Scenario: First run with no stored data

- **WHEN** the app starts and no library is stored
- **THEN** it starts from an empty library without error

#### Scenario: Storage is unavailable or full

- **WHEN** persisting fails (storage full or blocked)
- **THEN** the app keeps running against whatever it has already loaded and surfaces a warning suggesting a backup export
- **AND** the failed action is reported rather than silently appearing to have succeeded

### Requirement: Persisting costs in proportion to the change

Persisting a change SHALL cost in proportion to what changed, not to the size of the library: changing one entry's read or bookmark state MUST NOT require rewriting unrelated entries. The library SHALL remain usable beyond the few megabytes a single serialised string can hold; the practical limit SHALL be the browser's storage quota for the origin rather than a fixed string ceiling.

#### Scenario: Toggling one entry does not rewrite the library

- **WHEN** the user toggles read or bookmark state on a single entry in a large library
- **THEN** only that entry's stored record is written

### Requirement: Multi-record changes are atomic

A single user action that changes several records (deleting a feed and its entries, reparenting a folder's children, importing a library) SHALL be persisted atomically: either all of its records are written or none are, so an interrupted write cannot leave a partially deleted feed or a half-imported library.

#### Scenario: A multi-record change is all-or-nothing

- **WHEN** a change that touches several records is interrupted part-way
- **THEN** the stored library reflects either the complete change or none of it, never a partial one

### Requirement: Versioned data with migration

The local database SHALL carry a schema version. Schema upgrades SHALL be forward-only: when the app opens a database written by an earlier version of itself, it SHALL upgrade that database in place to the current schema rather than discarding it, preserving existing read and bookmark state.

#### Scenario: Older payload is migrated

- **WHEN** the app opens a local database written by an earlier version of the app
- **THEN** it is upgraded to the current schema in place and no user state is lost
- **AND** read and bookmark state on existing entries is preserved

#### Scenario: A newer database is not silently downgraded

- **WHEN** the app opens a local database written by a _newer_ version of the app
- **THEN** it does not destroy or rewrite that data, and reports that the stored library was written by a newer version

### Requirement: No migration of a pre-database library

The system SHALL NOT migrate a library saved by a version that persisted to a single serialised browser-storage string. Such a payload SHALL NOT be loaded into the library; the app SHALL start from an empty library and the user SHALL restore from an export (see _Rescue of a pre-database library_). This is a deliberate one-time break, taken instead of carrying migration code for that format.

#### Scenario: A pre-database payload is not loaded

- **WHEN** the app starts and finds a library in the old single-string browser-storage format
- **THEN** that payload is not loaded into the library and the app starts empty

### Requirement: Export the library

The system SHALL export the full library as a JSON file and SHALL export entries with their resolved feed, folder path, tags, and read/bookmark state as a CSV file. Exports download to the device.

#### Scenario: JSON export

- **WHEN** the user exports JSON
- **THEN** a JSON file containing all nodes and entries downloads

#### Scenario: CSV export

- **WHEN** the user exports CSV
- **THEN** a CSV downloads with one row per entry including feed, folder path, tags, read, and bookmarked columns

### Requirement: Import a library

The system SHALL restore a library from a previously exported JSON file and SHALL reconstruct folders, feeds, and entries from a CSV export (rebuilding the folder hierarchy from each row's folder path). An import that cannot be read SHALL leave the current library unchanged and report the failure.

#### Scenario: JSON import replaces library

- **WHEN** the user imports a valid JSON export
- **THEN** the library is replaced by its contents and the selection resets

#### Scenario: CSV import rebuilds hierarchy

- **WHEN** the user imports a CSV export
- **THEN** folders are recreated from the folder-path column and entries are attached to the right feeds

#### Scenario: Unreadable file is safe

- **WHEN** the chosen file cannot be parsed
- **THEN** the current library is left intact and the failure is reported

### Requirement: Asynchronous startup

Opening the local database SHALL be asynchronous. Until it is open, the system SHALL show that the library is loading rather than presenting an empty library as if it were the user's own. If the database cannot be opened at all, the system SHALL say so and remain usable for reading nothing — it MUST NOT hang on a spinner indefinitely and MUST NOT appear to have lost data it has not read yet.

#### Scenario: Loading state precedes the library

- **WHEN** the app is launched and the local database has not finished opening
- **THEN** the interface indicates that the library is loading
- **AND** it does not show "no feeds yet" empty states for a library it has not read

#### Scenario: Another window holds up a database upgrade

- **WHEN** the library is still loading after 5 seconds, as when an older window keeps the database open
- **THEN** the loading state suggests closing any other windows or tabs of the app
- **AND** the library appears without a reload once it can be opened

#### Scenario: Database cannot be opened

- **WHEN** the local database cannot be opened (blocked, unsupported, or corrupt)
- **THEN** the app reports that local storage is unavailable and suggests importing a backup
- **AND** the interface remains responsive rather than stalling on a loading state

### Requirement: Recovery from an evicted store

The system SHALL treat eviction of its local database as a normal condition. When the database is found missing or empty, the app SHALL start from an empty library without error and SHALL NOT present the loss as a crash or an unavailable store.

The system is NOT required to report that an eviction happened, because it cannot detect one: browsers evict a whole origin at once, so no marker survives to tell an evicted library from a first run.

#### Scenario: Store was evicted between sessions

- **WHEN** the browser has evicted the app's local database and the user launches the app
- **THEN** the app starts from an empty library and remains fully usable
- **AND** it does not report an error or an unavailable store

### Requirement: Rescue of a pre-database library

When, on startup, the system finds a library in the old single serialised-string format, it SHALL offer the user a one-time download of that payload as a JSON file in the same format the JSON export produces — so it can be restored through the normal import path. Once the user has taken the download or declined it, the old payload SHALL be removed and SHALL NOT be offered again. After this change the system SHALL NOT write to that browser-storage key at all.

#### Scenario: Legacy payload is offered as a download

- **WHEN** the app starts and finds a library in the old single-string format
- **THEN** the user is offered a one-time download of it as a JSON file importable by the normal JSON import

#### Scenario: Offer is not repeated

- **WHEN** the user has downloaded or declined that offer and reloads the app
- **THEN** the old payload has been removed and the offer is not shown again

#### Scenario: Rescued file round-trips through import

- **WHEN** the user imports the rescued JSON file
- **THEN** the library is restored with its nodes, entries, and read/bookmark state intact

### Requirement: Import replaces the library atomically

Importing a library SHALL replace the stored library in a single atomic operation. A failed or interrupted import SHALL leave the previously stored library exactly as it was.

#### Scenario: Interrupted import leaves the library intact

- **WHEN** an import fails part-way through writing
- **THEN** the previously stored library is unchanged and the failure is reported

### Requirement: Persist feed filters and entry filter metadata across reloads and export/import

The system SHALL persist each feed's ingestion filter rules and each entry's categories, media types, and filtered state in the local database, preserve them across forward-only schema upgrades from earlier database versions, and include them in JSON export and import round-trips.

#### Scenario: Existing v1 database upgrades in place to v2

- **WHEN** the app opens a local database at schema version 1
- **THEN** it upgrades in place to schema version 2 with existing entries defaulting to unfiltered
- **AND** existing read and bookmark state is preserved

#### Scenario: JSON export and import preserve feed filters and filtered entries

- **WHEN** the user exports the library to JSON and imports it back
- **THEN** feed filter rules and each entry's categories, media types, and filtered state are preserved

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
