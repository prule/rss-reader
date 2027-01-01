## Purpose

Lets a user subscribe to RSS/Atom feeds by URL and keeps each feed's entries current by fetching, parsing, normalizing, and deduplicating items on an ongoing basis.

## Requirements

### Requirement: Add a feed by URL

The system SHALL allow a user to subscribe to a feed by providing its URL, with an optional display title and an optional target folder. When no title is provided, the system SHALL derive one from the feed document, falling back to the feed's host name.

#### Scenario: Subscribe with URL only

- **WHEN** the user submits a feed URL with no title
- **THEN** a new feed node is created at the chosen location (top level if none chosen)
- **AND** its title is taken from the fetched feed's title, or the URL host if the feed provides none

#### Scenario: Subscribe with an explicit title and folder

- **WHEN** the user submits a URL, a title, and selects an existing folder
- **THEN** the feed node is created inside that folder with the given title

#### Scenario: Empty submission is ignored

- **WHEN** the user submits the add-feed form with neither a URL nor a title
- **THEN** no feed is created and the form closes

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

### Requirement: Feed addresses are fetched over https

The system SHALL request every feed and site address over `https`, upgrading an `http` address and completing one that has no scheme, whether it was just typed or saved earlier. The saved address SHALL NOT be changed.

#### Scenario: Saved http feed refreshes

- **WHEN** a feed saved with an `http` address is refreshed
- **THEN** the `https` form of that address is requested

#### Scenario: Address typed without a scheme

- **WHEN** the user adds a feed by typing an address such as `techcrunch.com`
- **THEN** the `https` form of that address is requested

### Requirement: Deduplicate entries across refreshes

The system SHALL identify each item by a stable identity (the item's guid/id, or its link, or a content hash when neither is present) and MUST NOT create duplicate entries for an item already stored for that feed.

#### Scenario: Re-fetch does not duplicate

- **WHEN** a feed is refreshed and returns items already stored
- **THEN** those items do not produce new entries
- **AND** their existing read and bookmark state is preserved

#### Scenario: New items are appended

- **WHEN** a refresh returns items not previously seen for the feed
- **THEN** new unread entries are created for them

### Requirement: Refresh feeds

The system SHALL refresh feeds automatically on a recurring interval and SHALL allow the user to trigger a refresh manually. A refresh failure for one feed MUST NOT prevent other feeds from refreshing.

#### Scenario: Automatic polling

- **WHEN** the app has been open past the refresh interval
- **THEN** subscribed feeds whose last successful fetch was more than 24 hours ago are re-fetched and new entries appear without user action

#### Scenario: One feed failing does not block others

- **WHEN** a refresh is triggered and one feed's fetch fails
- **THEN** the remaining feeds still refresh
- **AND** the failed feed reports its error without discarding its existing entries

### Requirement: Automatic refresh fetches only stale feeds

Automatic refresh SHALL only fetch a feed whose last successful fetch was more than 24 hours ago, or which has never been successfully fetched; feeds fetched within the last 24 hours SHALL be skipped. A manual refresh SHALL fetch all feeds regardless of age. The system SHALL record the time of each feed's last successful fetch and MUST NOT advance it when a fetch fails, so a failed feed remains eligible for the next automatic refresh.

#### Scenario: Fresh feeds are skipped on automatic refresh

- **WHEN** an automatic refresh runs and a feed was successfully fetched within the last 24 hours
- **THEN** that feed is not fetched again

#### Scenario: Manual refresh forces all feeds

- **WHEN** the user triggers a manual refresh
- **THEN** every feed is fetched regardless of when it was last fetched

#### Scenario: A failed fetch stays eligible

- **WHEN** a feed's fetch fails
- **THEN** its last-successful-fetch time is not updated
- **AND** the next automatic refresh still treats it as stale and retries it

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
