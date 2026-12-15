"""Blender: edit rest positions while preserving GLB skin, shaders and clips.

Run from the checkout root. See assets/README.md. Only the five bundled
uncompressed, indexed triangle meshes are supported. Do not remesh.
"""
import argparse
import hashlib
import json
from pathlib import Path
import struct
import sys

import bpy
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / 'assets'
OUT = ROOT / 'editable'


def require(test, reason):
    if not test:
        raise ValueError(reason)


def read_array(doc, data, index, kind):
    a = doc['accessors'][index]
    view = doc['bufferViews'][a['bufferView']]
    require(view['buffer'] == 0 and 'sparse' not in a and 'byteStride' not in view, 'Unsupported buffer layout')
    require(a['type'] == kind, kind)
    dtype = {5123: '<u2', 5125: '<u4'} if kind == 'SCALAR' else {5126: '<f4'}
    offset = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    count = a['count'] * (1 if kind == 'SCALAR' else 3)
    return np.frombuffer(data, dtype[a['componentType']], count, offset).reshape(-1, 3)


def export(part, points, faces, digest):
    mesh = bpy.data.meshes.new(part)
    # Convert glTF Y up to Blender Z up. No importer, hence no welding or sorting.
    coords = points[:, [0, 2, 1]].copy()
    coords[:, 1] *= -1
    mesh.from_pydata(coords.tolist(), [], faces.tolist())
    mesh.polygons.foreach_set('use_smooth', np.ones(len(faces), dtype=bool))
    ids = mesh.attributes.new('source_id', 'INT', 'POINT')
    ids.data.foreach_set('value', np.arange(len(points), dtype=np.int32))
    mesh.update()
    obj = bpy.data.objects.new(part, mesh)
    obj['source_sha256'] = digest
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)


def apply(part, points, faces, normals, digest):
    obj = bpy.data.objects.get(part)
    require(obj and obj.type == 'MESH' and obj.get('source_sha256') == digest, 'Export again from this version of ' + part)
    require(not obj.modifiers and not obj.data.shape_keys and obj.matrix_world.is_identity,
            'Edit the base mesh only. Remove modifiers, shape keys and object transforms.')
    mesh = obj.data
    ids = mesh.attributes.get('source_id')
    require(ids and len(ids.data) == len(points) == len(mesh.vertices), 'Vertex count changed')
    order = np.empty(len(points), dtype=np.int32)
    ids.data.foreach_get('value', order)
    require(np.array_equal(order, np.arange(len(points))), 'Vertex order changed')
    require(len(mesh.loops) == faces.size and len(mesh.polygons) == len(faces), 'Face count changed')
    loops = np.empty(faces.size, dtype=np.int32)
    mesh.loops.foreach_get('vertex_index', loops)
    require(np.array_equal(loops, faces.ravel()), 'Topology changed')
    coords = np.empty_like(points)
    mesh.vertices.foreach_get('co', coords.ravel())
    require(np.isfinite(coords).all(), 'Non-finite vertex')
    coords = coords[:, [0, 2, 1]]
    coords[:, 2] *= -1
    changed = (coords != points).any(axis=1)
    print(part, int(changed.sum()), 'moved vertices')
    if not changed.any():
        return False
    # Only vertices touching modified triangles need updated normals.
    # Keep all other authored normals and the complete rest of the BIN intact.
    affected = np.unique(faces[changed[faces].any(axis=1)])
    n = np.empty_like(points)
    mesh.vertices.foreach_get('normal', n.ravel())
    n = n[:, [0, 2, 1]]
    n[:, 2] *= -1
    require((np.linalg.norm(n[affected], axis=1) > .9).all(), 'Degenerate surface')
    points[changed] = coords[changed]
    normals[affected] = n[affected]
    return True


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('action', choices=('export', 'apply'))
    parser.add_argument('model', choices=('mupeiling', 'mupeiling_arms', 'faxiang', 'crowd_m', 'crowd_w'))
    args = parser.parse_args(sys.argv[sys.argv.index('--')+1:])
    OUT.mkdir(exist_ok=True)
    source = ROOT / 'models' / (args.model + '.glb')
    blend = OUT / (args.model + '.blend')
    output = OUT / source.name
    raw = source.read_bytes()
    digest = hashlib.sha256(raw).hexdigest()
    magic, version, size, length, tag = struct.unpack_from('<4sIII4s', raw)
    require((magic, version, size, tag) == (b'glTF', 2, len(raw), b'JSON'), 'Invalid GLB')
    doc = json.loads(raw[20:20+length])
    data = bytearray(raw[28+length:])
    require(len(doc['meshes']) == 1 and raw[24+length:28+length] == b'BIN\0', 'Unsupported GLB')
    editing = args.action == 'apply'
    if editing:
        require(not output.exists(), 'Move the previous result out of the way: ' + str(output))
        bpy.ops.wm.open_mainfile(filepath=str(blend), load_ui=False, use_scripts=False)
        if bpy.context.mode != 'OBJECT':
            bpy.ops.object.mode_set(mode='OBJECT')
    else:
        require(not blend.exists(), 'Keep your edits safe. Move the existing file first: ' + str(blend))
        bpy.ops.wm.read_factory_settings(use_empty=True)
    changed = False
    for i, primitive in enumerate(doc['meshes'][0]['primitives']):
        attr = primitive['attributes']
        part = args.model + '_' + str(i)
        points = read_array(doc, data, attr['POSITION'], 'VEC3')
        faces = read_array(doc, data, primitive['indices'], 'SCALAR')
        require(primitive.get('mode', 4) == 4 and faces.max() < len(points), 'Unsupported indices')
        if not editing:
            export(part, points, faces, digest)
            continue
        normals = read_array(doc, data, attr['NORMAL'], 'VEC3')
        if apply(part, points, faces, normals, digest):
            changed = True
            for key, array in [('POSITION', points), ('NORMAL', normals)]:
                a = doc['accessors'][attr[key]]
                if key == 'POSITION' or 'min' in a or 'max' in a:
                    a.update(min=array.min(axis=0).tolist(), max=array.max(axis=0).tolist())
    if not editing:
        bpy.ops.wm.save_as_mainfile(filepath=str(blend))
        return
    if changed:
        js = json.dumps(doc, ensure_ascii=False, separators=(',', ':')).encode()
        js += b' ' * (-len(js) % 4)
        header = struct.pack('<4sIII4s', magic, version, 28+len(js)+len(data), len(js), tag)
        raw = header + js + struct.pack('<I4s', len(data), b'BIN\0') + data
    with output.open('xb') as f:
        f.write(raw)
    print('Wrote', output)


if __name__ == '__main__':
    main()
