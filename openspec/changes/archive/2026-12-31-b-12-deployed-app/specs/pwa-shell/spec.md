## ADDED Requirements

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
