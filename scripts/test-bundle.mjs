// Checks how much each component and directive adds to an app that imports only it, against the
// limits in `scripts/bundle-budget.json`. Bundles every one on its own from the built library
// (`dist/kawai-ui`, from `npm run build`) the way an app's production build does: Angular's
// linker first (the library ships partially compiled), then esbuild with tree shaking, the
// production flags (`ngDevMode: false`) and minification, Angular and rxjs left out. So a size is
// the component plus every shared helper it pulls in. Exits 1 when one is over its limit, or the
// budget file is missing one or names one that no longer exists.
//
// `--update` rewrites the budget file: every limit 10% over today's size, rounded up to 100 bytes.
// Run it when a component grows on purpose, and say why in the commit.
import linkerPlugin from '@angular/compiler-cli/linker/babel';
import { transformAsync } from '@babel/core';
import { build } from 'esbuild';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const ROOT = join(import.meta.dirname, '..');
const BUNDLE = join(ROOT, 'dist/kawai-ui/fesm2022/kawai-ui.mjs');
const BUDGET = join(import.meta.dirname, 'bundle-budget.json');
const SOURCE = join(ROOT, 'projects/kawai-ui/src/lib/ui');
/** How much a limit leaves above today's size after `--update`. */
const HEADROOM = 1.1;
const ROUND_TO = 100;
/** What an app's production build defines, so dev-mode code and class metadata drop out. */
const PRODUCTION_DEFINES = { ngDevMode: 'false', ngJitMode: 'false', ngI18nClosureMode: 'false' };
/** Not the library's: an app has them anyway. */
const EXTERNAL = ['@angular/*', 'rxjs', 'rxjs/*', 'tslib'];

/** `number-stepper` → `NumberStepper`. */
function pascalCase(name) {
  return name.replace(/(^|-)([a-z])/g, (_match, _dash, letter) => letter.toUpperCase());
}

/**
 * What is measured: every component and directive by its main class, and
 * `provideKawaiDefaults()`, the part every app with defaults pays for.
 */
function entries() {
  const folders = (kind) =>
    readdirSync(join(SOURCE, `${kind}s`), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `Kawai${pascalCase(entry.name)}${pascalCase(kind)}`);
  return [...folders('component'), ...folders('directive'), 'provideKawaiDefaults'];
}

/** The built library after Angular's linker, as an app's build sees it. */
async function linkedLibrary() {
  if (!existsSync(BUNDLE)) {
    console.error(`✗ ${BUNDLE} not found. Run \`npm run build\` first.`);
    process.exit(1);
  }
  const result = await transformAsync(readFileSync(BUNDLE, 'utf8'), {
    filename: BUNDLE,
    plugins: [linkerPlugin],
    configFile: false,
    babelrc: false,
    compact: false,
  });
  // A component's `providers` / `viewProviders` link to a `ɵɵProvidersFeature()` call inside its
  // static `ɵcmp`, which esbuild alone must keep as a possible side effect, and with it every
  // component. An app's production build wraps every class with a `ɵcmp` in a pure IIFE whatever
  // it holds (`@angular/build`, `angularStaticsToWrap` in `oxc-transform.js`), so it drops them.
  // Marking the call pure measures what that build keeps.
  return result.code.replaceAll('i0.ɵɵProvidersFeature(', '/*@__PURE__*/ i0.ɵɵProvidersFeature(');
}

/** Minified and gzipped bytes of an app that imports only `name` from the library. */
async function measure(params) {
  const { name, library } = params;

  const result = await build({
    stdin: {
      contents: `import { ${name} } from 'kawai-ui';\nconsole.log(${name});\n`,
      resolveDir: ROOT,
      loader: 'js',
    },
    bundle: true,
    minify: true,
    write: false,
    format: 'esm',
    logLevel: 'silent',
    define: PRODUCTION_DEFINES,
    external: EXTERNAL,
    plugins: [
      {
        name: 'linked-kawai-ui',
        setup: function (builder) {
          builder.onResolve({ filter: /^kawai-ui$/ }, () => ({
            path: BUNDLE,
            namespace: 'linked',
            sideEffects: false,
          }));
          builder.onLoad({ filter: /.*/, namespace: 'linked' }, () => ({
            contents: library,
            loader: 'js',
            resolveDir: ROOT,
          }));
        },
      },
    ],
  });
  const code = result.outputFiles[0].contents;
  return { minified: code.length, gzipped: gzipSync(code).length };
}

const kilobytes = (bytes) => `${(bytes / 1000).toFixed(1)} kB`;

const started = Date.now();
const library = await linkedLibrary();
const names = entries();
const sizes = new Map();
for (const name of names) {
  sizes.set(name, await measure({ name: name, library: library }));
}

if (process.argv.includes('--update')) {
  const limits = Object.fromEntries(
    names.map((name) => [
      name,
      Math.ceil((sizes.get(name).minified * HEADROOM) / ROUND_TO) * ROUND_TO,
    ]),
  );
  writeFileSync(BUDGET, `${JSON.stringify(limits, null, 2)}\n`);
  console.log(`✓ ${BUDGET} updated: every limit ${Math.round((HEADROOM - 1) * 100)}% over today.`);
  process.exit(0);
}

const limits = existsSync(BUDGET) ? JSON.parse(readFileSync(BUDGET, 'utf8')) : {};
const failures = [];
for (const name of names) {
  const { minified, gzipped } = sizes.get(name);
  const limit = limits[name];
  const line = `${name}: ${kilobytes(minified)} minified (${kilobytes(gzipped)} gzipped)`;
  if (limit === undefined) {
    failures.push(
      `${line}, no limit in bundle-budget.json (run \`npm run test:bundle -- --update\`)`,
    );
  } else if (minified > limit) {
    failures.push(`${line}, over its limit of ${kilobytes(limit)}`);
  } else {
    console.log(`  ${line}, limit ${kilobytes(limit)}`);
  }
}
for (const name of Object.keys(limits).filter((each) => !names.includes(each))) {
  failures.push(`${name}: in bundle-budget.json but no longer in the library`);
}

const seconds = ((Date.now() - started) / 1000).toFixed(1);
if (failures.length) {
  console.error(failures.map((failure) => `✗ ${failure}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${names.length} bundles within their budget (${seconds} s).`);
