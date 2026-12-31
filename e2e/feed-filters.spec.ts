import { Ensure, includes, isPresent, matches, not } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import { Click, Navigate, Text } from '@serenity-js/web';
import type { Route, Request } from '@playwright/test';
import { CheckAccessibility } from './screenplay/accessibility';
import { describe, expect, it, test } from './screenplay/serenity';
import { ReloadLibrary } from './screenplay/library';
import { FeedPreviewDialog, PreviewFeed, UnreadBadge } from './screenplay/feedFilters';
import { LibraryView } from './screenplay/views';

test.use({ serviceWorkers: 'block' });

const NOISY_RSS = `<?xml version="1.0"?>
<rss version="2.0">
  <channel>
    <title>Noisy Tech Daily</title>
    <item>
      <title>Deep dive into storage engines</title>
      <link>https://noisy.example/engineering/storage</link>
      <guid>eng-1</guid>
      <author>Alice</author>
      <category>Engineering</category>
      <pubDate>Wed, 10 Sep 2025 12:00:00 GMT</pubDate>
      <description><![CDATA[<p>Storage engines explained.</p>]]></description>
    </item>
    <item>
      <title>Sponsored: Buy Cloud Widget</title>
      <link>https://noisy.example/sponsored/widget</link>
      <guid>spon-1</guid>
      <author>Promo Team</author>
      <category>Sponsored</category>
      <pubDate>Tue, 09 Sep 2025 12:00:00 GMT</pubDate>
      <description><![CDATA[<p>Sponsored content.</p>]]></description>
    </item>
    <item>
      <title>Weekly Tech Podcast Ep 42</title>
      <link>https://noisy.example/podcast/ep-42</link>
      <guid>pod-1</guid>
      <author>Bob</author>
      <category>Engineering</category>
      <enclosure url="https://noisy.example/ep42.mp3" type="audio/mpeg" length="1024"/>
      <pubDate>Mon, 08 Sep 2025 12:00:00 GMT</pubDate>
      <description><![CDATA[<p>Listen to episode 42.</p>]]></description>
    </item>
  </channel>
</rss>`;

const relayStub = async (route: Route, request: Request): Promise<void> => {
  const u = new URL(request.url());
  if (u.searchParams.get('url')) {
    await route.fulfill({
      status: 200,
      contentType: 'application/rss+xml',
      body: NOISY_RSS,
    });
    return;
  }
  await route.continue();
};

describe('Filtering noisy feeds on ingestion', () => {
  it('previews cadence and facets, applies include and mute rules on subscribe, excludes filtered items from unread counts, and preserves them in the Filtered view across reload', async ({
    actor,
    page,
  }) => {
    await page.route(/\?url=/, relayStub);
    await actor.attemptsTo(
      Navigate.to('/'),
      PreviewFeed.atUrl('https://noisy.example/feed.xml'),
      Ensure.that(Text.of(FeedPreviewDialog.cadenceBadge()), matches(/3 recent items/i)),
      Ensure.that(Text.of(FeedPreviewDialog.matchSummary()), includes('Matching 3 of 3')),

      // Include Engineering (2 of 3 match: storage engines + podcast).
      PreviewFeed.includeFacet('Categories', 'Engineering'),
      Ensure.that(Text.of(FeedPreviewDialog.matchSummary()), includes('Matching 2 of 3')),

      // Mute audio media type (1 of 3 matches: only storage engines).
      PreviewFeed.muteFacet('Media types', 'audio'),
      Ensure.that(Text.of(FeedPreviewDialog.matchSummary()), includes('Matching 1 of 3')),
      Ensure.that(Text.of(FeedPreviewDialog.matchSummary()), matches(/2 filtered/i)),
      CheckAccessibility.ofTheScreen(),

      PreviewFeed.subscribe(),
      Wait.until(LibraryView.treeNamed('Noisy Tech Daily'), isPresent()),
      Wait.until(LibraryView.entryNamed('Deep dive into storage engines'), isPresent()),
      Ensure.that(LibraryView.entryNamed('Sponsored: Buy Cloud Widget'), not(isPresent())),
      Ensure.that(LibraryView.entryNamed('Weekly Tech Podcast Ep 42'), not(isPresent())),
    );

    // Unread count reflects only the 1 unfiltered entry, not the 2 filtered ones.
    expect(await actor.answer(UnreadBadge.count())).toBe(1);

    await actor.attemptsTo(
      // All Entries also excludes filtered items.
      Click.on(LibraryView.allEntriesShortcut()),
      Wait.until(LibraryView.entryNamed('Deep dive into storage engines'), isPresent()),
      Ensure.that(LibraryView.entryNamed('Sponsored: Buy Cloud Widget'), not(isPresent())),

      // Filtered items are not deleted and can be viewed in the feed's Filtered tab.
      Click.on(LibraryView.treeNamed('Noisy Tech Daily')),
      Wait.until(LibraryView.filteredTab(2), isPresent()),
      Click.on(LibraryView.filteredTab(2)),
      Wait.until(LibraryView.entryNamed('Weekly Tech Podcast Ep 42'), isPresent()),
      Ensure.that(LibraryView.entryNamed('Sponsored: Buy Cloud Widget'), isPresent()),
      Ensure.that(LibraryView.entryNamed('Deep dive into storage engines'), not(isPresent())),

      // Opening a filtered entry displays it in the article pane.
      Click.on(LibraryView.entryNamed('Weekly Tech Podcast Ep 42')),
      Wait.until(LibraryView.articleHeading(), isPresent()),
      Ensure.that(Text.of(LibraryView.articleHeading()), includes('Weekly Tech Podcast Ep 42')),

      // Reload and verify filtered state persists.
      ReloadLibrary.andWait(),
      Click.on(LibraryView.treeNamed('Noisy Tech Daily')),
      Wait.until(LibraryView.entryNamed('Deep dive into storage engines'), isPresent()),
      Ensure.that(LibraryView.filteredTab(2), isPresent()),
    );
  });
});
