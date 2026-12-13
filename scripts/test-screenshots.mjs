// Compares a screenshot of every Storybook story tagged `screenshot` (the `Default` story of each
// component and directive, and the button's variants), in the light and the dark theme, with its
// baseline in `projects/kawai-ui/stories/screenshots/`. Needs the static Storybook from
// `npm run build-storybook` (`npm run test:a11y` builds it). Exits 1 when a story looks different,
// has no baseline, or a baseline has no story.
//
// Fonts and anti-aliasing differ from machine to machine, so a baseline is only valid from the
// browser that made it. The script therefore always runs inside the official Playwright Docker
// image of the installed `playwright` version, locally and on CI alike: started outside it, it
// starts itself in that image. `KAWAI_DOCKER` names the command that runs it (default `docker`):
// `KAWAI_DOCKER="sudo docker"` where Docker needs sudo, `KAWAI_DOCKER=podman` for Podman.
//
// `--update` rewrites every baseline from the current look, and removes those of stories that are
// gone. Look at the changed PNGs before committing them. On a failure the new screenshot and a
// diff (changed pixels in red) are written to `dist/screenshots/`.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import pixelmatch from 'pixelmatch';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

import { openStory, readStories, serveStorybook, switchStory } from './storybook-browser.mjs';

const ROOT = join(import.meta.dirname, '..');
const BASELINES = join(ROOT, 'projects/kawai-ui/stories/screenshots');
const FAILED = join(ROOT, 'dist/screenshots');
const THEMES = ['light', 'dark'];
const TAG = 'screenshot';
/** Set inside the image, by this script's `docker run` or by CI. */
const IN_IMAGE_VARIABLE = 'KAWAI_PLAYWRIGHT_IMAGE';
/** The command that runs containers, with any words before it (`sudo docker`). */
const DOCKER = (process.env.KAWAI_DOCKER || 'docker').trim().split(/\s+/);
const VIEWPORT = { width: 800, height: 600 };
/** How different one pixel's color may be before it counts as changed (pixelmatch, 0 to 1). */
const COLOR_THRESHOLD = 0.1;
/** The share of changed pixels a screenshot may have and still pass. */
const MAX_CHANGED_SHARE = 0.001;

/** Runs this script again inside the Playwright image and exits with its exit code. */
function runInImage() {
  const version = createRequire(import.meta.url)('playwright/package.json').version;
  const image = `mcr.microsoft.com/playwright:v${version}-noble`;
  console.log(`Running in ${image}…`);

  // As the current user, so baselines and failures written into the repo stay theirs.
  const user = process.getuid ? ['--user', `${process.getuid()}:${process.getgid()}`] : [];
  const [command, ...before] = DOCKER;
  const result = spawnSync(
    command,
    [
      ...before,
      'run',
      '--rm',
      '--init',
      '--ipc=host',
      ...user,
      '--env',
      `${IN_IMAGE_VARIABLE}=1`,
      '--env',
      'HOME=/tmp',
      '--volume',
      `${ROOT}:/work`,
      '--workdir',
      '/work',
      image,
      'node',
      'scripts/test-screenshots.mjs',
      ...process.argv.slice(2),
    ],
    { stdio: 'inherit' },
  );
  if (result.error) {
    console.error(`✗ Could not run ${DOCKER.join(' ')}: ${result.error.message}`);
    process.exit(1);
  }
  process.exit(result.status ?? 1);
}

/** The baseline of one story in one theme. */
function baselinePath(params) {
  const { story, theme } = params;
  return join(BASELINES, `${story.id}.${theme}.png`);
}

/** Opens or switches to `story` on `worker.page` and takes its screenshot. */
async function shoot(params) {
  const { worker, origin, story, theme } = params;
  const { page } = worker;

  const problem = worker.loaded
    ? await switchStory(page, story.id)
    : await openStory(page, origin, story.id, theme);
  worker.loaded = !problem;
  if (problem) {
    throw new Error(problem);
  }
  await page.evaluate(() => document.fonts.ready);
  return page
    .locator('#storybook-root')
    .screenshot({ animations: 'disabled', caret: 'hide', scale: 'css' });
}

/** Compares a screenshot with its baseline. Resolves to `null`, or to why it fails. */
function compare(params) {
  const { name, file, screenshot } = params;

  if (!existsSync(file)) {
    return `${name}: no baseline (run \`npm run test:screenshots -- --update\`)`;
  }
  const expected = PNG.sync.read(readFileSync(file));
  const actual = PNG.sync.read(screenshot);
  const { width, height } = expected;
  if (actual.width !== width || actual.height !== height) {
    return `${name}: ${actual.width}×${actual.height}px, the baseline is ${width}×${height}px`;
  }
  const diff = new PNG({ width: width, height: height });
  const changed = pixelmatch(expected.data, actual.data, diff.data, width, height, {
    threshold: COLOR_THRESHOLD,
  });
  if (changed <= width * height * MAX_CHANGED_SHARE) {
    return null;
  }
  mkdirSync(FAILED, { recursive: true });
  const base = file.slice(BASELINES.length + 1, -'.png'.length);
  writeFileSync(join(FAILED, `${base}.actual.png`), screenshot);
  writeFileSync(join(FAILED, `${base}.diff.png`), PNG.sync.write(diff));
  return `${name}: ${changed} pixels changed (dist/screenshots/${base}.diff.png)`;
}

if (process.env[IN_IMAGE_VARIABLE] !== '1') {
  runInImage();
}

const update = process.argv.includes('--update');
const stories = readStories().filter((story) => (story.tags ?? []).includes(TAG));
const jobs = THEMES.flatMap((theme) => stories.map((story) => ({ story: story, theme: theme })));
const started = Date.now();
const server = await serveStorybook();
const failures = [];

rmSync(FAILED, { recursive: true, force: true });
mkdirSync(BASELINES, { recursive: true });
console.log(`Taking ${jobs.length} screenshots (${stories.length} stories, light and dark)…`);
const browser = await chromium.launch();
try {
  // One page per theme: a page keeps the theme its preview was opened in.
  await Promise.all(
    THEMES.map(async (theme) => {
      const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
      const worker = { page: page, loaded: false };
      for (const { story } of jobs.filter((job) => job.theme === theme)) {
        const name = `${story.title} / ${story.name} [${theme}]`;
        const file = baselinePath({ story: story, theme: theme });
        try {
          const screenshot = await shoot({
            worker: worker,
            origin: server.origin,
            story: story,
            theme: theme,
          });
          if (update) {
            writeFileSync(file, screenshot);
            continue;
          }
          const failure = compare({ name: name, file: file, screenshot: screenshot });
          if (failure) {
            failures.push(failure);
          }
        } catch (error) {
          worker.loaded = false;
          failures.push(`${name}: ${String(error).split('\n')[0]}`);
        }
      }
      await page.close();
    }),
  );
} finally {
  await browser.close();
  server.close();
}

const expected = new Set(jobs.map((job) => baselinePath(job)));
for (const file of readdirSync(BASELINES).map((each) => join(BASELINES, each))) {
  if (expected.has(file)) {
    continue;
  }
  if (update) {
    rmSync(file);
  } else {
    failures.push(`${file.slice(ROOT.length + 1)}: a baseline with no story tagged \`${TAG}\``);
  }
}

const seconds = Math.round((Date.now() - started) / 1000);
if (failures.length) {
  console.error(failures.map((failure) => `✗ ${failure}`).join('\n'));
  process.exit(1);
}
console.log(
  update
    ? `✓ ${jobs.length} baselines written (${seconds} s). Look at the changed PNGs before committing.`
    : `✓ ${jobs.length} screenshots match their baselines (${seconds} s).`,
);
