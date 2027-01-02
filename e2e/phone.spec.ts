import { Ensure, equals, isPresent, not } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import { Click, Enter, isVisible, Key, Navigate, Press } from '@serenity-js/web';
import { CheckAccessibility } from './screenplay/accessibility';
import { AppInfo } from './screenplay/appInfo';
import {
  ChooseFileToImport,
  ReloadLibrary,
  SeedLibrary,
  type SeedLibraryData,
} from './screenplay/library';
import {
  CheckTheScreen,
  DoubleTapDeleteOn,
  PhoneView,
  ScrollDown,
  ScrollPosition,
  TapTheRightSideOf,
  VisiblePanes,
} from './screenplay/phone';
import { describe, expect, it, test } from './screenplay/serenity';
import { AddFeedDialog, DeleteFeed, ImportFile, LibraryView } from './screenplay/views';

test.use({ viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true });

const LONG_WORD = 'https://example.com/' + 'unbroken'.repeat(12);

const SEED: SeedLibraryData = {
  nodes: [
    { id: 'f1', type: 'folder', name: 'Technology', parentId: null, collapsed: false },
    {
      id: 's1',
      type: 'feed',
      name: 'Packet Loss Weekly',
      parentId: 'f1',
      collapsed: false,
      url: 'https://x.example/feed',
      fetchedAt: Date.now(),
    },
  ],
  entries: Array.from({ length: 20 }, (_, i) => ({
    id: `e${i}`,
    feedId: 's1',
    title: i === 1 ? LONG_WORD : `Entry number ${i} with a title long enough to wrap`,
    author: 'noc',
    link: 'https://x.example/1',
    guid: `g${i}`,
    publishedAt: Date.now() - i * 3_600_000,
    snippet: LONG_WORD,
    body:
      `<p>${LONG_WORD}</p><pre>${'code '.repeat(60)}</pre>` +
      `<table><tr>${'<td>wide cell</td>'.repeat(12)}</tr></table>` +
      '<p>A paragraph to read.</p>'.repeat(40),
    read: false,
    marked: false,
  })),
};

describe('Reading on a phone', () => {
  it('goes from feeds to an article and back, one pane at a time', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with(SEED),
      ReloadLibrary.andWait(),
      Wait.until(LibraryView.treeNamed('Packet Loss Weekly'), isVisible()),
      Ensure.that(VisiblePanes, equals(['Library'])),
      CheckTheScreen.fits(),
      CheckAccessibility.ofTheScreen(),

      Click.on(LibraryView.treeNamed('Packet Loss Weekly')),
      Wait.until(LibraryView.entry('e1'), isVisible()),
      Ensure.that(VisiblePanes, equals(['Entries'])),
      CheckTheScreen.fits(),
      CheckAccessibility.ofTheScreen(),

      ScrollDown.theEntries(200),
      Click.on(LibraryView.entry('e3')),
      Wait.until(LibraryView.articleHeading(), isVisible()),
      Ensure.that(VisiblePanes, equals(['Article'])),
      CheckTheScreen.fits(),
      CheckAccessibility.ofTheScreen(),
      ScrollDown.theArticle(300),

      Click.on(PhoneView.backToEntries()),
      Ensure.that(VisiblePanes, equals(['Entries'])),
      Ensure.that(ScrollPosition.ofEntries(), equals(200)),

      // The next article starts at its top, not where the last one was left.
      Click.on(LibraryView.entry('e4')),
      Wait.until(LibraryView.articleHeading(), isVisible()),
      Wait.until(ScrollPosition.ofArticle(), equals(0)),

      Click.on(PhoneView.backToEntries()),
      Click.on(PhoneView.backToFeeds()),
    );
    expect(await actor.answer(VisiblePanes)).toEqual(['Library']);
  });

  it('renames and deletes by touch, and never by a stray tap', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      SeedLibrary.with(SEED),
      ReloadLibrary.andWait(),
      Wait.until(LibraryView.treeNamed('Packet Loss Weekly'), isVisible()),

      TapTheRightSideOf('s1'),
      Wait.until(LibraryView.entry('e1'), isVisible()),
      Click.on(PhoneView.backToFeeds()),
      Ensure.that(LibraryView.treeNamed('Packet Loss Weekly'), isVisible()),

      Click.on(PhoneView.renameButton('Packet Loss Weekly')),
      Enter.theValue('Packets').into(LibraryView.renameField()),
      Press.the(Key.Enter),
      Wait.until(LibraryView.treeNamed('Packets'), isVisible()),
      CheckTheScreen.fits(),

      // The question opens where the finger is; a second tap must not answer it.
      DoubleTapDeleteOn('Packets'),
      Ensure.that(LibraryView.treeNamed('Packets'), isPresent()),
      Wait.until(DeleteFeed.dialog(), isVisible()),
      CheckTheScreen.fits(),
      CheckAccessibility.ofTheScreen(),
      Click.on(DeleteFeed.confirmButton()),
      Wait.until(LibraryView.treeNamed('Packets'), not(isPresent())),
    );
    expect(await actor.answer(VisiblePanes)).toEqual(['Library']);
  });

  it('fits its dialogs, and shows the tree for a new folder', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      Click.on(AppInfo.aboutItem()),
      CheckTheScreen.fits(),
      Press.the(Key.Escape),
      Click.on(AppInfo.feedbackItem()),
      CheckTheScreen.fits(),
      Press.the(Key.Escape),
      Click.on(AddFeedDialog.openButton()),
      Ensure.that(AddFeedDialog.urlField(), isVisible()),
      CheckTheScreen.fits(),
      Press.the(Key.Escape),
      ChooseFileToImport.holding(SEED),
      Wait.until(ImportFile.question(), isVisible()),
      CheckTheScreen.fits(),
      Press.the(Key.Escape),

      Click.on(LibraryView.allEntriesShortcut()),
      Ensure.that(VisiblePanes, equals(['Entries'])),
      Click.on(LibraryView.newFolderButton()),
      Wait.until(LibraryView.renameField(), isVisible()),
    );
    expect(await actor.answer(VisiblePanes)).toEqual(['Library']);
  });
});
