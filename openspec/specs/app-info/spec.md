## Purpose

What the app tells the reader about itself, and how the reader reaches the developer.

## Requirements

### Requirement: About item

The app SHALL offer an About item that shows the version and the build it was made from, and links to the public source repository. Both values SHALL come from the build.

#### Scenario: Reader checks which version they run

- **WHEN** the reader opens About
- **THEN** the version and the build are shown, with a link to the source repository

#### Scenario: Keyboard shortcuts pause behind the dialog

- **WHEN** About or the feedback form is open and the reader presses a shortcut key
- **THEN** nothing changes behind it
- **AND** pressing `Escape` closes it and returns focus to the item that opened it

### Requirement: Send feedback from the app

Beside the About item, the app SHALL offer a form that sends the developer a message and, if the reader gives one, an email address. It SHALL also send the app's name, version and build, and nothing else. The form SHALL say where the message goes, and nothing SHALL be sent until the reader presses Send.

#### Scenario: Reader sends feedback

- **WHEN** the reader writes a message and presses Send
- **THEN** the message is sent with the app's name, version and build
- **AND** the form closes and the app says it was sent

#### Scenario: Email is optional

- **WHEN** the reader leaves the email empty
- **THEN** the feedback is sent without one

#### Scenario: Empty message

- **WHEN** the reader presses Send with an empty or blank message
- **THEN** nothing is sent and the form asks for a message

#### Scenario: Feedback cannot be sent

- **WHEN** sending fails, for example offline
- **THEN** the form says so, stays open and keeps the reader's text
