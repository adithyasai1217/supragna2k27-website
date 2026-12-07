import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ARCHIVED_MODELS, excludeArchivedModels } from './production-assets.mjs';

test('build exclusion preserves active and source models and rejects a newly referenced archive', async () => {
  const root = await mkdtemp(join(tmpdir(), 'supragna-assets-'));
  const output = join(root, 'dist'), source = join(root, 'src');
  try {
    await mkdir(join(output, 'models'), { recursive: true }); await mkdir(source);
    await writeFile(join(source, 'loader.ts'), 'load("models/red-chinese-dragon.glb?v=face-6")');
    await writeFile(join(root, 'original.glb'), 'original creative asset');
    for (const name of [...ARCHIVED_MODELS, 'red-chinese-dragon.glb']) await writeFile(join(output, 'models', name), 'model');
    assert.equal(await excludeArchivedModels(output, source), 20);
    assert.equal(await readFile(join(output, 'models', 'red-chinese-dragon.glb'), 'utf8'), 'model');
    assert.equal(await readFile(join(root, 'original.glb'), 'utf8'), 'original creative asset');
    await writeFile(join(source, 'loader.ts'), 'load("models/dragon.glb")');
    await assert.rejects(excludeArchivedModels(output, source), /runtime reference/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
