// The health family (Site__Health 3b60e77 overlay/files/family) and the strict CSP on every page.
// After Site__Health__Ankle a8c51e8 (review ANK-1 and ANK-2, cl-1.google.dev gen 7) and Site__Health__Supplements c75a958.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const sha = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex');
const pages = (dir) => readdirSync(join(root, dir)).flatMap((n) => {
  const p = join(dir, n);
  return statSync(join(root, p)).isDirectory() ? pages(p) : n === 'index.html' ? [p] : [];
});
const all = pages('site');

test('the family files are byte for byte Site__Health 924e835', () => {
  assert.equal(sha('site/family/family.json'), '85464596b2071920eb3ea8962386caaa471eb24322b1c1dd8c5cb764e01871a7');
  assert.equal(sha('site/family/health-family.mjs'), '282ad6929e2d03b08c6cc59c3ca73f3754983c30538f86d41ccc05c3f06b8fea');
  assert.equal(sha('site/family/health-family.css'), '74939987f5257e38b41e9545583fa2ba53df7ce7ca0682db7cf6fbea22ba29c6');
  assert.equal(sha('site/family/fonts/DMSans_400Regular.woff'), '526a747ed43de2b823a6678ca214cb691be0a75b9ed8fc40cd92e8809b881427');
  assert.equal(sha('site/family/fonts/DMSans_700Bold.woff'), '0d9f38fa8d524dacae577263afa3df290c80deef2ae0b0c211800013881c4a79');
  assert.equal(sha('site/family/fonts/OFL.txt'), '9af36190332437f5ecd09974de43c1f7c77a310a996cdd8ceb25628b458840e1');
});

test('every page carries one family bar, and nothing links My Knee Score', () => {
  assert.ok(all.length >= 5, String(all.length));
  for (const p of all) {
    const h = read(p);
    assert.ok(h.includes('<link rel="stylesheet" href="/family/health-family.css">'), p);
    assert.ok(h.includes('<script type="module" src="/family/health-family.mjs"></script>'), p);
    assert.equal(h.split('<nav class="health-sites" aria-label="Health family" data-health-family></nav>').length, 2, p);
    assert.ok(!h.toLowerCase().includes('mykneescore'), p);
  }
});

test('the home page lists the family: live sites linked, the others named but not linked', () => {
  const h = read('site/index.html');
  const start = h.indexOf('<h2>Health family</h2>');
  assert.ok(start > 0);
  const sec = h.slice(start, h.indexOf('</ul>', start));
  for (const s of JSON.parse(read('site/family/family.json')).sites) {
    assert.ok(sec.includes(s.name), s.id);
    assert.equal(sec.includes(`href="${s.url}"`), s.live === true, s.id);
  }
});

const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'; font-src 'self'";
// The viewer alone may also fetch the shared humerus from the cast host: exactly that origin, no wildcard (gen 8 CK-1).
const VIEWER_CSP = CSP.replace("connect-src 'self';", "connect-src 'self' https://skeleton.health.sovereignweb.site;");

// Pages that count visits (sg-obs) also connect to its vault host, and nothing else (cl-1.observability, 16 Dec 2026).
const COUNTED = ['site/index.html', 'site/viewer/index.html', 'site/start/index.html', 'site/policy/index.html'];

test('every page has one strict CSP and no inline style, script or handler', () => {
  for (const p of all) {
    const h = read(p);
    assert.equal((h.match(/http-equiv="Content-Security-Policy"/g) || []).length, 1, p);
    const csp = h.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/);
    assert.ok(csp, p);
    const counted = COUNTED.some((c) => p.endsWith(c));
    const want = p.endsWith('site/viewer/index.html') ? VIEWER_CSP : CSP;
    assert.equal(csp[1], counted ? want.replace(/connect-src ([^;]*);/, "connect-src $1 https://dev.send.sgraph.ai;") : want, p); // the whole value (SH-1)
    assert.ok(!/<style[\s>]/.test(h) && !/\sstyle="/.test(h) && !/\son[a-z]+="/.test(h), p);
    for (const m of h.matchAll(/<script\b([^>]*)>/g)) assert.match(m[1], /\ssrc="/, p);
  }
});
