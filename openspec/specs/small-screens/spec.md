# small-screens Specification

## Purpose

How the app fits a phone-sized screen, and how the reader moves between its parts there.

## Requirements

### Requirement: One pane at a time on a small screen

On a phone-sized screen the system SHALL show one of the feed tree, the entry list and the article at a time, starting with the tree. Choosing a view, folder or feed SHALL show its entries, and opening an entry SHALL show the article. The entry list and the article SHALL each offer a way back, and going back to the entry list SHALL keep its scroll position. On a larger screen all three SHALL stay side by side.

#### Scenario: From feeds to an article and back

- **WHEN** the reader, at 375px wide, chooses a feed, opens an entry, then goes back twice
- **THEN** the app shows the feed's entries, the article, the entries where they were left, and the tree

#### Scenario: Creating a folder from another pane

- **WHEN** the reader creates a folder while the entries or the article are showing
- **THEN** the tree is shown, with the new folder ready to be renamed

#### Scenario: Larger screen

- **WHEN** the screen has room for all three panes
- **THEN** they are side by side, with no back buttons

### Requirement: Nothing off the side of the screen

At 375px wide, every control and all text of the app SHALL be within the screen's width, in every pane and dialog, with no sideways scrolling of the page. Content wider than the screen inside an article, such as a table or code, SHALL scroll within itself.

#### Scenario: Panes and dialogs fit

- **WHEN** any pane or dialog is open at 375px wide
- **THEN** no control or text extends past either side of the screen

#### Scenario: Wide article content

- **WHEN** an article holds a table, code or an unbroken address wider than the screen
- **THEN** the rest of the article stays in place and readable

### Requirement: Articles open at the top

Opening an entry SHALL show the article from its beginning, whatever the previous article's scroll position.

#### Scenario: Second article

- **WHEN** the reader scrolls down one article and opens another
- **THEN** the second one shows from its title
