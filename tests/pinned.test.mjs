// The hash check on the shared humerus (site/viewer/pinned.mjs), driven by a fake fetch (review SV-1, SV-2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { loadPinned, FETCH_OPTIONS } from '../site/viewer/pinned.mjs';

const body = Buffer.from(JSON.stringify({ id: 'FJ3368', positions: [1, 2, 3], indices: [0, 0, 0], scale: 1e-4 }));
const part = { url: 'https://skeleton.health.sovereignweb.site/cast/parts/humerus/right/v1/humerus-right.json',
  sha256: createHash('sha256').update(body).digest('hex') };
const fake = (bytes, calls, init = { status: 200 }) => async (url, opts) => {
  calls.push({ url, opts });
  return new Response(bytes, init);
};

test('good bytes: fetched once with the exact URL and options, then parsed', async () => {
  const calls = [];
  const got = await loadPinned(part, { fetchImpl: fake(body, calls) });
  assert.equal(got.id, 'FJ3368');
  assert.deepEqual(calls, [{ url: part.url, opts: { credentials: 'omit', mode: 'cors', redirect: 'error' } }]);
  assert.deepEqual({ ...FETCH_OPTIONS }, { credentials: 'omit', mode: 'cors', redirect: 'error' });
});

test('one byte changed: stops with a sha256 mismatch before parsing', async () => {
  const bad = Buffer.from(body); bad[bad.length - 2] ^= 1;
  let parsed = 0;
  await assert.rejects(loadPinned(part, { fetchImpl: fake(bad, []), parse: () => { parsed++; return {}; } }), /sha256 mismatch/);
  assert.equal(parsed, 0);
});

test('a network error or a redirect refusal: stops before parsing', async () => {
  let parsed = 0;
  const parse = () => { parsed++; return {}; };
  await assert.rejects(loadPinned(part, { fetchImpl: async () => { throw new TypeError('Failed to fetch'); }, parse }), /Failed to fetch/);
  await assert.rejects(loadPinned(part, { fetchImpl: fake(body, [], { status: 404 }), parse }), /HTTP 404/);
  assert.equal(parsed, 0);
});

test('the right bytes with a different pin also stop', async () => {
  await assert.rejects(loadPinned({ ...part, sha256: '0'.repeat(64) }, { fetchImpl: fake(body, []) }), /sha256 mismatch/);
});
