// Checks that a pushed tag may release: `node scripts/check-release.mjs <tag>`. The release
// workflow (.github/workflows/release.yml) runs it first, on the tagged commit.
//
// - The tag is `v<version>`, the version in projects/kawai-ui/package.json.
// - The tagged commit is on master (origin/master contains it), so a tag on a feature branch
//   never publishes.
// - npm doesn't have that version yet. If it does, nothing is published and this still exits 0
//   (re-tagging an old release, such as v0.1.0, isn't an error); `publish=false` says so.
//
// Writes `version` and `publish` to $GITHUB_OUTPUT when it is set. Exits 1 when the tag may not
// release.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function git(...args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
}

function output(values) {
  if (!process.env.GITHUB_OUTPUT) {
    return;
  }
  const lines = Object.entries(values).map(([key, value]) => `${key}=${value}\n`);
  appendFileSync(process.env.GITHUB_OUTPUT, lines.join(''));
}

const tag = process.argv[2];
if (!tag) {
  fail('usage: node scripts/check-release.mjs <tag>');
}

const { name, version } = JSON.parse(
  readFileSync(join(ROOT, 'projects/kawai-ui/package.json'), 'utf8'),
);
if (tag !== `v${version}`) {
  fail(`tag ${tag} doesn't match the version in projects/kawai-ui/package.json (v${version}).`);
}
console.log(`✓ ${tag} matches the package version.`);

try {
  git('fetch', '--quiet', 'origin', 'master');
} catch {
  fail('could not fetch origin/master to check the tagged commit is on it.');
}
try {
  git('merge-base', '--is-ancestor', 'HEAD', 'origin/master');
} catch {
  fail(`${tag} (${git('rev-parse', '--short', 'HEAD')}) isn't on master. Tag a commit on master.`);
}
console.log(`✓ ${tag} is on master.`);

let published = '';
try {
  published = execFileSync('npm', ['view', `${name}@${version}`, 'version'], {
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
} catch (error) {
  // E404 is the expected answer for a new version; anything else means npm couldn't be asked.
  if (!String(error.stderr).includes('E404')) {
    fail(`npm view ${name}@${version} failed:\n${error.stderr}`);
  }
}
if (published === version) {
  console.log(`- ${name}@${version} is already on npm: nothing to publish.`);
  output({ version: version, publish: 'false' });
} else {
  console.log(`✓ ${name}@${version} isn't on npm yet.`);
  output({ version: version, publish: 'true' });
}
