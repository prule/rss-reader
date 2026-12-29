import { isPresent } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import { By, Navigate, PageElement } from '@serenity-js/web';
import { describe, it } from './screenplay/serenity';

describe('RSS Reader', () => {
  it('renders the app shell', async ({ actor }) => {
    await actor.attemptsTo(
      Navigate.to('/'),
      Wait.until(
        PageElement.located(By.css('.brand')).of(PageElement.located(By.css('.app'))),
        isPresent(),
      ),
    );
  });
});
