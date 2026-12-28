import test from 'node:test';
import assert from 'node:assert/strict';
import { check } from './ui-review.mjs';
const evidence = '- UI-1440 — https://example.org/a\n- UI-390 — https://example.org/b';
const cases = [
  ['docs', ['docs/design-qa.md'], '', 0],
  ['missing evidence', ['app/auth.tsx'], '', 2],
  ['missing mobile', ['app/ui.tsx'], evidence.split('\n')[0], 1],
  ['both sizes', ['app/screens.css'], evidence, 0],
  ['mixed PR', ['app/layout.tsx', 'design/boards/Main.png','design/CHANGELOG.md'], evidence, 1],
  ['partial tokens', ['design/tokens.css'], '', 2],
  ['separate tokens PR', ['design/tokens.css','design/tokens.json','design/CHANGELOG.md'], '', 0],
  ['template placeholders', ['app/ui.tsx'], '- UI-1440 — ссылка\n- UI-390 — ссылка', 2],
];
for (const [name, files, body, count] of cases)
  test(name, () => assert.equal(check(files, body).length, count));
