import { Ensure, equals, isPresent } from '@serenity-js/assertions';
import { Click, Navigate, Text } from '@serenity-js/web';
import { describe, it } from './screenplay/serenity';
import { ReloadLibrary, SeedLibrary, type SeedLibraryData } from './screenplay/library';
import { LibraryView } from './screenplay/views';

const SEED: SeedLibraryData = {
  nodes: [
    { id: 's1', type: 'feed', name: 'Longreads', parentId: null, collapsed: false, url: 'u' },
  ],
  entries: [
    {
      id: 'e1',
      feedId: 's1',
      title: 'The mapmakers',
      author: 'H. Marsh',
      link: null,
      guid: 'e1',
      publishedAt: Date.now() - 3_600_000,
      snippet: 'A border that existed only as a compromise.',
      body: '<p>A border that existed only as a compromise.</p>',
      read: false,
      marked: false,
    },
  ],
};

describe('Reading entries', () => {
  it('opens an entry into the reading pane and can mark all read', async ({ actor }) => {
    await actor.attemptsTo(
      // The first visit lets the app create its database; seeding then writes
      // into the stores it made, and the reload reads them back.
      Navigate.to('/'),
      SeedLibrary.with(SEED),
      ReloadLibrary.andWait(),
      Click.on(LibraryView.entry('e1')),
      Ensure.that(Text.of(LibraryView.articleHeading()), equals('The mapmakers')),
      Click.on(LibraryView.markAllReadButton()),
      Ensure.that(LibraryView.entry('e1'), isPresent()),
    );
  });
});
