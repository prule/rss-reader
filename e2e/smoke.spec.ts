import { isPresent } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import { Navigate } from '@serenity-js/web';
import { describe, it } from './screenplay/serenity';
import { LibraryView } from './screenplay/views';

describe('RSS Reader', () => {
  it('renders the app shell', async ({ actor }) => {
    await actor.attemptsTo(Navigate.to('/'), Wait.until(LibraryView.brand(), isPresent()));
  });
});
