import { Ensure, isPresent, not } from '@serenity-js/assertions';
import { Click, Enter, isVisible, Navigate } from '@serenity-js/web';
import { CheckAccessibility } from './screenplay/accessibility';
import { describe, it } from './screenplay/serenity';
import { ReloadLibrary, SeedLibrary, type SeedLibraryData } from './screenplay/library';
import { LibraryView } from './screenplay/views';

const SEED: SeedLibraryData = {
  nodes: [
    { id: 'f_tech', type: 'folder', name: 'Technology', parentId: null, collapsed: false },
    {
      id: 's_pl',
      type: 'feed',
      name: 'Packet Loss Weekly',
      parentId: 'f_tech',
      collapsed: false,
      url: 'u',
    },
  ],
  entries: [
    {
      id: 'e1',
      feedId: 's_pl',
      title: 'Anycast is not a load balancer',
      author: 'noc',
      link: null,
      guid: 'e1',
      publishedAt: Date.now() - 7_200_000,
      snippet: 'Anycast routes to the nearest announcement.',
      body: '<p>Anycast routes to the nearest announcement.</p>',
      read: false,
      marked: false,
    },
  ],
};

describe('Bookmarks', () => {
  it('finds a bookmarked entry by tag and keyword', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with(SEED),
      ReloadLibrary.andWait(),
      Click.on(LibraryView.bookmarkButton('e1')),
      Click.on(LibraryView.bookmarksShortcut()),
      Ensure.that(LibraryView.entry('e1'), isVisible()),
      Click.on(LibraryView.tagChip('Technology')),
      Enter.theValue('anycast').into(LibraryView.bookmarkSearch()),
      Ensure.that(LibraryView.entry('e1'), isPresent()),
      CheckAccessibility.ofTheScreen(),
      Enter.theValue('zzznotfound').into(LibraryView.bookmarkSearch()),
      Ensure.that(LibraryView.entry('e1'), not(isVisible())),
    );
  });
});
