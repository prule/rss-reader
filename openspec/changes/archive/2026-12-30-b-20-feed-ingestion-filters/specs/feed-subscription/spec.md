## MODIFIED Requirements

### Requirement: Fetch and parse feed content

The system SHALL fetch each subscribed feed's document and parse both RSS and Atom formats into a common entry shape: title, author, link, published timestamp, a stable item identity, a plain-text snippet, a sanitized body, categories/tags, and media/enclosure types.

#### Scenario: RSS and Atom both parse

- **WHEN** a fetched document is valid RSS 2.0 or Atom 1.0
- **THEN** its items are converted into entries with title, link, author, published timestamp, categories/tags, and media/enclosure types populated where the source provides them

#### Scenario: Timestamps are absolute

- **WHEN** an item provides a publish or updated date
- **THEN** the entry stores an absolute timestamp
- **AND** the relative "time ago" shown in the UI is computed from that timestamp at display time

#### Scenario: Malformed feed is rejected without data loss

- **WHEN** a fetched document cannot be parsed as RSS or Atom
- **THEN** no entries are added or removed for that feed
- **AND** the failure is surfaced to the user via the status/toast area

## ADDED Requirements

### Requirement: Preview a feed and configure ingestion filters before subscribing

The system SHALL allow a reader to preview a feed in the Add Feed dialog before subscribing. Previewing SHALL display the feed's estimated posting cadence and the categories, authors, URL sections, and media types found in its recent items. The reader SHALL be able to choose include and mute filters across categories, authors, URL sections, media types, and keywords, and SHALL see a live count of how many recent items match versus are filtered out.

#### Scenario: Preview shows cadence and facets from recent items

- **WHEN** the user enters a feed URL in Add Feed and previews it
- **THEN** the dialog displays the feed's posting cadence
- **AND** lists the categories, authors, URL sections, and media types found in its recent items

#### Scenario: Selecting include or mute filters updates the live match count

- **WHEN** the user toggles include or mute filters (by category, author, URL section, media type, or keyword) in the feed preview
- **THEN** the preview immediately updates to show how many recent items match and how many will be filtered out

#### Scenario: Unreachable feed during preview reports error safely

- **WHEN** the user previews a URL that cannot be fetched or parsed
- **THEN** no feed is created and the error is surfaced to the user

### Requirement: Apply feed filter rules to incoming entries without deleting them

When subscribing from a preview with filters or refreshing a feed that has saved filter rules, the system SHALL evaluate each incoming item against the feed's filter rules. Items that do not match SHALL still be persisted in the local library marked as filtered rather than deleted, so they can be inspected later without inflating unread counts or appearing in normal views.

#### Scenario: Subscribing with filters marks non-matching items as filtered

- **WHEN** the user subscribes to a feed with active include or mute rules
- **THEN** the filter rules are persisted on the feed
- **AND** matching items are stored as normal entries while non-matching items are stored as filtered entries

#### Scenario: Refreshing a filtered feed applies its saved rules to new items

- **WHEN** a feed with saved filter rules is refreshed and returns new items
- **THEN** new items matching the rules appear as normal unread entries
- **AND** new items failing the rules are stored as filtered entries without increasing unread counts
