// Starts `storybook dev` (the `storybook` target, as `npm run storybook` does) and opens the first
// story of every component, directive and foundations page in it, in the light theme: fails on one
// that doesn't render, logs a console error or throws. Every other browser check runs on the
// static build (`build-storybook`), which can hide what breaks only the dev server: webpack's lazy
// barrels once left one module unresolved there, so every story failed, while the production
// build dropped the file and passed (`e1ec371`). Not in CI: run it when the Storybook config,
// barrels or how a module is imported change. Needs no build first; the dev server compiles for a
// minute or two.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { chromium } from 'playwright';

import { openStory, switchStory } from './storybook-browser.mjs';

/** How long the dev server may take to compile and answer. */
const START_TIMEOUT = 10 * 60 * 1000;
/** How often to ask whether it answers yet. */
const POLL_INTERVAL = 2000;

/** A port free right now. */
async function freePort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  await new Promise((resolve) => server.close(resolve));
  return port;
}

/** Waits until `url` answers 200, or fails once `child` exits or the time is up. */
async function waitForServer(params) {
  const { url, child } = params;

  const deadline = Date.now() + START_TIMEOUT;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`storybook dev exited with code ${child.exitCode}`);
    }
    const ok = await fetch(url).then(
      (response) => response.ok,
      () => false,
    );
    if (ok) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL));
  }
  throw new Error(`storybook dev did not answer within ${START_TIMEOUT / 1000} s`);
}

const port = await freePort();
const origin = `http://127.0.0.1:${port}`;
const started = Date.now();
console.log(`Starting storybook dev on ${origin}…`);

// Its own process group, so stopping it stops the dev server `ng` starts under it too.
const child = spawn(
  'npx',
  ['ng', 'run', 'kawai-ui:storybook', '--port', String(port), '--host', '127.0.0.1', '--ci'],
  {
    env: { ...process.env, NODE_ENV: 'development' },
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  },
);
const output = [];
child.stdout.on('data', (chunk) => output.push(chunk));
child.stderr.on('data', (chunk) => output.push(chunk));
const stopServer = () => {
  if (child.exitCode === null) {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      // Already gone.
    }
  }
};
process.on('exit', stopServer);

const failures = [];
let checked = 0;
try {
  await waitForServer({ url: `${origin}/index.json`, child: child });
  console.log(`Answering after ${Math.round((Date.now() - started) / 1000)} s.`);

  const index = await (await fetch(`${origin}/index.json`)).json();
  const titles = new Set();
  /** The first story of each title. */
  const firstStories = Object.values(index.entries).filter((entry) => {
    if (entry.type !== 'story' || titles.has(entry.title)) {
      return false;
    }
    titles.add(entry.title);
    return true;
  });

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('console', (message) => {
      if (message.type() === 'error') {
        errors.push(message.text().split('\n')[0]);
      }
    });
    page.on('pageerror', (error) => errors.push(error.message.split('\n')[0]));

    let loaded = false;
    for (const story of firstStories) {
      const name = `${story.title} / ${story.name}`;
      errors.length = 0;
      let problem;
      try {
        problem = loaded
          ? await switchStory(page, story.id)
          : await openStory(page, origin, story.id, 'light');
      } catch (error) {
        problem = String(error).split('\n')[0];
      }
      loaded = !problem;
      checked++;
      if (problem) {
        failures.push(`${name}: ${problem}`);
      }
      for (const error of new Set(errors)) {
        failures.push(`${name}: console error: ${error}`);
      }
    }
  } finally {
    await browser.close();
  }
} catch (error) {
  failures.push(String(error).split('\n')[0]);
  console.error(Buffer.concat(output).toString().split('\n').slice(-40).join('\n'));
} finally {
  stopServer();
}

const seconds = Math.round((Date.now() - started) / 1000);
if (failures.length) {
  console.error(failures.map((failure) => `✗ ${failure}`).join('\n'));
  console.error(`✗ storybook dev: ${failures.length} failure(s) (${seconds} s).`);
  process.exit(1);
}
console.log(
  `✓ storybook dev renders the first story of all ${checked} titles with no console errors ` +
    `(${seconds} s).`,
);
