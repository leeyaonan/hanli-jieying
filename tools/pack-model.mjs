// Build-only transform for the project's single-buffer GLBs.
// https://github.com/KhronosGroup/glTF/tree/main/extensions/2.0/Vendor/EXT_meshopt_compression
import assert from 'node:assert/strict'
import {MeshoptEncoder, MeshoptDecoder} from 'meshoptimizer'

const extension = 'EXT_meshopt_compression'
const padding = size => (4 - size % 4) % 4

export function readGlb(bytes) {
  const end = 20 + bytes.readUInt32LE(12)
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF')
  assert.equal(bytes.readUInt32LE(4), 2)
  assert.equal(bytes.readUInt32LE(8), bytes.length)
  assert.equal(bytes.toString('ascii', 16, 20), 'JSON')
  assert.equal(bytes.toString('ascii', end + 4, end + 8), 'BIN\0')
  assert.equal(end + 8 + bytes.readUInt32LE(end), bytes.length)
  return {doc: JSON.parse(bytes.subarray(20, end)), bin: bytes.subarray(end + 8)}
}

function writeGlb(doc, bin) {
  const json = Buffer.from(JSON.stringify(doc))
  const length = json.length + padding(json.length)
  const head = Buffer.alloc(28 + length, 0x20)
  head.write('glTF')
  head.writeUInt32LE(2, 4)
  head.writeUInt32LE(head.length + bin.length, 8)
  head.writeUInt32LE(length, 12)
  head.write('JSON', 16)
  json.copy(head, 20)
  head.writeUInt32LE(bin.length, 20 + length)
  head.write('BIN\0', 24 + length)
  return Buffer.concat([head, bin])
}

// Skip images, shared/interleaved layouts and sparse data. INDICES retains
// the exact element sequence, including each triangle's starting vertex.
function encoding(view, accessor) {
  if (!accessor || accessor.byteOffset || accessor.sparse || view.byteStride) return
  const {count, componentType} = accessor
  const byteStride = view.byteLength / count
  if (view.target === 34963) {
    if ((byteStride !== 2 || componentType !== 5123) &&
        (byteStride !== 4 || componentType !== 5125)) return
    return {count, byteStride, mode: 'INDICES'}
  }
  if (byteStride > 0 && byteStride <= 256 && byteStride % 4 === 0)
    return {count, byteStride, mode: 'ATTRIBUTES'}
}

export async function packModel(source) {
  const {doc, bin} = readGlb(source)
  assert(doc.buffers.length === 1 && !doc.buffers[0].uri, 'Expected one embedded GLB buffer')
  assert(!doc.extensionsUsed?.includes(extension), 'Keep editable source GLBs uncompressed')
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
  const single = new Map()
  for (const a of doc.accessors) single.set(a.bufferView, single.has(a.bufferView) ? null : a)

  const parts = []
  let offset = 0, compressed = 0
  for (const [i, view] of doc.bufferViews.entries()) {
    const start = view.byteOffset ?? 0
    const raw = bin.subarray(start, start + view.byteLength)
    assert(view.buffer === 0 && raw.length === view.byteLength, 'Invalid GLB bufferView ' + i)
    const layout = encoding(view, single.get(i))
    let bytes = raw
    if (layout) {
      const {count, byteStride, mode} = layout
      const encoded = MeshoptEncoder.encodeGltfBuffer(raw, count, byteStride, mode)
      // Leave small or incompressible views in the actual BIN chunk.
      if (encoded.length + 160 < raw.length) {
        const check = new Uint8Array(raw.length)
        MeshoptDecoder.decodeGltfBuffer(check, count, byteStride, encoded, mode)
        assert(raw.equals(check), 'Non-lossless model encoding in view ' + i)
        view.buffer = 1
        view.extensions ??= {}
        view.extensions[extension] = {buffer:0, byteOffset:offset, byteLength:encoded.length, ...layout}
        bytes = encoded
        compressed++
      }
    }
    if (view.buffer === 0) view.byteOffset = offset
    const pad = padding(bytes.length)
    parts.push(bytes, Buffer.alloc(pad))
    offset += bytes.length + pad
  }
  if (!compressed) return source
  // Views keep their original logical offsets in a URI-less placeholder.
  // Only buffer 0 ships. The loader decodes each view directly from it.
  doc.buffers.push({byteLength:doc.buffers[0].byteLength, extensions:{[extension]:{fallback:true}}})
  doc.buffers[0].byteLength = offset
  doc.extensionsUsed = [...doc.extensionsUsed ?? [], extension]
  doc.extensionsRequired = [...doc.extensionsRequired ?? [], extension]
  const packed = writeGlb(doc, Buffer.concat(parts))
  return packed.length < source.length ? packed : source
}
