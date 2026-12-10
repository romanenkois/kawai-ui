# Releasing

CI publishes. Nothing is published from a machine: `npm publish` in `projects/kawai-ui` is refused.

## Steps

1. Run `/patch-notes release`, or by hand:
   - set `version` in `projects/kawai-ui/package.json` (0.0.1–0.0.3 are taken on npm)
   - date its `CHANGELOG.md` heading (`## [0.2.0] - 2026-12-01`) and add its link at the bottom
2. Optional: `npm run release:check` runs every check and `npm publish --dry-run`.
3. Merge into `master`, then tag that commit: `git tag v<version> && git push origin v<version>`.
4. Approve the run: Actions → the run → Review deployments.

`.github/workflows/release.yml` then:

- **verify**: tag matches the version, commit is on `master`, version not on npm yet
- **check**: `npm run release:check`
- **publish**: after approval, with provenance; creates the GitHub Release from the changelog
- **deploy-storybook**: to <https://romanenkois.github.io/kawai-ui/>

Storybook fix between releases: Actions → Deploy Storybook → Run workflow.
Only while `master`'s library matches npm.

## One-time setup

The workflow runs from the tagged commit, so these stop a tag elsewhere from skipping the checks.

1. **Tag ruleset** (Settings → Rules → Rulesets): target `v*`, restrict create/update/delete, bypass: admin only.
2. **`npm` environment** (Settings → Environments): required reviewer: you; tag pattern `v*`.
3. **npm trusted publisher** (npmjs.com → kawai-ui → Settings → Trusted publishing): repo `romanenkois/kawai-ui`, workflow `release.yml`, environment `npm`.
   After the first release: "Require two-factor authentication and disallow tokens".
4. **`github-pages` environment**: add tag rule `v*`. Pages source stays "GitHub Actions".
