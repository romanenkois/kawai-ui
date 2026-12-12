You are an expert in TypeScript, Angular, and component library development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

Rules for every project (how the agent works with the user, TypeScript) come from the maintainer's global `~/.claude/CLAUDE.md`. Where this file disagrees with them, this file wins.

## Project

kawai-ui is an Angular v22 component library, built with ng-packagr. The workspace has two projects. The library, `kawai-ui`, is in `projects/kawai-ui`:

- `src/lib/ui/components/<name>/`: components
- `src/lib/ui/directives/<name>/`: directives (`tooltip/`: `kawaiTooltip`; `label/`: `kawaiLabel`, which renders every component label and heading and is also public for apps)
- `src/lib/ui/shared/<name>/`: pieces several components share (e.g. `heading/`: `KawaiHeadingLevel`; `slider/`: the `KawaiSlider*` types the slider and range slider share)
- `src/lib/defaults/`: `provideKawaiDefaults()` and `KawaiDefaultsConfig` (one key per component, plus the shared `label` key for every label and heading)
- `src/lib/utils/`: internal helpers such as `resolveOptionsChain()`
- `src/lib/theme/tokens.ts`: the TypeScript list of every design token
- `src/lib/theme/theme.ts`: `injectKawaiTheme()`, which switches `kawai-theme` with a view transition
- `styles/kawai-theme.css`: the theme stylesheet, shipped as `kawai-ui/styles/kawai-theme.css`
- `stories/`: Storybook stories (not shipped). Config is in `.storybook/`.

The second project, `playground` in `projects/playground`, is a sandbox app with one page per component and public directive. It is not shipped, not linted (`projects/playground/` is in the ESLint ignores) and has no tests; it only has to build.

- It imports only from `'kawai-ui'`, never by relative path. The build mode decides what that is, and the badge in its header (`KAWAI_UI_MODE`) shows it:
  - `source` (default, `npm start`): the library source, through the path mapping in `tsconfig.app.json`
  - `built` (`npm run start:built`, or `--configuration built`): `dist/kawai-ui`, through `tsconfig.app.built.json`; needs the library built first
  - `packed` (`npm run test:pack`): the `npm pack` tarball installed into a temp app outside the workspace by `scripts/test-pack.mjs`
- A new component or public directive gets a page in `src/app/pages/`, a route in `app.routes.ts` and a nav link in `app.ts`.
- The theme stylesheet is added per mode in `angular.json` (`styles`), not imported in `styles.scss`.

Everything public goes through the `index.ts` barrels into `src/public-api.ts`. Export every new public symbol there.

Two permanent branches. `dev` is where all work goes: feature, fix and refactor branches start from `dev` and merge back into it (`/merge-branch`, always a merge commit), and a release is prepared there in full (patch notes, `/patch-notes release`, the version). `master` holds only what is released: each release is one merge commit of `dev` into `master`, and that merge commit is tagged. Nothing else is committed or merged into `master` unless the maintainer does it themselves. GitHub's default branch stays `master`, so a pull request needs `dev` as its base.

`projects/kawai-ui/CHANGELOG.md` (shipped in the package, [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format) lists every change apps can notice. Commits don't touch it: a branch's notes are written once it is final (after its pre-merge review and fixes, before merging), from its diff against the branch it was made from (`dev`, or `master` for one made from `master`; the skill picks whichever of the two is nearer), by the `/patch-notes` skill (`.claude/skills/patch-notes/`, local); `/patch-notes release` dates a section for a release. The rules both follow: notes go in the topmost section, `## [x.y.z] - Unreleased`; if the topmost section already has a date (released), ask which version comes next and start its section. Entries go under Added (new public API), Changed (behaviour, looks, types, peer range), Fixed (bugs) or Removed (public API gone), start with the component in bold (`**Button**:`), and say what an app notices, not how the code changed. A breaking change starts with `**Breaking**` and says what apps change. A new library text (a key in a component's `strings`) is an Added entry naming its key, not **Breaking**: apps that check a translation with `KawaiStringsFor` get a compile error until they translate it, which is that type's point. Internal refactors, specs, stories, the playground and repo tooling don't go in. Before 1.0, a release with a breaking change bumps the minor version (0.1.0 → 0.2.0) and anything else the patch version; a section marked `Unreleased` that gains its first **Breaking** entry is renumbered to the next minor (ask first).

Releases are published by CI, never from a machine: pushing a `v<version>` tag runs `.github/workflows/release.yml`. It checks the tag matches the version in `projects/kawai-ui/package.json`, the tagged commit is on `master` and npm doesn't have that version yet (`scripts/check-release.mjs`), runs `npm run release:check` (`check:changelog`: a dated changelog section with entries for that version; every check below plus `test:screenshots`, `test:pack -- --ssr` and `test:pack:floor`; `npm publish --dry-run`), waits for approval on the `npm` environment, publishes that build with npm trusted publishing, creates the GitHub Release from the version's changelog section, then deploys Storybook to GitHub Pages. `npm run release:check` locally tries the same without publishing. Never publish from `projects/kawai-ui`: that is the source, and its `prepublishOnly` refuses. `projects/kawai-ui/README.md` is the npm page; repo-only notes go in the root `README.md`, release steps and setup in `RELEASING.md`. `.github/workflows/ci.yml` runs the checks on every push to `dev` and `master` and on every pull request, and deploys nothing. `.github/workflows/storybook.yml` is a manual button (Actions → Deploy Storybook) that redeploys Storybook from `master` between releases, for story and docs fixes, only while `master`'s library matches npm. Keep the three in step when scripts change.

The maintainer's private instructions (project-wide rules, the component guide, design plans and branch reviews) are in `.claude/`, a link to a private repo, and load from here when it is there:

@.claude/project.md

## Before finishing

Run whichever of these the change touches. All must pass:

- `npm run lint`: ESLint, including template accessibility, the type rules, and the mechanical component rules: signal APIs only (no `@Input`, `@HostBinding`, `CommonModule`, `[ngClass]`), no `standalone` / `changeDetection` / inline `styles` in library components, `console.warn` only inside `isDevMode()`, model files types only, constant files only `KAWAI_*_DEFAULTS`, exported classes, interfaces and types start with `Kawai`, no focused or skipped tests. It also lints the repo scripts in `scripts/` (`eslint scripts`): ESLint's recommended rules plus the same code-style rules (braces, written-out keys, import order)
- `npm test`: unit tests, including an axe check per component and directive
- `npm run check:theme`: token list in sync with usage; built-in palettes pass WCAG AA contrast; comp token names; the stylesheet rules (comp tokens with a fallback, logical properties, no literal colors or values, `:focus-visible`, reduced motion, tokens only inside `@layer kawai`); every component and directive folder registered (barrels, defaults key, axe check in the spec, story, playground page, route and nav link); every public name starts with `Kawai` and its folder's full name (`KawaiRangeSlider…`, `KAWAI_RANGE_SLIDER_…`)
- `ng build kawai-ui`: library build
- `npm run test:bundle`: after `ng build kawai-ui`, when components, shared code or `package.json` changed. Bundles each component and directive alone from `dist/kawai-ui` the way an app's production build does (Angular's linker, tree shaking, minified) and fails one over its limit in `scripts/bundle-budget.json`. When one grows on purpose, `npm run test:bundle -- --update` resets every limit to today's size plus 10%; say why in the commit
- `npm run build:playground`: when the public API or the playground changed. The playground must compile; it isn't linted or tested
- `npm run test:pack`: before a release, or when `package.json`, `ng-package.json`, `exports` or the shipped styles changed. Packs the built library, checks the license ships (`projects/kawai-ui/LICENSE` is a copy of the root `LICENSE.txt` and must match it), installs the tarball into a temp app outside the workspace and builds it (needs network, takes a few minutes). `-- --ssr` (release only) also prerenders every playground page on the server and fails on a render error or a page missing its component
- `npm run test:pack:floor`: like `test:pack`, but the temp app pins every `@angular/*` package to the lowest version the library's `@angular/core` peer range allows (`--angular <version>` pins any other). Run it when the peer range changes or code uses an Angular API that might be newer than that floor; never lower the range without it passing. CI and `release` run it
- `npm run build-storybook`: when components, stories or tokens changed
- `npm run test:a11y`: when components, stories or tokens changed. Builds Storybook itself, then runs axe on every story in a real browser, in light and dark, and fails any story that logs a console error or throws. Stories tagged `modes` (one or two per component) run again right to left (`dir="rtl"`, light and dark) and with forced colors (light). A story tagged `small-targets` (one showing the `sm` size, which may be under 24px on purpose) skips only axe's `target-size` rule (first time: `npx playwright install chromium-headless-shell`)
- `npm run test:styles`: when components, stories or tokens changed, after `test:a11y` (it reuses that Storybook build, and stops if there is none). Measures chosen stories in a real browser for what only CSS decides and jsdom can't see: layout, widths, token precedence. The checks are a table in `scripts/test-styles.mjs`; add one when a component's layout or token rules change (`dir: 'rtl'` checks a story right to left)
- `npm run test:screenshots`: when components, stories or tokens changed, after `test:a11y` (same Storybook build). Compares screenshots of the stories tagged `screenshot`, light and dark, with the PNGs in `projects/kawai-ui/stories/screenshots/`. Runs itself inside the Playwright Docker image of the installed `playwright` version, so it needs Docker; where Docker needs sudo, `KAWAI_DOCKER="sudo docker"` (the maintainer's machine: run it with `!` and type the password). After an intended look change, `npm run test:screenshots -- --update` rewrites the baselines: look at the changed PNGs before committing them. On a failure, the new screenshot and a diff are in `dist/screenshots/`

The editor's ESLint doesn't see files changed outside the editor (typescript-eslint's editor mode doesn't watch files). After changing shared files such as models, constants or `kawai-defaults.ts`, tell the user to run "ESLint: Restart ESLint Server" if the editor shows errors the CLI doesn't.
