// The shoulder viewer, v0.1: the right scapula, clavicle and faded chest-wall context (BodyParts3D 4.0, built by
// tools/shoulder/build.py) and the health family's shared right humerus, loaded from the Skeleton site and checked
// against its sha256 pin in /assets/models/parts.json before it is parsed. Rotation about the fitted head, fixed girdle.
// Everything runs in the browser; nothing is stored. Orbit and picking follow Site__Health__Elbow's viewer.
import * as THREE from '../assets/vendor/three/0.180.0/three.module.min.js';
import { loadPinned } from './pinned.mjs';
import { ARM, clamp } from './rig.mjs';

const MODEL = '../assets/models/shoulder-right.json';
const PARTS = '../assets/models/parts.json';
// The humeral head centre, fitted by tools/shoulder/build.py (tools/shoulder/out/landmarks-shoulder.json).
const HEAD = [-0.163247, 1.313979, 0.075313];
const $ = (id) => document.getElementById(id);
const status = $('status'), picked = $('picked');

const canvas = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
// The studio stage supplies the light and dark backgrounds.
const camera = new THREE.PerspectiveCamera(35, 1, 0.005, 5);
scene.add(new THREE.HemisphereLight(0xfffbf0, 0x3a3a36, 1.6));
const key = new THREE.DirectionalLight(0xffffff, 1.6);
key.position.set(-0.6, 1, 1.2);
scene.add(key);
const fill = new THREE.DirectionalLight(0xffffff, 0.5);
fill.position.set(1, -0.3, -0.8);
scene.add(fill);

const meshes = {};
const info = {};
const colours = { scapula: 0xe8dfcc, clavicle: 0xd9cfb6, humerus: 0xcfdcc8 };
const names = {
  scapula: 'Right scapula (shoulder blade)', clavicle: 'Right clavicle (collarbone)', humerus: 'Right humerus (upper arm bone)',
  manubrium: 'Manubrium (top of the breastbone)', sternum_body: 'Body of the sternum (breastbone)',
  rib1: 'Right first rib', rib2: 'Right second rib', rib3: 'Right third rib',
};

function geometry(bone) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(bone.positions.length);
  for (let i = 0; i < p.length; i++) p[i] = bone.positions[i] * bone.scale;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setIndex(bone.indices);
  g.computeVertexNormals();
  return g;
}

function addBone(name, bone, context) {
  const material = new THREE.MeshStandardMaterial({
    color: context ? 0xbfb8a8 : colours[name], roughness: 0.75, metalness: 0,
    transparent: context, opacity: context ? 0.28 : 1, depthWrite: !context,
  });
  const m = new THREE.Mesh(geometry(bone), material);
  m.name = name;
  m.userData.context = context;
  meshes[name] = m;
  info[name] = bone;
  scene.add(m);
}

// Orbit about a target: drag to turn, wheel or pinch to zoom. No library.
const orbit = { yaw: 0, pitch: 0, dist: 0.5, target: new THREE.Vector3(...HEAD) };
function placeCamera() {
  const cp = Math.cos(orbit.pitch);
  camera.position.set(
    orbit.target.x + orbit.dist * cp * Math.sin(orbit.yaw),
    orbit.target.y + orbit.dist * Math.sin(orbit.pitch),
    orbit.target.z + orbit.dist * cp * Math.cos(orbit.yaw));
  camera.lookAt(orbit.target);
  render();
}
// Frame: +X the body's left, +Y up, +Z anterior. The right shoulder sits at -X; its lateral side faces -X.
const views = {
  front: { yaw: 0, pitch: 0.08, dist: 0.55 },
  back: { yaw: Math.PI, pitch: 0.08, dist: 0.55 },
  side: { yaw: -Math.PI / 2, pitch: 0.08, dist: 0.55 },
  above: { yaw: 0, pitch: 1.45, dist: 0.5 },
  glenoid: { yaw: -Math.PI / 2 + 0.35, pitch: 0.05, dist: 0.2 },
};
function setView(name) {
  const v = views[name];
  Object.assign(orbit, { yaw: v.yaw, pitch: v.pitch, dist: v.dist });
  orbit.target.set(...HEAD);
  if (name !== 'glenoid') orbit.target.x += 0.03; // a little towards the midline, so the clavicle and scapula fit
  if (meshes.humerus) {
    const fade = name === 'glenoid';
    Object.assign(meshes.humerus.material, { transparent: fade, opacity: fade ? 0.15 : 1, depthWrite: !fade });
    meshes.humerus.material.needsUpdate = true;
  }
  for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', String(b.dataset.view === name));
  placeCamera();
}

const pointers = new Map();
let dragged = 0, pinch = 0;
const setPointer = (id, xy) => { const n = pointers.size; if (xy) pointers.set(id, xy); else pointers.delete(id); if (pointers.size !== n) pinch = 0; };
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  setPointer(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 1) dragged = 0;
});
canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId)) return;
  if (e.pointerType === 'mouse' && e.buttons === 0) { setPointer(e.pointerId, null); return; }
  if (pointers.size > 2) return;
  const [x, y] = pointers.get(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch && d) orbit.dist = Math.max(0.06, Math.min(1.5, orbit.dist * pinch / d));
    pinch = d; dragged += 10;
  } else {
    orbit.yaw -= (e.clientX - x) * 0.008;
    orbit.pitch = Math.max(-1.5, Math.min(1.5, orbit.pitch + (e.clientY - y) * 0.008));
    dragged += Math.abs(e.clientX - x) + Math.abs(e.clientY - y);
  }
  placeCamera();
});
const lift = (e) => setPointer(e.pointerId, null);
canvas.addEventListener('pointerup', (e) => { if (dragged < 6 && pointers.size === 1 && pointers.has(e.pointerId)) pick(e); lift(e); });
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('lostpointercapture', lift);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); orbit.dist = Math.max(0.06, Math.min(1.5, orbit.dist * Math.exp(e.deltaY * 0.001))); placeCamera(); }, { passive: false });

// Click or tap a bone to name it. Faded bones can be picked too, behind the main ones.
const ray = new THREE.Raycaster();
function pick(e) {
  const r = canvas.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
  const hits = ray.intersectObjects(Object.values(meshes));
  const hit = hits.find((h) => !h.object.userData.context && h.object.material.opacity === 1) || hits[0];
  for (const m of Object.values(meshes)) m.material.emissive.setHex(0x000000);
  if (!hit) { picked.textContent = 'Nothing picked.'; render(); return; }
  const n = hit.object.name, b = info[n];
  hit.object.material.emissive.setHex(0x2f4a3a);
  picked.textContent = `${names[n]}: ${b.fma}, BodyParts3D ${b.id}`;
  render();
}

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}
function render() { resize(); renderer.render(scene, camera); }
window.addEventListener('resize', render);

async function main() {
  let data, parts;
  try {
    // The home page shows the scapula and clavicle only, so it fetches the model alone (gen 8, SH4 info).
    const urls = document.querySelector('#arm-flex') ? [MODEL, PARTS] : [MODEL];
    [data, parts] = await Promise.all(urls.map(async (u) => (await fetch(u, { credentials: 'omit' })).json()));
  } catch { status.textContent = 'The bones did not load. Try reloading the page.'; return; }
  for (const [name, bone] of Object.entries(data.bones)) addBone(name, bone, bone.role === 'context');
  for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => setView(b.dataset.view));
  setView('front');
  if (!document.querySelector('#arm-flex')) { status.textContent = ''; return; }
  status.textContent = 'Loading the shared humerus from the Skeleton site.';
  const part = parts.parts.find((p) => p.id === 'humerus/right/v1');
  try {
    const h = await loadPinned(part);
    addBone('humerus', h, false);
    wireShoulder(meshes.humerus);
    status.textContent = '';
    setView('front');
  } catch (err) {
    status.textContent = `The shared humerus did not load (${err.message}), so it is not shown. The scapula and clavicle are.`;
    render();
  }
}
main();

// Axes, order and limits: rig.mjs (OpenSim +X forward, +Y up, +Z right; family +X left, +Y up, +Z forward).
// Compose body-fixed rotations about the fitted centre. The girdle stays fixed.
function wireShoulder(arm) {
  const inputs = ARM.map((c) => $(c.input))
  const toHead = new THREE.Matrix4().makeTranslation(...HEAD)
  const fromHead = toHead.clone().invert()
  arm.matrixAutoUpdate = false
  function update(){
    arm.matrix.copy(toHead)
    inputs.forEach((input,i)=>{
      $(input.id+'-out').value = input.value+'°'
      arm.matrix.multiply(new THREE.Matrix4().makeRotationAxis(
        new THREE.Vector3(...ARM[i].axis), THREE.MathUtils.degToRad(clamp(ARM[i], input.valueAsNumber))))
    })
    arm.matrix.multiply(fromHead)
    arm.matrixWorldNeedsUpdate = true
    render()
  }
  for(const input of inputs){ input.disabled=false; input.addEventListener('input',update) }
  $('neutral').disabled=false
  $('neutral').onclick=()=>{for(const input of inputs) input.value='0';update()}
  update()
}
