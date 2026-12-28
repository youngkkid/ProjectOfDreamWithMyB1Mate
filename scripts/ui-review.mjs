import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function check(paths, body = '') {
  const ui = paths.some(path => /^(app|public|components|styles|src)\//.test(path) || /\.(css|scss|tsx|jsx)$/.test(path) && !path.startsWith('design/'));
  const design = paths.some(path => path.startsWith('design/'));
  const errors = [];
  if (design && ui) errors.push('Separate UI and design/** changes into different PRs.');
  if (design && !paths.includes('design/CHANGELOG.md')) errors.push('Update design/CHANGELOG.md.');
  if (paths.includes('design/tokens.css') !== paths.includes('design/tokens.json'))
    errors.push('Update tokens.css and tokens.json together.');
  if (ui) {
    const lines = body.split(/\r?\n/);
    for (const width of [1440, 390]) {
      const prefix = 'UI-' + width;
      if (!lines.some(line => line.replace(/^\s*[-*]?\s*/, '').startsWith(prefix + ' ') && /https:\/\/[^\s)]+/.test(line)))
        errors.push('Add ' + prefix + ' and an HTTPS comparison link on the same line.');
    }
  }
  return errors;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [base, head, description] = process.argv.slice(2);
  if (!base || !head || !description) throw new Error('Usage: node scripts/ui-review.mjs BASE HEAD PR_BODY_FILE');
  const paths = execFileSync('git', ['diff', '--name-only', '--no-renames', '-z', '--end-of-options', base + '...' + head, '--'], {encoding: 'utf8'}).split('\0').filter(Boolean);
  for (const error of check(paths, readFileSync(description, 'utf8'))) {
    console.error(error);
    process.exitCode = 1;
  }
}
