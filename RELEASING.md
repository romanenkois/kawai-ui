# Releasing

CI publishes. Nothing is published from a machine: `npm publish` in `projects/kawai-ui` is refused.

## Steps

Everything happens on `dev`; `master` only receives the release merge.

1. On `dev`, run `/patch-notes release` and commit the result. By hand, that is:
   - set `version` in `projects/kawai-ui/package.json` (0.0.1–0.0.3 are taken on npm)
   - date its `CHANGELOG.md` heading (`## [0.2.0] - 2026-12-01`) and add its link at the bottom
2. Optional: `npm run release:check` runs every check and `npm publish --dry-run` (it needs network, and Docker for `test:screenshots`).
3. Merge `dev` into `master` with a merge commit (`/merge-branch`, or `git switch master && git merge --no-ff dev`), push `master`, then tag that merge commit: `git tag v<version> && git push origin v<version>`.
4. Approve the run: Actions → the run → Review deployments.

`.github/workflows/release.yml` then:

- **verify** (`scripts/check-release.mjs`): tag matches the version in `projects/kawai-ui/package.json`, commit is on `master`, version not on npm yet
- **check**: `npm run release:check`: `check:changelog` (a dated changelog section with entries for that version), every check of `CLAUDE.md`'s "Before finishing" (except `test:storybook-dev`) plus `test:screenshots`, `test:pack -- --ssr` and `test:pack:floor`, then `npm publish --dry-run`
- **publish**: after approval on the `npm` environment, with npm trusted publishing and provenance; creates the GitHub Release from the version's changelog section
- **deploy-storybook**: to <https://romanenkois.github.io/kawai-ui/>

Storybook fix between releases: Actions → Deploy Storybook → Run workflow (`.github/workflows/storybook.yml`).
Only while `master`'s library matches npm.

## Workflows

- `release.yml`: the release above, from a `v<version>` tag.
- `ci.yml`: the checks on every push to `dev` and `master` and on every pull request. Deploys nothing.
- `storybook.yml`: a manual button that redeploys Storybook from `master` between releases, for story and docs fixes.

They run the same npm scripts: when a script is added, renamed or changes what it needs, change all three together.

## One-time setup

The workflow runs from the tagged commit, so these stop a tag elsewhere from skipping the checks.

1. **Tag ruleset** (Settings → Rules → Rulesets): target `v*`, restrict create/update/delete, bypass: admin only.
2. **`npm` environment** (Settings → Environments): required reviewer: you; tag pattern `v*`.
3. **npm trusted publisher** (npmjs.com → kawai-ui → Settings → Trusted publishing): repo `romanenkois/kawai-ui`, workflow `release.yml`, environment `npm`.
   After the first release: "Require two-factor authentication and disallow tokens".
4. **`github-pages` environment**: add tag rule `v*`. Pages source stays "GitHub Actions".
