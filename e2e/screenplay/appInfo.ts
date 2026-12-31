// The About and feedback dialogs, and the Google Form behind the second one.
import { Interaction, Question } from '@serenity-js/core';
import { By, PageElement } from '@serenity-js/web';
import { nativePage } from './library';

export const AppInfo = {
  aboutItem: () =>
    PageElement.located(By.cssContainingText('.status button', 'About')).describedAs(
      'the About item',
    ),
  feedbackItem: () =>
    PageElement.located(By.cssContainingText('.status button', 'Send feedback')).describedAs(
      'the Send feedback item',
    ),
  aboutDialog: () =>
    PageElement.located(By.css('dialog[aria-label="About RSS Reader"]')).describedAs(
      'the About dialog',
    ),
  feedbackDialog: () =>
    PageElement.located(By.css('dialog[aria-label="Send feedback"]')).describedAs(
      'the feedback form',
    ),
  messageField: () =>
    PageElement.located(By.css('textarea[name="message"]')).describedAs('the message field'),
  sendButton: () =>
    PageElement.located(By.cssContainingText('dialog[open] button', 'Send')).describedAs(
      'the Send button',
    ),
  problem: () =>
    PageElement.located(By.css('dialog[open] [role="alert"]')).describedAs('the form error'),
};

const received: string[] = [];

/** Stands in for the Google Form on the actor's own page, so no test ever sends to it. */
export const FeedbackForm = {
  stubbed: ({ online }: { online: boolean }): Interaction =>
    Interaction.where(`#actor uses a stand-in feedback form`, async (actor) => {
      received.length = 0;
      const page = await nativePage(actor);
      await page.route('https://docs.google.com/**', async (route) => {
        if (!online) return route.abort('internetdisconnected');
        const fields = new URLSearchParams(route.request().postData() ?? '');
        received.push(fields.get('entry.1447915239') ?? '');
        return route.fulfill({ status: 200, body: '' });
      });
    }),
  received: () => Question.about('the feedback received', () => received),
};
