import AxeBuilder from '@axe-core/playwright';
import { Ensure, equals } from '@serenity-js/assertions';
import { Question, Task } from '@serenity-js/core';
import { nativePage } from './library';

/** Every axe violation on screen, one line per element, named by its rule. */
export const AccessibilityViolations = Question.about(
  'the accessibility violations',
  async (actor) => {
    const { violations } = await new AxeBuilder({ page: await nativePage(actor) }).analyze();
    return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}`));
  },
);

/** For a dialog or step the journey moves on from; its last screen is checked anyway. */
export const CheckAccessibility = {
  ofTheScreen: (): Task =>
    Task.where(
      '#actor checks the accessibility of the screen',
      Ensure.that(AccessibilityViolations, equals<string[]>([])),
    ),
};
