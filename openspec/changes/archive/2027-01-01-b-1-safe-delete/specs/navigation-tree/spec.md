## ADDED Requirements

### Requirement: Confirm before deleting a feed

The system SHALL ask for confirmation before it deletes a feed. The question SHALL name the feed and state how many of its entries will be deleted, and how many of those are bookmarked when there are any. Nothing SHALL be deleted unless the reader confirms. Deleting a folder loses no entries, so it SHALL NOT ask.

#### Scenario: One click is not enough

- **WHEN** the reader uses a feed's delete action
- **THEN** the system asks for confirmation, and the feed and its entries are still stored

#### Scenario: Bookmarks are mentioned

- **WHEN** the feed has bookmarked entries
- **THEN** the question states how many bookmarked entries will be deleted

#### Scenario: Backing out

- **WHEN** the reader cancels or presses Escape
- **THEN** the feed, its entries and its bookmarks are unchanged

#### Scenario: Deliberate delete

- **WHEN** the reader confirms
- **THEN** the feed and all of its entries are removed
