// Screenplay tasks, targets, and questions for feed preview and ingestion filtering.
import { Question, Task, Wait } from '@serenity-js/core';
import { isPresent } from '@serenity-js/assertions';
import { By, Click, Enter, PageElement, Text } from '@serenity-js/web';

const addFeedButton = PageElement.located(By.cssContainingText('button', 'Add Feed')).describedAs(
  'the Add Feed button',
);
const urlField = PageElement.located(By.css('input[aria-label="Feed or site URL"]')).describedAs(
  'the URL field',
);
const previewButton = PageElement.located(
  By.cssContainingText('button', 'Preview & filter'),
).describedAs('the Preview & filter button');
const subscribeButton = PageElement.located(
  By.cssContainingText('.dialog button', 'Subscribe'),
).describedAs('the Subscribe button');

export const FeedPreviewDialog = {
  cadenceBadge: () =>
    PageElement.located(By.css('[data-testid="preview-cadence"]')).describedAs(
      'the posting cadence badge',
    ),
  matchSummary: () =>
    PageElement.located(By.css('[data-testid="preview-match-summary"]')).describedAs(
      'the preview match summary',
    ),
  facetChip: (dimension: string, value: string) =>
    PageElement.located(By.css(`button[aria-label*="${dimension} ${value}"]`)).describedAs(
      `the ${dimension} "${value}" chip`,
    ),
};

export const LibraryView = {
  treeNamed: (name: string) =>
    PageElement.located(By.cssContainingText('.tree-name', name)).describedAs(`the "${name}" feed`),
  entryNamed: (title: string) =>
    PageElement.located(By.cssContainingText('.entry-title', title)).describedAs(
      `the "${title}" entry`,
    ),
  filteredTab: (count: number) =>
    PageElement.located(By.cssContainingText('button', `Filtered (${count})`)).describedAs(
      `the Filtered (${count}) tab`,
    ),
  allEntriesShortcut: () =>
    PageElement.located(By.cssContainingText('.side-row', 'All Entries')).describedAs(
      'the All Entries shortcut',
    ),
  unreadCountBadge: () =>
    PageElement.located(By.css('.side-row .count-accent')).describedAs('the Unread count badge'),
  articleHeading: () =>
    PageElement.located(By.css('.article h2')).describedAs('the article heading'),
};

export const PreviewFeed = {
  atUrl: (url: string): Task =>
    Task.where(
      `#actor previews the feed at ${url}`,
      Click.on(addFeedButton),
      Enter.theValue(url).into(urlField),
      Click.on(previewButton),
      Wait.until(FeedPreviewDialog.cadenceBadge(), isPresent()),
    ),
  includeFacet: (dimension: string, value: string): Task =>
    Task.where(
      `#actor includes ${dimension} "${value}"`,
      Click.on(FeedPreviewDialog.facetChip(dimension, value)),
    ),
  muteFacet: (dimension: string, value: string): Task =>
    Task.where(
      `#actor mutes ${dimension} "${value}"`,
      Click.on(FeedPreviewDialog.facetChip(dimension, value)),
      Click.on(FeedPreviewDialog.facetChip(dimension, value)),
    ),
  subscribe: (): Task =>
    Task.where('#actor subscribes from the feed preview', Click.on(subscribeButton)),
};

export const UnreadBadge = {
  count: (): Question<Promise<number>> =>
    Question.about('the Unread shortcut count', async (actor) => {
      const text = await actor.answer(Text.of(LibraryView.unreadCountBadge()));
      return Number.parseInt(text.trim(), 10);
    }),
};
