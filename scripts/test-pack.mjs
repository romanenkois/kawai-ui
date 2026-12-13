// Checks kawai-ui the way a consumer gets it: builds the library, packs it with `npm pack`,
// installs the tarball into a throwaway copy of the playground outside this workspace, and
// builds that app. Unlike the playground's `source` and `built` modes (tsconfig path mappings),
// this goes through node_modules, so it tests the package's `exports`, its peer dependencies
// and the files that really ship, the license included. Needs network for `npm install`; takes
// a few minutes.
//
// `npm run test:pack` removes the temp folder when it passes and keeps it when it fails.
// `npm run test:pack -- --keep` always keeps it.
//
// `--ssr` (only `npm run release:check` passes it) also renders the app on the server: the
// consumer app prerenders every playground page at build time, and the check fails on an error
// while rendering, or a page whose component or directive is missing from the HTML. That catches
// browser-only code (`window`, `document`, layout) running where there is no browser.
//
// The consumer app gets this workspace's Angular version, unless `--angular <version>` pins
// every `@angular/*` package to another one. `--angular floor` (`npm run test:pack:floor`) uses
// the lowest version the library's `@angular/core` peer range allows, so that floor is tested:
// lower the range only together with this check passing. With Angular pinned, TypeScript is
// the range that Angular's compiler-cli supports, since the workspace's may be newer than it.
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const LIB = join(ROOT, 'projects/kawai-ui');
const DIST = join(ROOT, 'dist/kawai-ui');
const PLAYGROUND = join(ROOT, 'projects/playground');
const KEEP = process.argv.includes('--keep');
const SSR = process.argv.includes('--ssr');
/** What a server render needs on top of the browser app. */
const SSR_DEPENDENCIES = ['@angular/platform-server', '@angular/ssr'];
const ANGULAR_ARG = process.argv[process.argv.indexOf('--angular') + 1];
const ANGULAR = process.argv.includes('--angular') ? ANGULAR_ARG : undefined;
/** What the consumer app needs to build, taken from this workspace so the versions match. */
const CONSUMER_DEV_DEPENDENCIES = [
  '@angular/build',
  '@angular/cli',
  '@angular/compiler-cli',
  'typescript',
];

const ts = createRequire(import.meta.url)('typescript');
// Outside the workspace, so nothing can resolve from this repo's node_modules or dist.
const temp = mkdtempSync(join(tmpdir(), 'kawai-ui-pack-'));
const app = join(temp, 'app');

function fail(message) {
  console.error(`\n✗ ${message}\n  Left for inspection: ${temp}`);
  process.exit(1);
}

function run(title, command, args, cwd) {
  console.log(`\n▸ ${title}`);
  const result = spawnSync(command, args, {
    cwd: cwd,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env: { ...process.env, NG_CLI_ANALYTICS: 'false' },
  });
  if (result.status !== 0) {
    fail(`${title} failed.`);
  }
}

/**
 * Like `run()`, but also shows and returns the output, for checks on what it logged. Its lines
 * are printed once it ends.
 */
function runCaptured(title, command, args, cwd) {
  console.log(`\n▸ ${title}`);
  const result = spawnSync(command, args, {
    cwd: cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    env: { ...process.env, NG_CLI_ANALYTICS: 'false', FORCE_COLOR: '0' },
  });
  const output = `${result.stdout}${result.stderr}`;
  console.log(output);
  if (result.status !== 0) {
    fail(`${title} failed.`);
  }
  return output;
}

/** The playground's routes: one per component and directive folder of the library. */
function pageRoutes() {
  const folders = (kind) =>
    readdirSync(join(LIB, `src/lib/ui/${kind}`), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => ({ route: entry.name, kind: kind }));
  return [...folders('components'), ...folders('directives')];
}

/**
 * Checks the prerendered HTML of every page: the page is there, and so is what it shows: a
 * component's element with content, or for `kawaiLabel` the class it sets.
 */
function checkPrerenderedPages(output) {
  console.log('\n▸ Check the server-rendered pages');
  const errors = output.split('\n').filter((line) => /\bERROR\b|Error:/.test(line));
  if (errors.length) {
    fail(`The server render logged errors:\n  ${errors.join('\n  ')}`);
  }
  const problems = [];
  for (const { route, kind } of pageRoutes()) {
    let html;
    try {
      html = readFileSync(join(app, 'dist/app/browser', route, 'index.html'), 'utf8');
    } catch {
      problems.push(`/${route}: not prerendered`);
      continue;
    }
    if (!html.includes(`<app-${route}-page`)) {
      problems.push(`/${route}: the page didn't render`);
      continue;
    }
    if (kind === 'components' && !new RegExp(`<kawai-${route}[^>]*>\\s*<`).test(html)) {
      problems.push(`/${route}: no rendered <kawai-${route}>`);
    }
    if (route === 'label' && !html.includes('kawai-label-truncate')) {
      problems.push('/label: kawaiLabel set nothing on its labels');
    }
  }
  if (problems.length) {
    fail(`Server-rendered pages are wrong:\n  ${problems.join('\n  ')}`);
  }
  console.log(`  ${pageRoutes().length} pages rendered on the server.`);
}

function writeJson(path, value) {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

const workspace = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

/** The Angular version the consumer app pins, or `undefined` for the workspace's own. */
function angularVersion() {
  if (ANGULAR === undefined) {
    return undefined;
  }
  if (!ANGULAR || ANGULAR.startsWith('--')) {
    fail('--angular needs a version, or `floor`.');
  }
  if (ANGULAR !== 'floor') {
    return ANGULAR;
  }
  const { peerDependencies } = JSON.parse(readFileSync(join(LIB, 'package.json'), 'utf8'));
  const range = peerDependencies['@angular/core'];
  const floor = /^[\^~]?(\d+\.\d+\.\d+)$/.exec(range)?.[1];
  if (!floor) {
    fail(`Can't read a floor from the @angular/core peer range \`${range}\`.`);
  }
  return floor;
}
const angular = angularVersion();

/**
 * The TypeScript range `@angular/compiler-cli` at `angular` supports, from the registry. An app
 * on that Angular uses a TypeScript in it; the workspace's own would fail `npm install` with an
 * unhelpful ERESOLVE once it outgrows that range.
 */
function typescriptRange() {
  const view = spawnSync(
    'npm',
    ['view', `@angular/compiler-cli@${angular}`, 'peerDependencies.typescript', '--json'],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], shell: process.platform === 'win32' },
  );
  if (view.status !== 0) {
    fail(`Can't read the TypeScript range of Angular ${angular}.`);
  }
  // A version range (`--angular ~22.1.0`) lists one value per version: the newest is last.
  const ranges = [JSON.parse(view.stdout)].flat();
  const range = ranges.at(-1);
  if (typeof range !== 'string') {
    fail(`Angular ${angular} names no TypeScript range.`);
  }
  return range;
}

/**
 * A dependency's version for the consumer app: with `angular` set, every `@angular/*` pinned to
 * it and TypeScript to the range it supports.
 */
function versionOf(name, version) {
  if (!angular) {
    return version;
  }
  if (name.startsWith('@angular/')) {
    return angular;
  }
  return name === 'typescript' ? typescriptRange() : version;
}

run('Build the library', 'npx', ['ng', 'build', 'kawai-ui'], ROOT);

console.log('\n▸ Pack it');
const pack = spawnSync('npm', ['pack', '--json', '--pack-destination', temp], {
  cwd: DIST,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
  shell: process.platform === 'win32',
});
if (pack.status !== 0) {
  fail('Pack it failed.');
}
/** @type {{ files: { path: string }[] }[]} */
const [packed] = JSON.parse(pack.stdout);
const tarball = readdirSync(temp).find((file) => file.endsWith('.tgz'));
if (!packed || !tarball) {
  fail('npm pack produced no tarball.');
}

// The license has to ship. GitHub reads the root LICENSE.txt; ng-packagr only copies a file named
// LICENSE from the library folder, so projects/kawai-ui/LICENSE is a copy that must match it.
console.log('\n▸ Check the license and changelog ship');
if (
  readFileSync(join(LIB, 'LICENSE'), 'utf8') !== readFileSync(join(ROOT, 'LICENSE.txt'), 'utf8')
) {
  fail('projects/kawai-ui/LICENSE differs from LICENSE.txt. Copy LICENSE.txt over it.');
}
if (!packed.files.some((file) => file.path === 'LICENSE')) {
  fail('The tarball has no LICENSE.');
}
// The changelog ships too (an `ng-package.json` asset), so apps can read it when upgrading.
if (!packed.files.some((file) => file.path === 'CHANGELOG.md')) {
  fail('The tarball has no CHANGELOG.md.');
}
const { license } = JSON.parse(readFileSync(join(DIST, 'package.json'), 'utf8'));
if (license !== workspace.license) {
  fail(`The packed package.json has license ${license}, expected ${workspace.license}.`);
}

console.log(`\n▸ Create the consumer app in ${app}`);
mkdirSync(app);
cpSync(join(PLAYGROUND, 'src'), join(app, 'src'), { recursive: true });
cpSync(join(PLAYGROUND, 'public'), join(app, 'public'), { recursive: true });
// The import the library README tells apps to write; it resolves through the package `exports`.
writeFileSync(join(app, 'src/kawai-theme.css'), "@import 'kawai-ui/styles/kawai-theme.css';\n");

writeJson(join(app, 'package.json'), {
  name: 'kawai-ui-pack-check',
  private: true,
  dependencies: {
    ...Object.fromEntries(
      Object.entries(workspace.dependencies).map(([name, version]) => [
        name,
        versionOf(name, version),
      ]),
    ),
    ...(SSR &&
      Object.fromEntries(
        SSR_DEPENDENCIES.map((name) => [
          name,
          versionOf(name, workspace.devDependencies['@angular/build']),
        ]),
      )),
    'kawai-ui': `file:../${tarball}`,
  },
  devDependencies: Object.fromEntries(
    CONSUMER_DEV_DEPENDENCIES.map((name) => [
      name,
      versionOf(name, workspace.devDependencies[name]),
    ]),
  ),
});

// Same compiler options as the workspace, minus the path mapping: `kawai-ui` must come from
// node_modules here.
const { config: tsconfig, error } = ts.readConfigFile(join(ROOT, 'tsconfig.json'), ts.sys.readFile);
if (error) {
  fail('Could not read the workspace tsconfig.json.');
}
delete tsconfig.compilerOptions.paths;
delete tsconfig.references;
delete tsconfig.files;
tsconfig.compilerOptions.types = [];
tsconfig.include = ['src/**/*.ts'];
writeJson(join(app, 'tsconfig.json'), tsconfig);

if (SSR) {
  writeFileSync(
    join(app, 'src/main.server.ts'),
    [
      "import { BootstrapContext, bootstrapApplication } from '@angular/platform-browser';",
      '',
      "import { App } from './app/app';",
      "import { serverConfig } from './app/app.config.server';",
      '',
      'const bootstrap = (context: BootstrapContext) =>',
      '  bootstrapApplication(App, serverConfig, context);',
      '',
      'export default bootstrap;',
      '',
    ].join('\n'),
  );
  writeFileSync(
    join(app, 'src/app/app.config.server.ts'),
    [
      "import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';",
      "import { RenderMode, provideServerRendering, withRoutes } from '@angular/ssr';",
      '',
      "import { appConfig } from './app.config';",
      '',
      'export const serverConfig: ApplicationConfig = mergeApplicationConfig(appConfig, {',
      "  providers: [provideServerRendering(withRoutes([{ path: '**', renderMode: RenderMode.Prerender }]))],",
      '});',
      '',
    ].join('\n'),
  );
}

writeJson(join(app, 'angular.json'), {
  version: 1,
  cli: { analytics: false },
  projects: {
    app: {
      projectType: 'application',
      root: '',
      sourceRoot: 'src',
      architect: {
        build: {
          builder: '@angular/build:application',
          options: {
            browser: 'src/main.ts',
            tsConfig: 'tsconfig.json',
            inlineStyleLanguage: 'scss',
            assets: [{ glob: '**/*', input: 'public' }],
            styles: ['src/kawai-theme.css', 'src/styles.scss'],
            define: { KAWAI_UI_MODE: '"packed"' },
            // Every page prerendered at build time: a server render of each.
            ...(SSR && { server: 'src/main.server.ts', outputMode: 'static' }),
          },
        },
      },
    },
  },
});

run(
  `Install the tarball and Angular ${angular ?? '(workspace version)'} (npm install)`,
  'npm',
  ['install', '--no-audit', '--no-fund'],
  app,
);
// A real copy, not a link back into this workspace.
if (lstatSync(join(app, 'node_modules/kawai-ui')).isSymbolicLink()) {
  fail('kawai-ui was linked instead of installed from the tarball.');
}
if (SSR) {
  checkPrerenderedPages(
    runCaptured('Build the consumer app and render it on the server', 'npx', ['ng', 'build'], app),
  );
} else {
  run('Build the consumer app', 'npx', ['ng', 'build'], app);
}

const on = `${angular ? ` on Angular ${angular}` : ''}${SSR ? ', and renders on the server' : ''}`;
if (KEEP) {
  console.log(`\n✓ The packed library installs and builds${on}. Kept: ${temp}`);
} else {
  rmSync(temp, { recursive: true, force: true });
  console.log(`\n✓ The packed library installs and builds${on}.`);
}
