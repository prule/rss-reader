// Screenplay tasks, targets, and questions for feed preview and ingestion filtering.
import { Question, Task, Wait } from '@serenity-js/core';
import { isPresent } from '@serenity-js/assertions';
import { By, Click, Enter, PageElement, Text } from '@serenity-js/web';
import { AddFeedDialog, LibraryView } from './views';

const previewButton = PageElement.located(
  By.cssContainingText('button', 'Preview & filter'),
).describedAs('the Preview & filter button');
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

export const PreviewFeed = {
  atUrl: (url: string): Task =>
    Task.where(
      `#actor previews the feed at ${url}`,
      Click.on(AddFeedDialog.openButton()),
      Enter.theValue(url).into(AddFeedDialog.urlField()),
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
    Task.where(
      '#actor subscribes from the feed preview',
      Click.on(AddFeedDialog.subscribeButton()),
    ),
};

export const UnreadBadge = {
  count: (): Question<Promise<number>> =>
    Question.about('the Unread shortcut count', async (actor) => {
      const text = await actor.answer(Text.of(LibraryView.unreadCountBadge()));
      return Number.parseInt(text.trim(), 10);
    }),
};
