## ADDED Requirements

### Requirement: View filtered entries for a feed

Filtered entries SHALL be excluded from All Entries, Unread, folder views, normal feed views, and unread counts. When a feed has filtered entries, the reader SHALL be able to switch to a Filtered view for that feed to inspect, open, mark read, or bookmark those filtered entries.

#### Scenario: Filtered entries are excluded from normal views and unread counts

- **WHEN** a feed contains entries marked as filtered
- **THEN** those entries do not appear in All Entries, Unread, parent folder views, or the feed's normal entry list
- **AND** they do not contribute to unread counts

#### Scenario: Reader inspects filtered entries for a feed

- **WHEN** the user selects a feed that has filtered entries and switches to its Filtered view
- **THEN** the entry list shows only that feed's filtered entries
- **AND** selecting a filtered entry opens it in the article pane
