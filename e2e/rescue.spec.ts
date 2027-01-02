import { Ensure, equals, isPresent, not } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import { Click, isVisible, Navigate } from '@serenity-js/web';
import { CheckAccessibility } from './screenplay/accessibility';
import { describe, it } from './screenplay/serenity';
import {
  LegacyPayload,
  RescueBackup,
  RescueOffer,
  ReloadLibrary,
  SeedLibrary,
  StoredEntries,
} from './screenplay/library';
import { ImportFile, LibraryView, RescueDialog } from './screenplay/views';

// A library exactly as the retired localStorage build left it.
const LEGACY = {
  version: 1,
  nodes: [
    { id: 'f1', type: 'folder', name: 'Technology', parentId: null, collapsed: false },
    {
      id: 's1',
      type: 'feed',
      name: 'Packet Loss Weekly',
      parentId: 'f1',
      collapsed: false,
      url: 'https://packet.example/rss',
    },
  ],
  entries: [
    {
      id: 'e1',
      feedId: 's1',
      title: 'Anycast in practice',
      author: 'R. Mora',
      link: null,
      guid: 'g1',
      publishedAt: Date.now() - 7_200_000,
      snippet: 'How anycast behaves under load.',
      body: '<p>How anycast behaves under load.</p>',
      read: false,
      marked: true,
    },
  ],
};

describe('A library left by the pre-database build', () => {
  it('is offered as a download and restores through the ordinary import', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with({ nodes: [], entries: [] }),
      SeedLibrary.asLegacyPayload(LEGACY),
      ReloadLibrary.andWait(),

      // The offer appears, and the old library is NOT loaded — this is a rescue,
      // not a migration.
      Ensure.that(RescueDialog.offer(), isVisible()),
      Ensure.that(StoredEntries.count(), equals(0)),
      Ensure.that(LibraryView.entry('e1'), not(isPresent())),
      CheckAccessibility.ofTheScreen(),

      // Take the download and hand it back through Import.
      RescueBackup.downloadAndReimport(),
      Click.on(ImportFile.replaceButton()),

      // The library is restored, with its bookmark intact.
      Wait.until(StoredEntries.count(), equals(1)),
      Ensure.that(LibraryView.treeNamed('Packet Loss Weekly'), isVisible()),
      Click.on(LibraryView.bookmarksShortcut()),
      Ensure.that(LibraryView.entry('e1'), isPresent()),

      // And the old key is gone, so nothing is offered a second time.
      Ensure.that(LegacyPayload.isStillStored(), equals(false)),
      ReloadLibrary.andWait(),
      Ensure.that(RescueOffer.isShowing(), equals(false)),
    );
  });

  it('is dropped when the offer is declined, and not offered again', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with({ nodes: [], entries: [] }),
      SeedLibrary.asLegacyPayload(LEGACY),
      ReloadLibrary.andWait(),

      Ensure.that(RescueDialog.offer(), isVisible()),
      Click.on(RescueDialog.discardButton()),

      Ensure.that(RescueOffer.isShowing(), equals(false)),
      Ensure.that(LegacyPayload.isStillStored(), equals(false)),
      Ensure.that(StoredEntries.count(), equals(0)),

      ReloadLibrary.andWait(),
      Ensure.that(RescueOffer.isShowing(), equals(false)),
    );
  });

  it('is not offered when there is nothing left behind', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with({ nodes: [], entries: [] }),
      ReloadLibrary.andWait(),
      Ensure.that(RescueOffer.isShowing(), equals(false)),
      // The app came up normally rather than being blocked by an offer.
      Ensure.that(LibraryView.feedsHeading(), isVisible()),
    );
  });
});
