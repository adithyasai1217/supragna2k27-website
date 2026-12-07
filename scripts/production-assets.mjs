import { readFile, readdir, unlink, stat } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

export const ARCHIVED_MODELS = ['crimson-flight.glb', 'dragon.glb', 'ryu-original.glb', 'ryu-rigged.glb'];

async function runtimeText(directory) {
  let text = '';
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) text += await runtimeText(path);
    else if (/\.(?:[cm]?[jt]sx?|css|scss|html)$/.test(entry.name)) text += await readFile(path, 'utf8');
  }
  return text;
}

/** Reversible build-output exclusion only; never delete repository source assets. */
export async function excludeArchivedModels(output = 'dist', source = 'src') {
  if (process.env.INCLUDE_ARCHIVED_ASSETS === 'true') return 0;
  const runtime = await runtimeText(resolve(source));
  const root = resolve(output);
  let bytes = 0;
  for (const name of ARCHIVED_MODELS) {
    if (runtime.includes(`models/${name}`) || ["'", '"', '`'].some(quote => runtime.includes(quote + name))) {
      throw new Error(`Archived model has a runtime reference: ${name}`);
    }
    const path = resolve(root, 'models', name);
    if (!path.startsWith(root + sep)) throw new Error('Build asset escaped the output directory');
    try { bytes += (await stat(path)).size; await unlink(path); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return bytes;
}
if (process.argv[1]?.endsWith('production-assets.mjs')) {
  console.log(`Excluded ${await excludeArchivedModels()} archived model bytes from the build; source files preserved.`);
}
