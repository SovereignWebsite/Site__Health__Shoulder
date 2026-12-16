// The shoulder rig (site/viewer/rig.mjs): names, order, limits, and the sign of each coordinate (plan step 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ARM, clamp } from '../site/viewer/rig.mjs';

const rot = (v, [x, y, z], deg) => { // Rodrigues' rotation of v about a unit axis
  const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), d = x * v[0] + y * v[1] + z * v[2];
  const cr = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]];
  return v.map((vi, i) => vi * c + cr[i] * s + [x, y, z][i] * d * (1 - c));
};
const near = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 1e-9);
const DOWN = [0, -1, 0], FORWARD = [0, 0, 1], LEFT = [1, 0, 0]; // family frame

test('names, order and Rajagopal 2016 limits', () => {
  assert.deepEqual(ARM.map((c) => c.id), ['arm_flex_r', 'arm_add_r', 'arm_rot_r']);
  assert.deepEqual(ARM.map((c) => [c.min, c.max]), [[-90, 90], [-120, 90], [-90, 90]]);
  assert.equal(clamp(ARM[1], -200), -120);
  assert.equal(clamp(ARM[0], 120), 90);
  const page = readFileSync(new URL('../site/viewer/index.html', import.meta.url), 'utf8');
  for (const c of ARM) assert.match(page, new RegExp(`min="${c.min}" max="${c.max}" value="0" id="${c.input}"`), c.id);
});

test('signs: +flexion takes the arm forwards, +adduction towards the midline, +internal rotation turns the forearm in', () => {
  assert.ok(near(rot(DOWN, ARM[0].axis, 90), FORWARD));
  assert.ok(near(rot(DOWN, ARM[1].axis, 90), LEFT)); // the body's left is medial for the right arm
  assert.ok(near(rot(DOWN, ARM[1].axis, -90), [-1, 0, 0])); // abduction: out to the right side
  assert.ok(near(rot(FORWARD, ARM[2].axis, 90), LEFT)); // forearm forward (elbow at 90) turns medially
});

test('order is humerus-fixed Z, X, Y: flexion first, then adduction about the flexed arm', () => {
  // viewer.mjs multiplies the matrices in ARM order (R_flex * R_add * R_rot), so adduction turns about the
  // already-flexed arm. 90 flexion then 90 adduction: the forward-pointing arm swings to the midline (LEFT).
  // The other order (adduction about the trunk's axis) would leave it pointing forwards.
  assert.ok(near(rot(rot(DOWN, ARM[1].axis, 90), ARM[0].axis, 90), LEFT));
  assert.ok(near(rot(rot(DOWN, ARM[0].axis, 90), ARM[1].axis, 90), FORWARD));
  const v = readFileSync(new URL('../site/viewer/viewer.mjs', import.meta.url), 'utf8');
  assert.match(v, /inputs\.forEach\(\(input,i\)=>\{[\s\S]*?arm\.matrix\.multiply\(new THREE\.Matrix4\(\)\.makeRotationAxis\(\s*new THREE\.Vector3\(\.\.\.ARM\[i\]\.axis\)/);
});
