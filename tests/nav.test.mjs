// The second navigation level (cg-1 PR #3, brief 2a F4): every page under the family bar carries this site's own
// menu from site/family/family.json (the hub's copy), the current page marked, and tools/build_local.py changes nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const pages = (d) => readdirSync(join(root, d)).flatMap((n) => {
  const p = join(d, n);
  if (p === join('site', 'family')) return [];
  return statSync(join(root, p)).isDirectory() ? pages(p) : n === 'index.html' ? [p] : [];
});
const family = JSON.parse(read('site/family/family.json'));
const menu = family.sites.find((s) => s.id === 'shoulder').menu;

test('every page under the family bar carries the hub menu for this site, in order, with the current page marked', () => {
  const withBar = pages('site').filter((p) => read(p).includes('data-health-family'));
  assert.ok(withBar.length >= 6, String(withBar.length));
  for (const p of withBar) {
    const h = read(p);
    const nav = h.match(/<nav class="own local-links" aria-label="This site">(.*?)<\/nav>/s);
    assert.ok(nav, p);
    const links = [...nav[1].matchAll(/<a href="([^"]+)"( aria-current="page")?>([^<]+)<\/a>/g)];
    assert.deepEqual(links.map((m) => [m[3], m[1]]), menu.links, p);
    const here = '/' + p.replace(/^site\//, '').replace(/index\.html$/, '');
    for (const m of links) assert.equal(Boolean(m[2]), m[1] === here, `${p} ${m[1]}`);
    assert.ok(h.includes(`<a class="clinic" href="${menu.clinic[1]}">${menu.clinic[0]} <span aria-hidden="true">↗</span></a>`), p);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/local-nav.css">'), p);
  }
  assert.ok(!existsSync(join(root, 'tools/local-menu.json')), 'the menu has one source: family.json');
});

test('tools/build_local.py --check finds every page up to date, and writes nothing (review note)', () => {
  const before = pages('site').map((p) => read(p)).join('\n');
  execFileSync('python3', ['-I', join(root, 'tools/build_local.py'), '--check']);
  assert.equal(pages('site').map((p) => read(p)).join('\n'), before);
});

test('local-nav.css does not restyle the family bar', () => {
  assert.ok(!read('site/assets/local-nav.css').replace(/\/\*[\s\S]*?\*\//g, '').includes('.health-sites'));
});
