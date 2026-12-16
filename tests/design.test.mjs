// cg-1 PR #2 (Field Guide identity) with keeper fixes: the family bar is the family file's alone,
// local styles stay out of /family/, and every new asset has its licence and hash beside it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');

test('no stylesheet outside /family/ restyles the family bar (teal band, no generated text; hub F1, F2)', () => {
  const dirs = ['site/assets', 'site/viewer', 'site/policy', 'site'];
  for (const d of dirs) {
    for (const f of readdirSync(join(root, d)).filter((n) => n.endsWith('.css'))) {
      const css = read(join(d, f)).replace(/\/\*[\s\S]*?\*\//g, '');
      assert.ok(!css.includes('.health-sites'), `${d}/${f}`);
    }
  }
});

test('brand.svg matches its licence record, and no unused mark ships', () => {
  const lic = JSON.parse(read('site/assets/brand.LICENCES.json'));
  assert.equal(lic.asset, 'brand.svg');
  assert.equal(lic.licence, 'CC BY 4.0');
  assert.equal(createHash('sha256').update(readFileSync(join(root, 'site/assets/brand.svg'))).digest('hex'), lic.sha256);
  assert.ok(!existsSync(join(root, 'site/assets/pulse.svg')));
});

test('home and viewer load the guide styles and the site mark; the home page keeps its Field notes', () => {
  for (const p of ['site/index.html', 'site/viewer/index.html']) {
    const h = read(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/guide.css">'), p);
    assert.ok(h.includes('<link rel="icon" type="image/svg+xml" href="/assets/brand.svg">'), p);
    assert.ok(h.includes('<header class="top guide-head">'), p);
  }
  assert.ok(read('site/index.html').includes('<small>Field notes</small>'));
});
