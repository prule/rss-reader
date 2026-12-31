import { Ensure, equals, includes, isPresent } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import { Click, ExecuteScript, isVisible, Navigate, Text } from '@serenity-js/web';
import { describe, it } from './screenplay/serenity';
import { ReloadLibrary, SeedLibrary, type SeedLibraryData } from './screenplay/library';
import { LibraryView } from './screenplay/views';

const SEED: SeedLibraryData = {
  nodes: [
    {
      id: 's1',
      type: 'feed',
      name: 'Longreads',
      parentId: null,
      collapsed: false,
      url: 'https://x/feed',
    },
  ],
  entries: [
    {
      id: 'e1',
      feedId: 's1',
      title: 'Stored offline',
      author: 'A',
      link: null,
      guid: 'e1',
      publishedAt: Date.now() - 3_600_000,
      snippet: 'This entry lives on this device.',
      body: '<p>This entry lives on this device.</p>',
      read: false,
      marked: false,
    },
  ],
};

describe('Offline behaviour', () => {
  it('keeps stored entries readable and bookmarkable, and degrades refresh gracefully', async ({
    actor,
  }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with(SEED),
      ReloadLibrary.andWait(),
      // Re-install the offline fetch shim after reload.
      ExecuteScript.sync(`window.fetch = () => Promise.reject(new Error('offline'));`),

      // Stored content is readable with no network.
      Wait.until(LibraryView.entry('e1'), isVisible()),
      Click.on(LibraryView.entry('e1')),
      Ensure.that(Text.of(LibraryView.articleHeading()), equals('Stored offline')),

      // Bookmarking works offline and shows in the Bookmarks view.
      Click.on(LibraryView.bookmarkButton('e1')),
      Click.on(LibraryView.bookmarksShortcut()),
      Ensure.that(LibraryView.entry('e1'), isPresent()),

      // A refresh with no network reports it could not fetch, but keeps entries.
      // The status bar renders uppercased via CSS, so match the visible casing.
      Click.on(LibraryView.refreshButton()),
      Ensure.that(Text.of(LibraryView.statusToast()), includes('FAILING')),
      Ensure.that(LibraryView.entry('e1'), isPresent()),
    );
  });
});
