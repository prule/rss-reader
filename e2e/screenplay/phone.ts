// What only matters on a small touch screen: which pane shows, and whether it fits.
import { Ensure, equals } from '@serenity-js/assertions';
import { Interaction, Question, Task } from '@serenity-js/core';
import { By, PageElement } from '@serenity-js/web';
import { nativePage } from './library';

export const PhoneView = {
  backToEntries: () =>
    PageElement.located(By.css('button[aria-label="Back to entries"]')).describedAs(
      'the button back to the entries',
    ),
  backToFeeds: () =>
    PageElement.located(By.css('button[aria-label="Back to feeds"]')).describedAs(
      'the button back to the feeds',
    ),
  renameButton: (name: string) =>
    PageElement.located(By.css(`button[aria-label="Rename ${name}"]`)).describedAs(
      `the Rename button on ${name}`,
    ),
};

/** Every visible control or piece of text that sticks out past either side of the screen. */
const OffTheSide = Question.about('what is off the side of the screen', async (actor) =>
  (await nativePage(actor)).evaluate(() => {
    const out = [...document.querySelectorAll<HTMLElement>('body *')].filter((el) => {
      const holdsSomething =
        el.matches('button, input, select, textarea, a') ||
        [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
      if (!holdsSomething || !el.checkVisibility({ visibilityProperty: true })) return false;
      // Article content that is too wide scrolls inside its own box.
      if (el.closest('pre, table')) return false;
      const { left, right, width } = el.getBoundingClientRect();
      return width > 0 && (left < 0 || right > window.innerWidth + 0.5);
    });
    const page = document.documentElement;
    const names = out.map((el) => (el.textContent || el.getAttribute('aria-label') || '').trim());
    return page.scrollWidth > page.clientWidth ? [...names, 'the page itself'] : names;
  }),
);

export const CheckTheScreen = {
  fits: (): Task =>
    Task.where(
      '#actor checks that everything fits the width of the screen',
      Ensure.that(OffTheSide, equals<string[]>([])),
    ),
};

/** The names of the panes on screen, from left to right. */
export const VisiblePanes = Question.about('the panes on screen', async (actor) =>
  (await nativePage(actor)).evaluate(() =>
    [...document.querySelectorAll('main > [aria-label]')]
      .filter((el) => el.checkVisibility({ visibilityProperty: true }))
      .filter((el) => {
        const { left, width } = el.getBoundingClientRect();
        return width > 0 && left < window.innerWidth;
      })
      .map((el) => el.getAttribute('aria-label') ?? ''),
  ),
);

const entryScroller = '.list-scroll';

export const ScrollPosition = {
  ofEntries: () => scrollOf(entryScroller, 'the entry list'),
  ofArticle: () => scrollOf('.article-scroll', 'the article'),
};

function scrollOf(selector: string, name: string) {
  return Question.about(`how far ${name} is scrolled`, async (actor) =>
    (await nativePage(actor)).locator(selector).evaluate((el) => Math.round(el.scrollTop)),
  );
}

export const ScrollDown = {
  theEntries: (px: number) => scrollTo(entryScroller, 'the entry list', px),
  theArticle: (px: number) => scrollTo('.article-scroll', 'the article', px),
};

function scrollTo(selector: string, name: string, px: number) {
  return Interaction.where(`#actor scrolls ${name} down ${px}px`, async (actor) => {
    const page = await nativePage(actor);
    await page.locator(selector).evaluate((el, top) => (el.scrollTop = top), px);
  });
}

/** A tap where a mouse user would find Delete, on a row that is not selected. */
export const TapTheRightSideOf = (nodeId: string) =>
  Interaction.where(`#actor taps the right side of the row ${nodeId}`, async (actor) => {
    const row = (await nativePage(actor)).locator(`[data-testid="node-${nodeId}"]`);
    const box = await row.boundingBox();
    if (!box) throw new Error(`the row ${nodeId} is not on screen`);
    // Every spot a hidden button could be under, short of the row's end.
    await row.tap({ position: { x: box.width - 34, y: box.height / 2 } });
  });

/** Two quick taps on one spot of the screen: the second lands on whatever the first opened. */
export const DoubleTapDeleteOn = (name: string) =>
  Interaction.where(`#actor double-taps Delete on ${name}`, async (actor) => {
    const page = await nativePage(actor);
    const box = await page.locator(`button[aria-label="Delete ${name}"]`).boundingBox();
    if (!box) throw new Error(`Delete on ${name} is not on screen`);
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
  });
