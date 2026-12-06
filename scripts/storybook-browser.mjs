// Shared by the browser checks (`test-a11y.mjs`, `test-styles.mjs`): serves the static Storybook
// from `npm run build-storybook` and opens one story at a time in a theme.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const STORYBOOK = join(import.meta.dirname, '../dist/storybook/kawai-ui');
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
  const indexPath = join(STORYBOOK, 'index.json');
  if (!existsSync(indexPath)) {
    console.error(`✗ ${indexPath} not found. Run \`npm run build-storybook\` first.`);
    process.exit(1);
  }
  return Object.values(JSON.parse(readFileSync(indexPath, 'utf8')).entries).filter(
    (entry) => entry.type === 'story',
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
 * included.
 * Resolves to `null`, or to why the story can't be checked.
 */
export async function openStory(page, origin, id, theme) {
  await page.goto(`${origin}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  // Storybook marks <body> once the story has rendered, or failed to.
  await page.waitForFunction(() =>
    ['sb-show-main', 'sb-show-errordisplay', 'sb-show-nopreview'].some((state) =>
      document.body.classList.contains(state),
    ),
  );
  const rendered = await page.evaluate(() => document.body.classList.contains('sb-show-main'));
  if (!rendered) return 'the story did not render';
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
  if (!themed) return `kawai-theme="${theme}" was not applied`;
  // The theme change starts the components' color transitions: halfway through one, text can miss
  // its contrast. Only transitions: a spinner's animation never ends.
  await page.evaluate(async () => {
    const running = () =>
      document
        .getAnimations()
        .filter((each) => each instanceof CSSTransition && each.playState === 'running');
    for (let left = running(); left.length > 0; left = running()) {
      await Promise.allSettled(left.map((each) => each.finished));
    }
  });
  return null;
}
