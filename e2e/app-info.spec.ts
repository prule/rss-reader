import { Ensure, isPresent, not } from '@serenity-js/assertions';
import { Wait } from '@serenity-js/core';
import {
  Click,
  Enter,
  isActive,
  isVisible,
  Key,
  Navigate,
  Press,
  Text,
  Value,
} from '@serenity-js/web';
import pkg from '../package.json' with { type: 'json' };
import { CheckAccessibility } from './screenplay/accessibility';
import { AppInfo, FeedbackForm } from './screenplay/appInfo';
import { describe, expect, it } from './screenplay/serenity';
import { AddFeedDialog } from './screenplay/views';

describe('About and feedback', () => {
  it('shows the version, and keeps shortcuts from acting behind the dialog', async ({ actor }) => {
    await actor.attemptsTo(Navigate.to('/'), Click.on(AppInfo.aboutItem()));
    expect(await actor.answer(Text.of(AppInfo.aboutDialog()))).toContain(pkg.version);
    await actor.attemptsTo(
      CheckAccessibility.ofTheScreen(),
      Press.the('n'),
      Ensure.that(AddFeedDialog.urlField(), not(isPresent())),
      Press.the(Key.Escape),
      Wait.until(AppInfo.aboutDialog(), not(isVisible())),
      Ensure.that(AppInfo.aboutItem(), isActive()),
      // The same key works again once the dialog is closed.
      Press.the('n'),
      Ensure.that(AddFeedDialog.urlField(), isPresent()),
    );
  });

  it('sends feedback', async ({ actor }) => {
    await actor.attemptsTo(
      FeedbackForm.stubbed({ online: true }),
      Navigate.to('/'),
      Click.on(AppInfo.feedbackItem()),
      Enter.theValue('Love it').into(AppInfo.messageField()),
      Click.on(AppInfo.sendButton()),
      Wait.until(AppInfo.feedbackDialog(), not(isVisible())),
    );
    expect(await actor.answer(FeedbackForm.received())).toEqual(['Love it']);
  });

  it('keeps the text when feedback cannot be sent', async ({ actor }) => {
    await actor.attemptsTo(
      FeedbackForm.stubbed({ online: false }),
      Navigate.to('/'),
      Click.on(AppInfo.feedbackItem()),
      Enter.theValue('Love it').into(AppInfo.messageField()),
      Click.on(AppInfo.sendButton()),
      Wait.until(AppInfo.problem(), isVisible()),
    );
    expect(await actor.answer(Value.of(AppInfo.messageField()))).toBe('Love it');
  });
});
