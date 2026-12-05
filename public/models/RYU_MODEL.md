# Supplied dragon

`ryu-original.glb` is the user's supplied `dragon 3d.glb`, copied without re-exporting,
decimation, recolouring or texture replacement.

SHA-256: `0e30b128ff69d4e5c51c673a4e94900fc945d5b0b9b74928295f9b295efadf3e`

The source contains 572,232 triangles, three embedded WebP textures and one material.
It has no skeleton or animation clips. The website now loads `ryu-rigged.glb`, a
Blender 5.3 derivative with 49 bones and a 7.5-second `Ryu_Living_Flight` cycle.
The rig has 33 spine joints, head/jaw controls, a tail fan and three joints per limb.
The runtime follows the scroll/transition route with the spine, while the authored
cycle animates limbs, claws, head, jaw and tail. Radial expansion adds breathing.
The display is larger, and spine spacing is extended 20% without stretching the skull.

The derivative retains all original triangles and all three original texture payloads.
Meshopt compression reduces the download to approximately 11 MB. No simplification
or texture re-encoding is applied to the final asset. Tests check texture hashes,
normalized skin weights, torso/limb separation, actual animation and bounded poses.

To rebuild locally with Blender installed:

1. Run Blender in background mode with `--python scripts/rig_dragon.py`.
2. Run `node scripts/restore_ryu_textures.mjs` to restore the exact embedded textures.
3. Run `npx gltfpack -i tmp/ryu-rigged-original-textures.glb -o public/models/ryu-rigged.glb -c -kn -ke -vp 16 -vt 16 -vn 12 -ar 16`.

The editable Blender master is generated at `art/ryu-rigged.blend` and is kept locally.

All canvases share downloaded geometry and textures, with independent skeletons. The original procedural
dragon is no longer used. `scripts/supplied-dragon.test.mjs` checks file integrity
and that no external texture/buffer dependencies have been introduced.
