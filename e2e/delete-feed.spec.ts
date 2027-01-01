import { Ensure, equals, includes, isPresent, not } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import { Click, Hover, isVisible, Key, Navigate, Press, Text } from '@serenity-js/web';
import { CheckAccessibility } from './screenplay/accessibility';
import { ReloadLibrary, SeedLibrary, type SeedLibraryData } from './screenplay/library';
import { describe, expect, it } from './screenplay/serenity';
import { DeleteFeed, LibraryView } from './screenplay/views';

const SEED: SeedLibraryData = {
  nodes: [
    {
      id: 's1',
      type: 'feed',
      name: 'Packet Loss Weekly',
      parentId: null,
      collapsed: false,
      url: 'https://x.example/feed',
      fetchedAt: Date.now(),
    },
  ],
  entries: ['a', 'b', 'c'].map((id) => ({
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
};

describe('Deleting a feed', () => {
  it('takes a deliberate second step, after saying what will go', async ({ actor }) => {
    const feed = LibraryView.treeNamed('Packet Loss Weekly');
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with(SEED),
      ReloadLibrary.andWait(),
      Hover.over(feed),
      Click.on(DeleteFeed.buttonOn('Packet Loss Weekly')),
      Wait.until(DeleteFeed.dialog(), isVisible()),
      Wait.until(Text.of(DeleteFeed.dialog()), includes('its 3 entries')),
      Ensure.that(Text.of(DeleteFeed.dialog()), includes('1 bookmarked entry')),
      CheckAccessibility.ofTheScreen(),

      // Backing out either way keeps everything.
      Press.the(Key.Escape),
      Wait.until(DeleteFeed.dialog(), not(isPresent())),
      Hover.over(feed),
      Click.on(DeleteFeed.buttonOn('Packet Loss Weekly')),
      Click.on(DeleteFeed.cancelButton()),
      ReloadLibrary.andWait(),
      Wait.until(Text.of(LibraryView.unreadCountBadge()), equals('3')),

      Hover.over(feed),
      Click.on(DeleteFeed.buttonOn('Packet Loss Weekly')),
      Click.on(DeleteFeed.confirmButton()),
      Wait.until(feed, not(isPresent())),
      Wait.until(Text.of(LibraryView.unreadCountBadge()), equals('0')),
    );
    expect(await actor.answer(DeleteFeed.dialog().isPresent())).toBe(false);
  });
});
