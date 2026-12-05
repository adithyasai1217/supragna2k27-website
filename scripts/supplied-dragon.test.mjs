import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

test('the original reference GLB remains the exact supplied file, with self-contained textures', async () => {
  const bytes = await readFile('public/models/ryu-original.glb');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), '0e30b128ff69d4e5c51c673a4e94900fc945d5b0b9b74928295f9b295efadf3e');
  assert.equal(bytes.readUInt32LE(0), 0x46546c67);
  assert.equal(bytes.readUInt32LE(4), 2);
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  assert(json.buffers.every(buffer => !buffer.uri), 'No external buffer dependencies');
  assert.equal(json.images.length, 3);
  assert(json.images.every(image => image.bufferView !== undefined && !image.uri), 'Textures must stay embedded');
  assert.equal(json.accessors[json.meshes[0].primitives[0].indices].count / 3, 572232);
  assert(bytes.length < 25 * 1024 * 1024, 'Must fit the static host file limit');
});
