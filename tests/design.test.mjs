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
  const walk = (d) => readdirSync(join(root, d), { withFileTypes: true }).flatMap((e) => {
    const p = join(d, e.name);
    if (e.isDirectory()) return p === join('site', 'family') ? [] : walk(p);
    return e.name.endsWith('.css') ? [p] : [];
  });
  const sheets = walk('site');
  assert.ok(sheets.length > 3);
  for (const f of sheets) {
    const css = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(!css.includes('.health-sites'), f);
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

test('the guide focus ring stays off the family bar (review SD-R2: rust on teal is about 1.6:1)', () => {
  const css = read('site/assets/guide.css').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]*):focus-visible[^{}]*\{/g)) {
    const sel = m[1].trim();
    assert.match(sel, /:is\(header\.guide-head,main,\.family-credit\)\s*$/, sel);
  }
  assert.ok(css.includes(':is(header.guide-head,main,.family-credit) :focus-visible'));
});
