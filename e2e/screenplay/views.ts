// Where things are on screen. Specs name these; only this folder knows the markup.
import { By, PageElement } from '@serenity-js/web';

export const LibraryView = {
  brand: () => PageElement.located(By.css('.app .brand')).describedAs('the app name'),
  newFolderButton: () =>
    PageElement.located(By.cssContainingText('button', 'New Folder')).describedAs(
      'the New Folder button',
    ),
  refreshButton: () =>
    PageElement.located(By.cssContainingText('button', 'Refresh')).describedAs(
      'the Refresh button',
    ),
  statusToast: () => PageElement.located(By.css('.toast')).describedAs('the status toast'),
  allEntriesShortcut: () =>
    PageElement.located(By.cssContainingText('.side-row', 'All Entries')).describedAs(
      'the All Entries shortcut',
    ),
  unreadShortcut: () =>
    PageElement.located(By.cssContainingText('.side-row', 'Unread')).describedAs(
      'the Unread shortcut',
    ),
  bookmarksShortcut: () =>
    PageElement.located(By.cssContainingText('.side-row', 'Bookmarks')).describedAs(
      'the Bookmarks shortcut',
    ),
  unreadCountBadge: () =>
    PageElement.located(By.css('.side-row .count-accent')).describedAs('the Unread count badge'),
  feedsHeading: () =>
    PageElement.located(By.cssContainingText('.side-heading', 'Feeds')).describedAs(
      'the Feeds heading',
    ),
  treeNamed: (name: string) =>
    PageElement.located(By.cssContainingText('.tree-name', name)).describedAs(
      `"${name}" in the tree`,
    ),
  renameField: () =>
    PageElement.located(By.css('input[aria-label="Rename"]')).describedAs(
      'the inline rename field',
    ),
  entryCount: () => PageElement.located(By.css('.list-subtitle')).describedAs('the entry count'),
  markAllReadButton: () =>
    PageElement.located(By.cssContainingText('button', 'Mark all read')).describedAs(
      'the Mark all read button',
    ),
  bookmarkSearch: () =>
    PageElement.located(By.css('input[aria-label="Search bookmarks"]')).describedAs(
      'the bookmark search field',
    ),
  tagChip: (tag: string) =>
    PageElement.located(By.cssContainingText('.chip', tag)).describedAs(`the ${tag} tag chip`),
  filteredTab: (count: number) =>
    PageElement.located(By.cssContainingText('button', `Filtered (${count})`)).describedAs(
      `the Filtered (${count}) tab`,
    ),
  entry: (id: string) =>
    PageElement.located(By.css(`[data-testid="entry-${id}"]`)).describedAs(`the entry ${id}`),
  entryNamed: (title: string) =>
    PageElement.located(By.cssContainingText('.entry-title', title)).describedAs(
      `the "${title}" entry`,
    ),
  bookmarkButton: (id: string) =>
    PageElement.located(
      By.css(`[data-testid="entry-${id}"] button[aria-label^="Bookmark"]`),
    ).describedAs(`the bookmark button on ${id}`),
  listEnd: () =>
    PageElement.located(By.css('[data-testid="list-end"]')).describedAs('the end-of-list marker'),
  articleHeading: () =>
    PageElement.located(By.css('.article h2')).describedAs('the article heading'),
};

export const AddFeedDialog = {
  openButton: () =>
    PageElement.located(By.cssContainingText('button', 'Add Feed')).describedAs(
      'the Add Feed button',
    ),
  urlField: () =>
    PageElement.located(By.css('input[aria-label="Feed or site URL"]')).describedAs(
      'the URL field',
    ),
  subscribeButton: () =>
    PageElement.located(By.cssContainingText('.dialog button', 'Subscribe')).describedAs(
      'the Subscribe button',
    ),
  feedsFound: () =>
    PageElement.located(By.cssContainingText('h2', 'Feeds found')).describedAs(
      'the discovery heading',
    ),
  candidate: (title: string) =>
    PageElement.located(By.css(`input[aria-label="${title}"]`)).describedAs(
      `the ${title} checkbox`,
    ),
  addSelectedButton: () =>
    PageElement.located(By.cssContainingText('button', 'Add selected')).describedAs(
      'the Add selected button',
    ),
  noFeedsFound: () =>
    PageElement.located(By.cssContainingText('h2', 'No feeds found')).describedAs(
      'the no-feeds heading',
    ),
  addAnywayButton: () =>
    PageElement.located(By.cssContainingText('button', 'Add URL anyway')).describedAs(
      'the add-anyway button',
    ),
};

export const RescueDialog = {
  offer: () =>
    PageElement.located(By.css('[role="dialog"][aria-label="Old library found"]')).describedAs(
      'the rescue offer',
    ),
  discardButton: () =>
    PageElement.located(By.cssContainingText('button', 'Discard')).describedAs(
      'the Discard button',
    ),
};

export const DeleteFeed = {
  buttonOn: (name: string) =>
    PageElement.located(By.css(`button[aria-label="Delete ${name}"]`)).describedAs(
      `the Delete button on ${name}`,
    ),
  dialog: () =>
    PageElement.located(By.css('dialog[aria-label="Delete this feed?"]')).describedAs(
      'the question before deleting a feed',
    ),
  cancelButton: () =>
    PageElement.located(By.cssContainingText('dialog[open] button', 'Cancel')).describedAs(
      'the Cancel button',
    ),
  confirmButton: () =>
    PageElement.located(By.cssContainingText('dialog[open] button', 'Delete feed')).describedAs(
      'the Delete feed button',
    ),
};

export const ImportFile = {
  question: () =>
    PageElement.located(By.css('dialog[aria-label="Replace your library?"]')).describedAs(
      'the question before an import',
    ),
  refusal: () =>
    PageElement.located(By.css('dialog[aria-label="This file can’t be imported"]')).describedAs(
      'the reason a file was refused',
    ),
  cancelButton: () =>
    PageElement.located(By.cssContainingText('dialog[open] button', 'Cancel')).describedAs(
      'the Cancel button',
    ),
  replaceButton: () =>
    PageElement.located(By.cssContainingText('dialog[open] button', 'Replace library')).describedAs(
      'the Replace library button',
    ),
  closeButton: () =>
    PageElement.located(By.cssContainingText('dialog[open] button', 'Close')).describedAs(
      'the Close button',
    ),
};
