// Runs axe against every Storybook story in a real browser, in the light and the dark theme.
// Unlike the axe checks in the unit tests (jsdom, no layout), this sees real rendering, so it
// also checks color contrast. It also fails a story that logs a console error or throws: an
// error in change detection (a story arg overwriting a component member, say) can leave the first
// render looking fine while every later update is lost. Needs the static Storybook from
// `npm run build-storybook`; `npm run test:a11y` builds it first. Exits 1 on any violation, error
// or story that fails to render.
//
// Several pages check stories at once, each in one theme for its whole life and with its own error
// list, so an error is reported for the story that logged it. A page loads the preview and axe
// once, then switches from story to story inside it, as the Storybook UI does: a reload per story
// cost most of the time. `--pages <n>` sets how many pages in all (default: 1.5 per CPU core, up
// to 8), rounded to the nearest even number, since each theme gets the same number of pages and
// at least one (`--pages 3` runs 4); failures are listed in story order whatever the number.
//
// Stories tagged `modes` (one or two per component) are checked again in two modes: right to left
// (`dir="rtl"` on `<html>`), in both themes, and with forced colors (Windows High Contrast), in the
// light theme only, since forced colors replace the theme's colors. Same checks: axe and errors.
//
// Then every docs page (a component's autodocs, all its stories on one page) is opened once, in
// the light theme and a fresh page each: it fails when it doesn't render its stories, stops
// answering, or logs a console error. Stories pass alone while their docs page can still break,
// e.g. a doc comment whose raw `<html>` Markdown turns into an element that hangs React.
import { createRequire } from 'node:module';
import { availableParallelism } from 'node:os';
import { chromium } from 'playwright';

import {
  openStory,
  readDocs,
  readStories,
  serveStorybook,
  switchStory,
} from './storybook-browser.mjs';

const THEMES = ['light', 'dark'];
/** The extra modes of a story tagged `modes`, and the themes each runs in. */
const MODES = [
  { name: 'rtl', themes: ['light', 'dark'] },
  { name: 'forced-colors', themes: ['light'] },
];
const MODES_TAG = 'modes';
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
/**
 * Pages spend much of their time waiting for a render, so more pages than cores still help:
 * measured on 6 cores, 4 pages took 23 s, 8 took 14 s, 12 no less, 16 longer.
 */
const PAGES_PER_CORE = 1.5;
const MAX_DEFAULT_PAGES = 8;
/** How often progress is printed, in checked stories. */
const PROGRESS_EVERY = 50;
/** How long a docs page may take to render its first story. */
const DOCS_RENDER_TIMEOUT = 30000;
/** How long a docs page waits after rendering before it is asked to answer, so a late hang shows. */
const DOCS_SETTLE = 1500;
/** How long a rendered docs page may take to answer; one that doesn't is stuck. */
const DOCS_ANSWER_TIMEOUT = 5000;

/** `--pages <n>`, else PAGES_PER_CORE pages per CPU core, up to MAX_DEFAULT_PAGES. */
function pageCount() {
  const index = process.argv.indexOf('--pages');
  const asked = index === -1 ? NaN : Number(process.argv[index + 1]);
  if (Number.isInteger(asked) && asked > 0) {
    return asked;
  }
  return Math.min(MAX_DEFAULT_PAGES, Math.ceil(availableParallelism() * PAGES_PER_CORE));
}

/** One failure per distinct error a story logged or threw. */
function consoleFailures(params) {
  const { name, errors } = params;
  return [...new Set(errors)].map((error) => `${name}: console error: ${error}`);
}

/**
 * Shows one story on `page` and returns its failures: the first one a page checks (or the first
 * after a problem) loads the preview in the page's theme, the others switch to it. After any
 * problem the page loads afresh, since its preview may be stuck or still rendering the story.
 */
async function checkStory(params) {
  const { worker, story, theme, mode } = params;
  const name = `${story.title} / ${story.name} [${mode ? `${theme}, ${mode}` : theme}]`;

  worker.errors.length = 0;
  let failures;
  try {
    failures = await runAxe({ ...params, name: name });
  } catch (error) {
    failures = [`${name}: ${String(error).split('\n')[0]}`];
  }
  return [...failures, ...consoleFailures({ name: name, errors: worker.errors })];
}

/**
 * The part of `checkStory()` that can throw: shows the story, adds axe to a freshly loaded
 * preview and runs it. Resolves to the story's axe failures, or to why it couldn't be checked.
 */
async function runAxe(params) {
  const { worker, origin, axeSource, story, theme, mode, name } = params;
  const { page } = worker;

  // A story in another mode than the page's loads the preview afresh in that mode.
  if (worker.mode !== mode) {
    await page.emulateMedia({ forcedColors: mode === 'forced-colors' ? 'active' : 'none' });
    worker.mode = mode;
    worker.loaded = false;
  }
  const wasLoaded = worker.loaded;
  // Until the story is checked, the page counts as not loaded: a problem or a throw on the way
  // leaves the next story to load the preview afresh.
  worker.loaded = false;
  const problem = wasLoaded
    ? await switchStory(page, story.id)
    : await openStory(page, origin, story.id, theme, { dir: mode === 'rtl' ? 'rtl' : undefined });
  if (problem) {
    return [`${name}: ${problem}`];
  }
  if (!wasLoaded) {
    await page.addScriptTag({ path: axeSource });
  }

  // axe allows one run at a time. The a11y addon's own run is off (`openStory()`), so the wait
  // below is only a safeguard, in case something else starts one.
  // A story tagged `small-targets` shows a size that may be under the 24px pointer target on
  // purpose (`sm`), so axe's `target-size` rule is off for it alone.
  const smallTargets = (story.tags ?? []).includes('small-targets');
  // A story tagged `clear-glass` shows the default `clear` glass level, whose text may lose
  // contrast over the backdrop on purpose, so axe's `color-contrast` rule is off for it alone.
  // Its `solid` twin keeps every rule.
  const clearGlass = (story.tags ?? []).includes('clear-glass');
  const violations = await page.evaluate(
    async ({ tags, smallTargets, clearGlass }) => {
      for (;;) {
        try {
          // Only violations are reported, so axe skips collecting passes and the rest.
          const options = {
            runOnly: { type: 'tag', values: tags },
            resultTypes: ['violations'],
            rules: {
              ...(smallTargets && { 'target-size': { enabled: false } }),
              ...(clearGlass && { 'color-contrast': { enabled: false } }),
            },
          };
          return (await window.axe.run('#storybook-root', options)).violations;
        } catch (error) {
          if (!String(error).includes('already running')) {
            throw error;
          }
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }
    },
    { tags: WCAG_TAGS, smallTargets: smallTargets, clearGlass: clearGlass },
  );

  worker.loaded = true;

  return violations.map((violation) => {
    const targets = violation.nodes.map((node) => node.target.join(' ')).join(', ');
    return `${name}: ${violation.id}: ${violation.help} (${targets})`;
  });
}

/**
 * Opens one docs page in a fresh page of `browser` and returns its failures: it renders no story
 * in time, stops answering once rendered, or logs a console error. A stuck page is left behind
 * unclosed (closing it could wait forever); the browser goes when the run ends.
 */
async function checkDocs(params) {
  const { browser, origin, docs } = params;
  const name = `${docs.title} / ${docs.name}`;

  const page = await browser.newPage();
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') {
      errors.push(message.text().split('\n')[0]);
    }
  });
  page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));

  try {
    await page.goto(`${origin}/iframe.html?id=${docs.id}&viewMode=docs&globals=theme:light`, {
      waitUntil: 'load',
      timeout: DOCS_RENDER_TIMEOUT,
    });
    await page.waitForSelector('.docs-story', { timeout: DOCS_RENDER_TIMEOUT }).catch(() => {
      throw new Error(
        `no story rendered in ${DOCS_RENDER_TIMEOUT / 1000} s: the page hung or failed to render`,
      );
    });
    await page.waitForTimeout(DOCS_SETTLE);
    await Promise.race([
      page.evaluate(() => true),
      new Promise((_resolve, reject) =>
        setTimeout(
          () => reject(new Error(`stopped answering (${DOCS_ANSWER_TIMEOUT / 1000} s)`)),
          DOCS_ANSWER_TIMEOUT,
        ),
      ),
    ]);
  } catch (error) {
    return [
      `${name}: ${String(error).split('\n')[0]}`,
      ...consoleFailures({ name: name, errors: errors }),
    ];
  }

  await page.close();
  return consoleFailures({ name: name, errors: errors });
}

const stories = readStories();
const docsPages = readDocs();
const modeStories = stories.filter((story) => (story.tags ?? []).includes(MODES_TAG));
const pagesPerTheme = Math.max(1, Math.round(pageCount() / THEMES.length));
const pages = pagesPerTheme * THEMES.length;
/**
 * One queue per theme: every story, then the stories tagged `modes` in each mode that runs in
 * that theme. A job's `index` is its place in the report: story order, the modes after.
 */
let jobCount = 0;
const queues = THEMES.map((theme) => ({ theme: theme, next: 0, jobs: [] }));
for (const story of stories) {
  for (const queue of queues) {
    queue.jobs.push({ story: story, mode: undefined, index: jobCount++ });
  }
}
for (const mode of MODES) {
  for (const story of modeStories) {
    for (const queue of queues.filter((each) => mode.themes.includes(each.theme))) {
      queue.jobs.push({ story: story, mode: mode.name, index: jobCount++ });
    }
  }
}
const total = jobCount;
const server = await serveStorybook();
const axeSource = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
/** Failures by job, so they print in story order. */
const results = new Array(total);
/** Failures by docs page, in index order. */
const docsResults = new Array(docsPages.length);
const started = Date.now();
let done = 0;

console.log(
  `Checking ${stories.length} stories in ${THEMES.join(' and ')}, ${modeStories.length} of them ` +
    `also in ${MODES.map((mode) => mode.name).join(' and ')}, with ${pages} pages…`,
);
const browser = await chromium.launch();
try {
  await Promise.all(
    Array.from({ length: pages }, async (_unused, pageIndex) => {
      const queue = queues[pageIndex % THEMES.length];
      const page = await browser.newPage();
      // What the story shown on this page logged or threw; `checkStory` clears it for each one.
      const worker = { page: page, errors: [], loaded: false, mode: undefined };
      page.on('console', (message) => {
        if (message.type() === 'error') {
          worker.errors.push(message.text().split('\n')[0]);
        }
      });
      page.on('pageerror', (error) => worker.errors.push(error.message.split('\n')[0]));

      while (queue.next < queue.jobs.length) {
        const { story, mode, index } = queue.jobs[queue.next++];
        results[index] = await checkStory({
          worker: worker,
          origin: server.origin,
          axeSource: axeSource,
          story: story,
          theme: queue.theme,
          mode: mode,
        });

        done++;
        if (done % PROGRESS_EVERY === 0 && done < total) {
          const seconds = Math.round((Date.now() - started) / 1000);
          console.log(`  ${done} / ${total} checked (${seconds} s)`);
        }
      }
      await page.close();
    }),
  );

  console.log(`Opening ${docsPages.length} docs pages…`);
  let nextDocs = 0;
  await Promise.all(
    Array.from({ length: Math.min(pages, docsPages.length) }, async () => {
      while (nextDocs < docsPages.length) {
        const index = nextDocs++;
        docsResults[index] = await checkDocs({
          browser: browser,
          origin: server.origin,
          docs: docsPages[index],
        });
      }
    }),
  );
} finally {
  await browser.close();
  server.close();
}

const failures = [...results.flat(), ...docsResults.flat()];
const seconds = Math.round((Date.now() - started) / 1000);
if (failures.length) {
  console.error(failures.map((failure) => `✗ ${failure}`).join('\n'));
  process.exit(1);
}
console.log(
  `✓ ${stories.length} stories pass axe (WCAG A/AA) with no console errors in ` +
    `${THEMES.join(' and ')}, ${modeStories.length} also in ` +
    `${MODES.map((mode) => mode.name).join(' and ')}; ${docsPages.length} docs pages render ` +
    `and answer with no console errors (${seconds} s, ${pages} pages).`,
);
