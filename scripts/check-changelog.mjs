// Checks that projects/kawai-ui/CHANGELOG.md documents the version in
// projects/kawai-ui/package.json: a `## [<version>] - <YYYY-MM-DD>` section with at least one
// entry. `npm run release:check` and the release workflow run it first, so a release can't go out
// undocumented, or with its section still marked `Unreleased`. Exits 1 when it doesn't.
//
// `--notes <file>` also writes that section's entries to <file>: the release workflow's text for
// the GitHub Release.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LIB = join(import.meta.dirname, '../projects/kawai-ui');

function fail(message) {
  console.error(`✗ CHANGELOG.md: ${message}`);
  process.exit(1);
}

const { version } = JSON.parse(readFileSync(join(LIB, 'package.json'), 'utf8'));
const changelog = readFileSync(join(LIB, 'CHANGELOG.md'), 'utf8');

const heading = new RegExp(`^## \\[${version.replaceAll('.', '\\.')}\\] - (.*)$`, 'm').exec(
  changelog,
);
if (!heading) {
  fail(`no "## [${version}] - <date>" section for the version in package.json.`);
}
const date = heading[1].trim();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
  fail(`the ${version} section says "${date}", not a date. Set the release date (YYYY-MM-DD).`);
}

const start = heading.index + heading[0].length;
const end = changelog.slice(start).search(/^## /m);
const section = changelog.slice(start, end === -1 ? undefined : start + end);
if (!/^- /m.test(section)) {
  fail(`the ${version} section has no entries.`);
}

const notesFlag = process.argv.indexOf('--notes');
if (notesFlag !== -1) {
  const file = process.argv[notesFlag + 1];
  if (!file) {
    fail('--notes needs a file to write to.');
  }
  // The link definitions at the bottom of the file follow the last section; leave them out.
  writeFileSync(file, `${section.replace(/^\[[^\]]+\]: .*$/gm, '').trim()}\n`);
}

console.log(`✓ CHANGELOG.md documents ${version} (${date}).`);
