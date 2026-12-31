## Purpose

Lets readers with low vision read every screen, and readers with a screen reader find their way around it.

## Requirements

### Requirement: Readable text

All text the app itself displays SHALL have the contrast WCAG 2.1 AA requires against its background, including on selected rows, selected chips and buttons. Disabled controls are exempt.

#### Scenario: Reading the library

- **WHEN** the library, an open article, or the bookmarks view is on screen
- **THEN** an automated accessibility check finds no text with too little contrast

#### Scenario: Reading a dialog

- **WHEN** a dialog is open
- **THEN** an automated accessibility check finds no text with too little contrast in it

### Requirement: Navigable page structure

Each screen SHALL have one main landmark and one top-level heading that names the app, and the app's own headings SHALL NOT skip a level, so a screen reader can list and jump between its parts.

#### Scenario: Landmarks and headings

- **WHEN** a screen reader lists the page's landmarks and headings
- **THEN** it finds one main region, the app's name as the top-level heading, and the entry list, article and any open dialog one level below

#### Scenario: Library not available

- **WHEN** the library is loading or cannot be opened
- **THEN** the main region and the top-level heading are still there
