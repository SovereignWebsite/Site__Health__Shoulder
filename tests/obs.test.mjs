// Visit counting: sg-obs v1.4.1 byte for byte, its config as cl-1.observability set it, and only on the counted pages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import vm from 'node:vm';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const COUNTED = ['site/index.html', 'site/viewer/index.html', 'site/start/index.html', 'site/policy/index.html'];
const QUIET = ['site/admin/index.html', 'site/agents/index.html'];

test('sg-obs.js is v1.4.1 byte for byte (Site__Template__Observability client/v1.4.1, f393b7a)', () => {
  const h = createHash('sha256').update(readFileSync(join(root, 'site/assets/obs/sg-obs.js'))).digest('hex');
  assert.equal(h, '00243a8e32c03a6f9e3c2264c35f39f547a69ee61a736a99fd7fe4a01d454223');
});

test('the config is the template site.json with enabled true, and nothing that widens a note', () => {
  const box = { window: {} };
  vm.runInNewContext(read('site/assets/obs/config.js'), box);
  const c = JSON.parse(JSON.stringify(box.window.SG_OBS_CONFIG)); // out of the vm realm
  assert.equal(c.enabled, true);
  assert.equal(c.site, 'shoulder.health.sovereignweb.site');
  assert.deepEqual(c.hosts, ['shoulder.health.sovereignweb.site']);
  assert.equal(c.endpoint, 'https://dev.send.sgraph.ai');
  assert.equal(c.vault_id, 'ygcoo8ok');
  assert.equal(c.lanes.length, 8);
  assert.equal(c.recipient.fingerprint, 'sha256:8c5751b675905dde');
  assert.deepEqual([c.cap, c.event_cap, c.country, c.visitor, c.visitor_days], [4, 20, true, true, 30]);
  assert.deepEqual([c.about_url, c.privacy_url, c.pause_key], ['/policy/#counting', '/policy/', 'sg.obs.off']);
  assert.equal(c.about, undefined);
});

test('counted pages load config then sg-obs, deferred, with the panel; the others load neither', () => {
  for (const p of COUNTED) {
    const h = read(p);
    const a = h.indexOf('<script defer src="/assets/obs/config.js"></script>');
    const b = h.indexOf('<script defer src="/assets/obs/sg-obs.js"></script>');
    assert.ok(a > 0 && b > a, p);
    assert.ok(h.includes('<span data-sg-obs-panel></span>'), p);
    assert.ok(h.includes('href="/policy/#counting"'), p);
  }
  for (const p of QUIET) assert.ok(!read(p).includes('/assets/obs/'), p);
  assert.ok(read('site/policy/index.html').includes('<h2 id="counting">Counting visits</h2>'));
});

test('the policy says plainly what is counted, and no page claims "no tracking"', () => {
  const p = read('site/policy/index.html');
  assert.ok(p.includes('a random visitor code is kept in this browser and used only to count visits. It holds no name, no email address, no answer and no rating'));
  assert.ok(p.includes('Pause switch'));
  for (const f of ['site/index.html', 'site/viewer/index.html', 'site/start/index.html', 'site/policy/index.html']) {
    assert.ok(!/no tracking/i.test(read(f)), f);
  }
});

test('the policy names every query key sg-obs reads, and the viewer does not claim nothing is kept (review SH-R1, SH-R3)', () => {
  const js = read('site/assets/obs/sg-obs.js');
  const keys = [...js.matchAll(/q\.get\('([a-z_]+)'\)/g)].map((m) => m[1]);
  assert.ok(keys.length >= 3);
  const p = read('site/policy/index.html');
  for (const k of keys) assert.ok(p.includes(k === 'via' ? '<code>?via=</code>' : `<code>${k}</code>`), k);
  const v = read('site/viewer/index.html');
  assert.ok(!v.includes("No person's data is used or kept"));
  assert.ok(v.includes('visits to this page are counted (<a href="/policy/#counting">how</a>)'));
});

test('the core "never" line says what Dinis approved, in abp.json, the quality check and CLAUDE.md (SH-R2)', () => {
  const line = 'add a server or cookies, or tracking beyond the visit counting described at /policy/#counting (a random visitor code, nothing identifying)';
  const abp = JSON.parse(read('site/policy/abp.json'));
  assert.ok(abp.roles.keeper.never.includes(line));
  assert.ok(!abp.roles.keeper.never.includes('add a server, cookies or tracking'));
  assert.ok(read('.github/ci/quality.mjs').includes(JSON.stringify(line)));
  assert.ok(read('CLAUDE.md').includes('no tracking beyond the visit counting described at /policy/#counting'));
});
