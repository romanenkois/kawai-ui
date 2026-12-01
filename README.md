# kawai-ui

nya

## Playground

`projects/playground` is a small app with one page per component, for trying the library the way an app uses it. It always imports from `'kawai-ui'`; the build mode decides what that is. The badge in its header shows the mode.

| Mode     | `kawai-ui` is                          | Run                                               |
| -------- | -------------------------------------- | ------------------------------------------------- |
| `source` | the library source, rebuilt on edit    | `npm start`                                       |
| `built`  | the ng-packagr output, `dist/kawai-ui` | `npm run start:built`                             |
| `packed` | the `npm pack` tarball in node_modules | `npm run test:pack` (build check only, see below) |

- **Switching** is one flag: `ng serve playground` or `ng serve playground --configuration built`. The `built` configuration swaps the `kawai-ui` path mapping (`tsconfig.app.built.json`) and the theme stylesheet (`angular.json`).
- **Built mode** reads `dist/kawai-ui`, so the library has to be built first; `npm run start:built` does that once. To follow library edits, run `npm run watch` in a second terminal.
- **Production builds:** `npm run build:playground` (source) and `npm run build:playground:built`.
- **`npm run test:pack`** checks the package as published: it builds and packs the library, installs the tarball into a temp app outside this workspace with a real `npm install`, and builds it. That tests the package `exports`, peer dependencies and shipped files, which the path mappings of the other two modes skip. It needs network and takes a few minutes. `npm run test:pack -- --keep` keeps the temp app for inspection.

The playground is a sandbox: it has to build, but it isn't linted and has no tests.

## Checks

| Command                    | What it checks                                                                               |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| `npm run lint`             | ESLint, including template accessibility and the component guide's mechanical rules          |
| `npm test`                 | Unit tests (Vitest), with an axe check per component and directive in jsdom                  |
| `npm run check:theme`      | Token list, names and contrast; stylesheet rules; every component and directive registered   |
| `npm run build`            | The library build, into `dist/kawai-ui`                                                      |
| `npm run build:playground` | The playground compiles                                                                      |
| `npm run test:a11y`        | Builds Storybook and runs axe on every story in a real browser, in light and dark            |
| `npm run test:styles`      | On that Storybook build: layout and token precedence in a real browser (needs it built)      |
| `npm run test:pack`        | The packed tarball ships its license, installs into a clean app outside this repo and builds |
| `npm run test:pack:floor`  | The same, with the app on the lowest Angular the peer range allows                           |

jsdom has no layout, so `npm test` can't judge color contrast or sizes; `npm run test:a11y` and
`npm run test:styles` can. Before their first run, download the browser with
`npx playwright install chromium-headless-shell`.
`npm run storybook` starts Storybook locally on port 6006.

CI (`.github/workflows/ci.yml`) runs all of these except `test:pack` (it runs `test:pack:floor`) on every push to `master`
and every pull request. It deploys nothing: Storybook goes to
<https://romanenkois.github.io/kawai-ui/> with each release, so the site documents what is on npm.
To redeploy it between releases (a story or docs fix), run Actions → Deploy Storybook → Run
workflow (`.github/workflows/storybook.yml`): it builds and checks Storybook from `master` and
deploys it. Only do so while `master`'s library matches the latest version on npm.

## Releasing

1. Set the new `version` in `projects/kawai-ui/package.json`. npm never accepts a version twice,
   and 0.0.1 to 0.0.3 were taken by an earlier, since unpublished `kawai-ui`. In
   `projects/kawai-ui/CHANGELOG.md`, replace `Unreleased` in that version's heading with today's
   date (`## [0.2.0] - 2026-12-01`) and add a link for it at the bottom. The release refuses
   a version without a dated section (`npm run check:changelog`). With Claude Code,
   `/patch-notes release` does this step. Each branch's notes were written before it merged
   (`/patch-notes`).
2. Optionally, `npm run release:check` runs every check above, `test:pack` included, and shows
   what would be published (`npm publish --dry-run`). It never publishes.
3. Commit, merge into `master`, then tag that commit on `master` and push the tag:
   `git tag v<version> && git push origin v<version>`.
4. The tag runs `.github/workflows/release.yml`:
   - **verify:** the tag is `v` plus the version in `projects/kawai-ui/package.json`, the tagged
     commit is on `master`, and npm doesn't have that version yet (`scripts/check-release.mjs`). A
     tag on any other branch fails here. A version already on npm stops here without error.
   - **check:** `npm run release:check`.
   - **publish:** waits for your approval (Actions → the run → Review deployments), publishes
     exactly the build that was checked, with provenance, and creates the GitHub Release from that
     version's `CHANGELOG.md` section.
   - **deploy-storybook:** once the publish succeeded, deploys that release's Storybook to
     <https://romanenkois.github.io/kawai-ui/>.

Nothing is published from a machine: `npm run release` is gone, and `npm publish` in
`projects/kawai-ui` (the TypeScript source) is refused by its `prepublishOnly` script.

### One-time setup

GitHub runs the release workflow from the tagged commit, so a tag on a branch whose copy of
`release.yml` was changed would skip the master check. These settings close that:

1. **Tag ruleset** (Settings → Rules → Rulesets → New tag ruleset): target `v*`; restrict
   creations, updates and deletions; only the repository admin on the bypass list. Then only you
   can push, move or delete release tags.
2. **`npm` environment** (Settings → Environments → New environment, named `npm`): required
   reviewer: you; deployment branches and tags: selected, tag pattern `v*`.
3. **npm trusted publisher** (npmjs.com → kawai-ui → Settings → Trusted publishing → GitHub
   Actions): repository `romanenkois/kawai-ui`, workflow `release.yml`, environment `npm`. npm
   then accepts publishes only from that workflow and environment, without a token. Once a release
   has gone through, set Publishing access to "Require two-factor authentication and disallow
   tokens".
4. **`github-pages` environment** (Settings → Environments → `github-pages`): under deployment
   branches and tags, add a tag rule `v*`. It allows only `master` by default, and Storybook now
   deploys from the release tag. Pages' source stays "GitHub Actions".
