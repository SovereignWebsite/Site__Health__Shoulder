// The shoulder model, the humerus pin and the head-centre landmark (tools/shoulder/build.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), 'utf8');
const model = JSON.parse(read('site/assets/models/shoulder-right.json'));
const parts = JSON.parse(read('site/assets/models/parts.json'));
const marks = JSON.parse(read('tools/shoulder/out/landmarks-shoulder.json'));

test('the model holds the two shown bones and five context bones, by BodyParts3D id and FMA', () => {
  const want = { scapula: ['FJ3384', 'FMA13395', 'shown'], clavicle: ['FJ3362', 'FMA13322', 'shown'], manubrium: ['FJ3290', 'FMA7486', 'context'],
    sternum_body: ['FJ3178', 'FMA7487', 'context'], rib1: ['FJ3334', 'FMA7857', 'context'], rib2: ['FJ3336', 'FMA7882', 'context'], rib3: ['FJ3338', 'FMA7909', 'context'] };
  assert.deepEqual(Object.keys(model.bones).sort(), Object.keys(want).sort());
  for (const [n, [id, fma, role]] of Object.entries(want)) {
    const b = model.bones[n];
    assert.deepEqual([b.id, b.fma, b.role], [id, fma, role], n);
    assert.equal(b.indices.length, b.triangles * 3, n);
    assert.equal(b.positions.length % 3, 0, n);
    assert.ok(Math.max(...b.indices) < b.positions.length / 3, n);
  }
  assert.equal(model.source.sha256, 'ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793');
});

test('the humerus is pinned to the shared v1 file on the cast host only', () => {
  assert.equal(parts.parts.length, 1);
  const h = parts.parts[0];
  assert.equal(h.sha256, '1a871005337642761a7c57deb98c79e0e105011b0c9b36302667282240029f91');
  assert.equal(h.url, 'https://skeleton.health.sovereignweb.site/cast/parts/humerus/right/v1/humerus-right.json'); // the full URL (SV-3)
  assert.equal(model.humerus.sha256, h.sha256);
  assert.equal(marks.mesh_sha256, h.sha256);
});

test('the viewer uses the fitted head centre, and the head sits against the glenoid', () => {
  const c = marks.landmarks.humeral_head_centre;
  assert.ok(read('site/viewer/viewer.mjs').includes(`const HEAD = [${c.point.join(', ')}];`));
  assert.ok(c.residual.rms_mm < 1, String(c.residual.rms_mm));
  const s = model.bones.scapula, q = s.scale;
  let best = Infinity;
  for (let i = 0; i < s.positions.length; i += 3) {
    best = Math.min(best, Math.hypot(s.positions[i] * q - c.point[0], s.positions[i + 1] * q - c.point[1], s.positions[i + 2] * q - c.point[2]));
  }
  const gap = best * 1000 - c.residual.radius_mm; // mm between the fitted head surface and the nearest scapula point
  assert.ok(gap > -1 && gap < 5, `gap ${gap.toFixed(1)} mm`);
});

test('the model file is recorded in LICENCES.json with its sha256, source and credit', () => {
  const l = JSON.parse(read('site/assets/models/LICENCES.json'));
  const f = l.files.find((x) => x.path === 'shoulder-right.json');
  const sha = createHash('sha256').update(readFileSync(join(root, 'site/assets/models/shoulder-right.json'))).digest('hex');
  assert.equal(f.sha256, sha); // an edited position fails here (SV-4)
  assert.equal(f.sha256, 'cfa8a76657d6b2fa7c7aeb57456ac883d39362f5eaee8306fc71b77cc45ecf9c');
  assert.equal(f.source_sha256, model.source.sha256);
  assert.equal(f.licence, 'CC BY 4.0');
  assert.ok(f.credit.startsWith('BodyParts3D'));
});

test('the vendored three.js files are unchanged from the npm package', () => {
  const sha = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex');
  for (const e of JSON.parse(read('site/assets/vendor/three/0.180.0/LICENCES.json'))) {
    assert.equal(sha(`site/assets/vendor/three/0.180.0/${e.asset}`), e.sha256, e.asset);
  }
});
