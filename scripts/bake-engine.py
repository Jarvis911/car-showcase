"""Rebuild engine occlusion after changing the mesh. Requires numpy and embreex."""
import subprocess
import sys
from pathlib import Path

import numpy as np
from embreex import rtcore_scene
from embreex.mesh_construction import TriangleMesh

root = Path(__file__).resolve().parents[1]
data = memoryview(subprocess.check_output(['node', root / 'scripts/engine-mesh.mjs', *sys.argv[1:]]))


def read(dtype, count):
    global data
    arr = np.frombuffer(data, dtype, int(count))
    data = data[arr.nbytes:]
    return arr


def group():
    vertices, normals, faces = [], [], []
    albedo = []
    base = 0
    while True:
        n, indices = map(int, read('u4', 2))
        if not n:
            break
        albedo.append(np.full(indices//3,read("f4",1)[0],"f4"))
        vertices.append(read('f4', n * 3).reshape(-1, 3))
        normals.append(read('f4', n * 3).reshape(-1, 3))
        faces.append(read('i4', indices).reshape(-1, 3) + base)
        base += n
    return np.vstack(vertices), np.vstack(normals), np.vstack(faces), np.concatenate(albedo)


def bake(target, other, strength, samples=64):
    scene = rtcore_scene.EmbreeScene()
    meshes, materials = [], []
    for points, _, faces, albedo in [target, *other]:
        meshes.append(TriangleMesh(scene, points, faces))
        materials.append(albedo)
    offsets = np.cumsum([0]+[len(m) for m in materials],dtype='i4')
    reflectance = np.concatenate([*materials, np.zeros(1,"f4")])
    p, n, _, _ = target
    # Merge vertices at seams before tracing a cosine weighted hemisphere.
    unique, reverse = np.unique(np.round(np.column_stack((p, n)), 4), axis=0, return_inverse=True)
    n = np.ascontiguousarray(unique[:, 3:])
    origins = unique[:, :3] + n * .65
    occ = np.zeros(len(n))
    print(len(p), 'vertices,', len(n), 'samples per direction', flush=True)
    for i in range(samples):
        y = (i + .5) * 2 / samples - 1
        r, a = np.sqrt(1 - y*y), i * 2.39996323
        d = np.tile(np.array([r*np.cos(a), y, r*np.sin(a)], 'f4'), (len(n), 1))
        dot = np.einsum('ij,ij->i', d, n)
        d[dot < 0] *= -1
        hit = scene.run(origins, d, query='INTERSECT',output=1)
        dist = hit['tfar']
        # Approximate a single diffuse bounce in a neutral studio with a
        # bright ceiling. Back faces are two-sided for thin metal shrouds.
        normal = hit['Ng']
        facing = np.einsum('ij,ij->i',normal,d)
        up = -np.sign(facing)*normal[:,1]/np.sqrt(np.einsum('ij,ij->i', normal, normal)+1e-22)
        index = offsets[hit['geomID']] + hit['primID']
        albedo = reflectance[np.where(hit['geomID']<0,-1,index)]
        bounce = albedo * (.47 + .34*up)
        occ += np.abs(dot) * np.clip(1 - dist / 182, 0, 1) ** 2 * (1-bounce)
    light = np.clip(1 - strength * 2 * occ / samples, .17, 1) ** 1.55
    return np.round(255 * light[reverse]).astype('u1').tobytes()


if '--garage' in sys.argv:
    vehicle = sys.argv[-1]
    crank, cast, service, cover, drive, bay = (group() for _ in range(6))
    (root / 'public/tour' / (vehicle + '.ao')).write_bytes(
        bake(crank, [], .72, 32) +
        bake(cast, [], .84, 32) +
        bake(service, [cast], .9, 32) +
        bake(cover, [cast, service], .92, 32) +
        bake(drive, [cast, service], .76, 32) +
        bake(bay,[cast,service,cover,drive],.92,32)
    )
elif '--bays' in sys.argv:
    (root / 'src/bays/shading.ao').write_bytes(
        b''.join(bake(group(), [], strength) for strength in [.80, .67, .73, .68])
    )
else:
    base, plenum, cover, core = (group() for _ in range(4))
    (root / 'src/engine/shading.ao').write_bytes(
        bake(base, [], .86) + bake(plenum, [base, cover], .92) +
        bake(cover, [base], .86) + bake(core, [base], .68)
    )
