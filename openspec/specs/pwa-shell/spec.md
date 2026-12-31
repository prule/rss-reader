## Purpose

Makes RSS Reader an installable Progressive Web App whose interface and stored library remain usable offline, fetching new content only when a network is available.

## Requirements

### Requirement: Installable app

The system SHALL ship a web app manifest and the assets required for installation so the app can be added to the home screen / desktop and launched in a standalone window.

#### Scenario: Install prompt is available

- **WHEN** the app is opened in a browser that supports installation and its criteria are met
- **THEN** the app is installable and launches standalone (no browser chrome) after install

### Requirement: Offline app shell

The system SHALL cache the application shell so the interface loads without a network connection after the first successful load.

#### Scenario: Launch offline

- **WHEN** the app is launched with no network after having been loaded once
- **THEN** the interface loads and displays the stored library

### Requirement: Offline reading of stored content

With no network, the system SHALL allow the user to browse the tree, read already-fetched entries, and change read/bookmark state; those changes SHALL persist. Only fetching new feed content SHALL require connectivity.

#### Scenario: Read and bookmark offline

- **WHEN** the user reads and bookmarks entries while offline
- **THEN** the actions succeed and persist across reloads

#### Scenario: Refresh offline degrades gracefully

- **WHEN** the user triggers a refresh while offline
- **THEN** existing entries remain and the app reports that new content could not be fetched

### Requirement: A production build names its relay

A production build SHALL fail when the relay's address is not set, and SHALL say which variable is missing. The development server SHALL NOT need it.

#### Scenario: Build without a relay address

- **WHEN** the app is built without `VITE_RELAY_URL`, or with it blank
- **THEN** the build fails and names `VITE_RELAY_URL`

#### Scenario: Development without a relay address

- **WHEN** the development server starts without `VITE_RELAY_URL`
- **THEN** it starts and uses the local relay

### Requirement: Deployed files are cached safely

The deployed app SHALL let browsers keep fingerprinted files for good, and SHALL make them check for a newer page and service worker on every visit, so a new release is noticed.

#### Scenario: Fingerprinted file

- **WHEN** a browser requests a file under `/assets/`
- **THEN** it is served as immutable for a year

#### Scenario: Page and service worker

- **WHEN** a browser requests the page or the service worker
- **THEN** it is served as `no-cache`
