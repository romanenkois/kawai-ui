// Runs axe against every Storybook story in a real browser, in the light and the dark theme.
// Unlike the axe checks in the unit tests (jsdom, no layout), this sees real rendering, so it
// also checks color contrast. Needs the static Storybook from `npm run build-storybook`;
// `npm run test:a11y` builds it first. Exits 1 on any violation or story that fails to render.
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

import { openStory, readStories, serveStorybook } from './storybook-browser.mjs';

const THEMES = ['light', 'dark'];
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const stories = readStories();
const server = await serveStorybook();
const axeSource = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const failures = [];
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const story of stories) {
    for (const theme of THEMES) {
      const name = `${story.title} / ${story.name} [${theme}]`;
      const problem = await openStory(page, server.origin, story.id, theme);
      if (problem) {
        failures.push(`${name}: ${problem}`);
        continue;
      }
      await page.addScriptTag({ path: axeSource });
      // The a11y addon runs axe on the story too, and axe allows one run at a time: wait our turn.
      const violations = await page.evaluate(async (tags) => {
        for (;;) {
          try {
            const options = { runOnly: { type: 'tag', values: tags } };
            return (await window.axe.run('#storybook-root', options)).violations;
          } catch (error) {
            if (!String(error).includes('already running')) throw error;
            await new Promise((resolve) => setTimeout(resolve, 50));
          }
        }
      }, WCAG_TAGS);
      for (const violation of violations) {
        const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
        failures.push(`${name}: ${violation.id}: ${violation.help} (${targets})`);
      }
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
console.log(`✓ ${stories.length} stories pass axe (WCAG A/AA) in ${THEMES.join(' and ')}.`);
