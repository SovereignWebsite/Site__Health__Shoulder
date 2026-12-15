"""Build site/assets/models/shoulder-right.json (right scapula, clavicle and faded chest-wall context, BodyParts3D 4.0)
and tools/shoulder/out/landmarks-shoulder.json (the humeral head centre, fitted on the family's shared humerus).

Run: python3 -I tools/shoulder/build.py <archive-folder> <humerus-right.json>
- <archive-folder> holds isa_BP3D_4.0_obj_99.zip (sha256 ac7d9ab0...4793), from
  https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/; the same OBJs are in health-shoulder-assets (docs/vault.md).
- <humerus-right.json> is health-skeleton-assets humerus/right/v1/humerus-right.json (sha256 1a871005...9f91).
Frame: the family's (Site__Health__Skeleton, Site__Health__Elbow): metres, Y up, +Z anterior, +X the body's left,
BodyParts3D's own origin kept (absolute), so these bones line up with the shared humerus without any offset.
No simplification: release 4.0 publishes only this reduced set. Needs Python 3 and numpy only.
"""
import hashlib, json, re, sys, zipfile
from pathlib import Path
import numpy as np

ARCHIVE_SHA = 'ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793'
HUMERUS_SHA = '1a871005337642761a7c57deb98c79e0e105011b0c9b36302667282240029f91'
BONES = [('scapula', 'FJ3384', 'shown'), ('clavicle', 'FJ3362', 'shown'), ('manubrium', 'FJ3290', 'context'),
         ('sternum_body', 'FJ3178', 'context'), ('rib1', 'FJ3334', 'context'), ('rib2', 'FJ3336', 'context'),
         ('rib3', 'FJ3338', 'context')]

folder, hum_path = Path(sys.argv[1]), Path(sys.argv[2])
archive = folder / 'isa_BP3D_4.0_obj_99.zip'
assert hashlib.sha256(archive.read_bytes()).hexdigest() == ARCHIVE_SHA, 'not the recorded archive'
assert hashlib.sha256(hum_path.read_bytes()).hexdigest() == HUMERUS_SHA, 'not the shared humerus v1'
z = zipfile.ZipFile(archive)

def to_frame(v):  # BodyParts3D mm (x left, y posterior, z up) -> metres, Y up, +Z anterior (as Elbow's build.py)
    v = np.asarray(v, float)
    return np.c_[v[..., 0], v[..., 2], -v[..., 1]] * 0.001

def read_obj(raw):
    V, F = [], []
    for line in raw.decode('utf8').splitlines():
        if line.startswith('v '):
            V.append([float(x) for x in line.split()[1:4]])
        elif line.startswith('f '):
            F.append([int(t.split('/')[0]) - 1 for t in line.split()[1:4]])
    return np.array(V), np.array(F, int)

out = dict(about='Right scapula and clavicle, with the manubrium, body of sternum and right ribs 1 to 3 as faded context, '
           'from BodyParts3D 4.0, unsimplified. Metres, Y up, +Z anterior, +X the body\'s left; BodyParts3D\'s origin '
           'kept (absolute), the same frame as the shared humerus. positions are integers: multiply by scale for metres. '
           'Built by tools/shoulder/build.py.',
           source=dict(archive='https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip',
                       sha256=ARCHIVE_SHA, licence='CC BY 4.0',
                       credit='BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International'),
           humerus=dict(path='health-skeleton-assets humerus/right/v1/humerus-right.json', sha256=HUMERUS_SHA),
           bones={})
for name, fj, role in BONES:
    path = next(p for p in z.namelist() if p.endswith('/' + fj + '.obj'))
    raw = z.read(path)
    head = raw[:900].decode('utf8')
    V, F = read_obj(raw)
    q = np.round(to_frame(V) * 1e4).astype(int)  # 0.1 mm steps
    out['bones'][name] = dict(id=fj, fma=re.search(r'Concept ID : (FMA\d+)', head)[1],
                              label=re.search(r'English name : (.*)', head)[1].strip(), role=role,
                              triangles=len(F), scale=1e-4, positions=q.ravel().tolist(), indices=F.ravel().tolist())

# Humeral head centre: a least-squares sphere fit to the articular surface of the shared humerus.
# Articular surface, approximated: vertices in the proximal 60 mm whose outward normal faces the glenoid side
# (medial, +X for the right arm, or upwards) by more than the shaft's direction; then refined to the points within
# 2 mm of the first sphere, twice. A geometric approximation, not a landmark from a paper. The centre is sensitive to
# these selection settings (cl-1.google.dev gen 8 found a looser selection moves it by 7.8 mm), so they are fixed here
# and recorded, with the fit before and after trimming, in the landmark's method and residual.
h = json.loads(hum_path.read_text())
HV = np.array(h['positions'], float).reshape(-1, 3) * h['scale']
HF = np.array(h['indices'], int).reshape(-1, 3)
n = np.zeros_like(HV)
fn = np.cross(HV[HF[:, 1]] - HV[HF[:, 0]], HV[HF[:, 2]] - HV[HF[:, 0]])
for k in range(3):
    np.add.at(n, HF[:, k], fn)
n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12
top = HV[:, 1].max()
prox = HV[:, 1] > top - 0.060
facing = n @ np.array([1.0, 0.6, 0]) / np.linalg.norm([1.0, 0.6, 0]) > 0.3
P = HV[prox & facing]

def sphere(P):
    A = np.c_[2 * P, np.ones(len(P))]
    sol = np.linalg.lstsq(A, (P ** 2).sum(1), rcond=None)[0]
    c = sol[:3]
    return c, float(np.sqrt(sol[3] + c @ c))

c, r = sphere(P)
first = dict(points=int(len(P)), rms_mm=round(float(np.sqrt(((np.linalg.norm(P - c, axis=1) - r) ** 2).mean())) * 1000, 2))
for _ in range(2):
    keep = np.abs(np.linalg.norm(P - c, axis=1) - r) < 0.002
    P = P[keep]
    c, r = sphere(P)
rms = float(np.sqrt(((np.linalg.norm(P - c, axis=1) - r) ** 2).mean()))
r6 = lambda v: [round(float(x), 6) for x in v]
landmarks = dict(
    about='Shoulder landmarks on the shared right humerus v1 (health-skeleton-assets humerus/right/v1/humerus-right.json), '
          'in its frame (metres, Y up, +Z anterior, +X the body\'s left, absolute). Owned by cl-1.health.shoulder@dinis; '
          'the v1 landmarks.json (cl-1.health.elbow) is unchanged.',
    mesh='humerus-right.json', mesh_sha256=HUMERUS_SHA,
    landmarks=dict(humeral_head_centre=dict(
        point=r6(c), by='cl-1.health.shoulder@dinis',
        method='least-squares sphere fit to the proximal 60 mm vertices whose normals face medially or upwards '
               '(normal . (1, 0.6, 0)/|.| > 0.3), refined twice to the points within 2 mm of the sphere; sensitive to these settings; tools/shoulder/build.py',
        residual=dict(radius_mm=round(r * 1000, 1), rms_mm=round(rms * 1000, 2), points=int(len(P)),
                      before_trimming=first))),
    tools=dict(python=sys.version.split()[0], numpy=np.__version__))
root = Path(__file__).resolve().parents[2]
(root / 'site/assets/models').mkdir(parents=True, exist_ok=True)
(root / 'site/assets/models/shoulder-right.json').write_text(json.dumps(out, separators=(',', ':')) + '\n')
(root / 'tools/shoulder/out').mkdir(exist_ok=True)
(root / 'tools/shoulder/out/landmarks-shoulder.json').write_text(json.dumps(landmarks, indent=1) + '\n')
print(json.dumps(landmarks['landmarks'], indent=1))
print({k: v['triangles'] for k, v in out['bones'].items()})
