// Runs axe against every Storybook story in a real browser, in the light and the dark theme.
// Unlike the axe checks in the unit tests (jsdom, no layout), this sees real rendering, so it
// also checks color contrast. It also fails a story that logs a console error or throws: an
// error in change detection (a story arg overwriting a component member, say) can leave the first
// render looking fine while every later update is lost. Needs the static Storybook from
// `npm run build-storybook`; `npm run test:a11y` builds it first. Exits 1 on any violation, error
// or story that fails to render.
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

import { openStory, readStories, serveStorybook } from './storybook-browser.mjs';

const THEMES = ['light', 'dark'];
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** One failure per distinct error a story logged or threw. */
function consoleFailures(name, errors) {
  return [...new Set(errors)].map((error) => `${name}: console error: ${error}`);
}

const stories = readStories();
const server = await serveStorybook();
const axeSource = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const failures = [];
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  // What the open story logged or threw, cleared before each one.
  let errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().split('\n')[0]);
  });
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));
  for (const story of stories) {
    for (const theme of THEMES) {
      const name = `${story.title} / ${story.name} [${theme}]`;
      errors = [];
      const problem = await openStory(page, server.origin, story.id, theme);
      if (problem) {
        failures.push(`${name}: ${problem}`, ...consoleFailures(name, errors));
        continue;
      }
      await page.addScriptTag({ path: axeSource });
      // The a11y addon runs axe on the story too, and axe allows one run at a time: wait our turn.
      // A story tagged `small-targets` shows a size that may be under the 24px pointer target
      // on purpose (`sm`), so axe's `target-size` rule is off for it alone.
      const smallTargets = (story.tags ?? []).includes('small-targets');
      const violations = await page.evaluate(
        async ({ tags, smallTargets }) => {
          for (;;) {
            try {
              const options = {
                runOnly: { type: 'tag', values: tags },
                ...(smallTargets && { rules: { 'target-size': { enabled: false } } }),
              };
              return (await window.axe.run('#storybook-root', options)).violations;
            } catch (error) {
              if (!String(error).includes('already running')) throw error;
              await new Promise((resolve) => setTimeout(resolve, 50));
            }
          }
        },
        { tags: WCAG_TAGS, smallTargets },
      );
      for (const violation of violations) {
        const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
        failures.push(`${name}: ${violation.id}: ${violation.help} (${targets})`);
      }
      failures.push(...consoleFailures(name, errors));
    }
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) {
  console.error(failures.map((failure) => `✗ ${failure}`).join('\n'));
  process.exit(1);
}
console.log(
  `✓ ${stories.length} stories pass axe (WCAG A/AA) with no console errors in ${THEMES.join(' and ')}.`,
);
