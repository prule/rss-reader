// Named so because it is not a React hook, which the linter takes `use…` for.
import { expect, useFixtures as withFixtures } from '@serenity-js/playwright-test';
import { AccessibilityViolations } from './accessibility';

/** The test API for every journey: each one ends with an axe check of its last screen. */
const { describe, it, test } = withFixtures<{ accessibleAtTheEnd: void }>({
  accessibleAtTheEnd: [
    async ({ actor }, use) => {
      await use();
      expect(await actor.answer(AccessibilityViolations)).toEqual([]);
    },
    { auto: true },
  ],
});

export { describe, expect, it, test };
