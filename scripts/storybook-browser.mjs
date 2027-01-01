// Shared by the browser checks (`test-a11y.mjs`, `test-styles.mjs`, `test-screenshots.mjs`):
// serves the static Storybook from `npm run build-storybook`, opens a story in a theme (and, if
// asked, right to left), and switches to the next one in the same preview.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const STORYBOOK = join(import.meta.dirname, '../dist/storybook/kawai-ui');
/** How long a story switched to in a loaded preview may take to render. */
const SWITCH_TIMEOUT = 15000;
/** Pages that already set `dir` from the preview's URL (`openStory()`'s `dir`). */
const directionPages = new WeakSet();
const MIME = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

/** Every story of the built Storybook. Exits 1 when it hasn't been built. */
export function readStories() {
  return readEntries('story');
}

/** Every docs page of the built Storybook (autodocs and MDX). Exits 1 when it hasn't been built. */
export function readDocs() {
  return readEntries('docs');
}

/** The index entries of one `type` (`story` or `docs`). Exits 1 when Storybook isn't built. */
function readEntries(type) {
  const indexPath = join(STORYBOOK, 'index.json');
  if (!existsSync(indexPath)) {
    console.error(`✗ ${indexPath} not found. Run \`npm run build-storybook\` first.`);
    process.exit(1);
  }
  return Object.values(JSON.parse(readFileSync(indexPath, 'utf8')).entries).filter(
    (entry) => entry.type === type,
  );
}

/** Serves the built Storybook on a free port. Resolves to its origin and a `close()`. */
export async function serveStorybook() {
  const server = createServer((request, response) => {
    let path;
    try {
      path = normalize(decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    } catch {
      // A malformed escape (`%E0%A4%A`) would otherwise throw here and end the whole run.
      response.writeHead(400).end();
      return;
    }
    const file = join(STORYBOOK, path === '/' ? 'index.html' : path);
    if (!file.startsWith(STORYBOOK) || !existsSync(file) || !statSync(file).isFile()) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return {
    origin: `http://127.0.0.1:${server.address().port}`,
    close: () => server.close(),
  };
}

/**
 * Opens story `id` in `theme` and waits until it has rendered and the theme is applied, colors
 * included. `dir: 'rtl'` sets `dir="rtl"` on `<html>` before anything renders; it stays for the
 * stories `switchStory()` shows after it, until the next `openStory()`.
 * Resolves to `null`, or to why the story can't be checked.
 */
export async function openStory(page, origin, id, theme, options = {}) {
  const { dir } = options;

  if (!directionPages.has(page)) {
    directionPages.add(page);
    // Init scripts run before the parser has made <html>, so wait for it to appear.
    await page.addInitScript(() => {
      const asked = new URLSearchParams(location.search).get('kawai-dir');
      if (!asked) {
        return;
      }
      const apply = () => {
        if (!document.documentElement) {
          return false;
        }
        document.documentElement.setAttribute('dir', asked);
        return true;
      };
      if (apply()) {
        return;
      }
      const observer = new MutationObserver(() => {
        if (apply()) {
          observer.disconnect();
        }
      });
      observer.observe(document, { childList: true });
    });
  }
  // `a11y.manual`: the a11y addon doesn't run axe on its own, which `test-a11y.mjs` would wait for.
  const direction = dir ? `&kawai-dir=${dir}` : '';
  await page.goto(
    `${origin}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme};a11y.manual:!true${direction}`,
  );
  // Storybook marks <body> once the story has rendered, or failed to.
  await page.waitForFunction(() =>
    ['sb-show-main', 'sb-show-errordisplay', 'sb-show-nopreview'].some((state) =>
      document.body.classList.contains(state),
    ),
  );
  const rendered = await page.evaluate(() => document.body.classList.contains('sb-show-main'));
  if (!rendered) {
    return 'the story did not render';
  }
  // The mark comes before the story's `play` (the glass tooltip story opens its tooltip there):
  // wait for the render to finish, as `switchStory()` does through `storyRendered`.
  await page.waitForFunction(() => {
    const phase = window.__STORYBOOK_PREVIEW__?.currentRender?.phase;
    return !['preparing', 'loading', 'rendering', 'playing', 'played', 'completing'].includes(
      phase,
    );
  });
  // The theme decorator sets `kawai-theme` on <html> just after the story renders.
  const themed = await page
    .waitForFunction(
      (expected) => document.documentElement.getAttribute('kawai-theme') === expected,
      theme,
      { timeout: 5000 },
    )
    .then(
      () => true,
      () => false,
    );
  if (!themed) {
    return `kawai-theme="${theme}" was not applied`;
  }
  // Storybook's own font swaps in once it has loaded, which moves the layout.
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await settleTransitions(page);
  return null;
}

/**
 * Renders story `id` in the preview `openStory()` already loaded on `page`, keeping its theme:
 * the way the Storybook UI switches stories, with no reload of the preview or of scripts added
 * to it (axe). Resolves to `null`, or to why the story can't be checked. Storybook tears the
 * previous story down first, so an error thrown then shows with this story. After a problem the
 * preview may be stuck, or render the story late, so open the next story with `openStory()`.
 */
export async function switchStory(page, id) {
  const outcome = await page.evaluate(
    ({ storyId, timeout }) =>
      new Promise((resolve) => {
        const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
        const handlers = [
          ['storyRendered', null],
          // Asked for the story it already shows, Storybook keeps that render and says so.
          ['storyUnchanged', null],
          ['storyErrored', 'the story did not render'],
          ['storyThrewException', 'the story did not render'],
          ['storyMissing', 'the story was not found'],
        ].map(([event, problem]) => [event, () => finish(problem)]);
        const timer = setTimeout(
          () => finish(`the story did not render within ${timeout} ms`),
          timeout,
        );
        function finish(problem) {
          clearTimeout(timer);
          for (const [event, handler] of handlers) {
            channel.off(event, handler);
          }
          resolve(problem);
        }
        for (const [event, handler] of handlers) {
          channel.on(event, handler);
        }
        channel.emit('setCurrentStory', { storyId: storyId, viewMode: 'story' });
      }),
    { storyId: id, timeout: SWITCH_TIMEOUT },
  );
  if (outcome) {
    return outcome;
  }
  await settleTransitions(page);
  return null;
}

/**
 * Waits for the running color transitions: a theme change or a new story starts them, and
 * halfway through one, text can miss its contrast. Only transitions: a spinner's animation never
 * ends.
 */
async function settleTransitions(page) {
  await page.evaluate(async () => {
    const running = () =>
      document
        .getAnimations()
        .filter((each) => each instanceof CSSTransition && each.playState === 'running');
    for (let left = running(); left.length > 0; left = running()) {
      await Promise.allSettled(left.map((each) => each.finished));
    }
  });
}
