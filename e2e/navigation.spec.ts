import { Ensure, isPresent } from '@serenity-js/assertions';
import { Click, Enter, Navigate, Press } from '@serenity-js/web';
import { Key } from '@serenity-js/web';
import { describe, it } from './screenplay/serenity';
import { LibraryView } from './screenplay/views';

describe('Navigation tree', () => {
  it('lets a reader create and name a folder', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      Click.on(LibraryView.newFolderButton()),
      Enter.theValue('Reading List').into(LibraryView.renameField()),
      Press.the(Key.Enter).in(LibraryView.renameField()),
      Ensure.that(LibraryView.treeNamed('Reading List'), isPresent()),
    );
  });
});
