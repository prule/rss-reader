import { Ensure, equals, includes, isPresent, not } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import { Click, isVisible, Key, Navigate, Press, Text } from '@serenity-js/web';
import { CheckAccessibility } from './screenplay/accessibility';
import {
  ChooseFileToImport,
  ReloadLibrary,
  SeedLibrary,
  StoredEntries,
  type SeedLibraryData,
} from './screenplay/library';
import { describe, expect, it } from './screenplay/serenity';
import { ImportFile, LibraryView } from './screenplay/views';

const library = (feed: string, ids: string[]): SeedLibraryData => ({
  nodes: [
    {
      id: 's1',
      type: 'feed',
      name: feed,
      parentId: null,
      collapsed: false,
      url: 'https://x.example/feed',
      fetchedAt: Date.now(),
    },
  ],
  entries: ids.map((id) => ({
    id,
    feedId: 's1',
    title: `Entry ${id}`,
    author: 'noc',
    link: `https://x.example/${id}`,
    guid: id,
    publishedAt: Date.now(),
    snippet: 'snippet',
    body: '<p>body</p>',
    read: false,
    marked: id === 'a',
  })),
});

const STORED = library('Packet Loss Weekly', ['a', 'b', 'c']);
const BACKUP = library('Longreads', ['x']);

describe('Importing a file', () => {
  it('replaces the library only after the reader agrees', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with(STORED),
      ReloadLibrary.andWait(),

      ChooseFileToImport.holding(BACKUP),
      Wait.until(ImportFile.question(), isVisible()),
      Wait.until(Text.of(ImportFile.question()), includes('1 feed and 3 entries')),
      Ensure.that(Text.of(ImportFile.question()), includes('1 bookmarked entry')),
      CheckAccessibility.ofTheScreen(),

      // Backing out either way keeps everything.
      Press.the(Key.Escape),
      Wait.until(ImportFile.question(), not(isPresent())),
      ChooseFileToImport.holding(BACKUP),
      Click.on(ImportFile.cancelButton()),
      ReloadLibrary.andWait(),
      Ensure.that(StoredEntries.count(), equals(3)),
      Ensure.that(LibraryView.treeNamed('Packet Loss Weekly'), isVisible()),

      ChooseFileToImport.holding(BACKUP),
      Click.on(ImportFile.replaceButton()),
      Wait.until(LibraryView.treeNamed('Longreads'), isVisible()),
      ReloadLibrary.andWait(),
      Ensure.that(LibraryView.treeNamed('Longreads'), isVisible()),
    );
    expect(await actor.answer(StoredEntries.count())).toBe(1);
  });

  it('refuses a damaged file, with the reason', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with(STORED),
      ReloadLibrary.andWait(),

      ChooseFileToImport.holding({ nodes: BACKUP.nodes, entries: [{ id: 'x' }] }),
      Wait.until(ImportFile.refusal(), isVisible()),
      Ensure.that(Text.of(ImportFile.refusal()), includes('Entry 1 has no valid')),
      CheckAccessibility.ofTheScreen(),
      Click.on(ImportFile.closeButton()),
      Wait.until(ImportFile.refusal(), not(isPresent())),
    );
    expect(await actor.answer(StoredEntries.count())).toBe(3);
  });
});
