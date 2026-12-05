# Supplied dragon

`ryu-original.glb` is the user's supplied `dragon 3d.glb`, copied without re-exporting,
decimation, recolouring or texture replacement.

SHA-256: `0e30b128ff69d4e5c51c673a4e94900fc945d5b0b9b74928295f9b295efadf3e`

The source contains 572,232 triangles, three embedded WebP textures and one material.
It has no skeleton or animation clips. The website now loads `ryu-rigged.glb`, a
Blender 5.3 derivative with 115 bones and a 7.5-second `Ryu_Living_Flight` cycle.
The rig has 33 spine joints, head/jaw controls, a tail fan, three joints per limb,
two blinking eye controls, three mane joints per side, twelve four-joint tail locks
and two five-joint whiskers.
The runtime follows the scroll/transition route with the spine, while the authored
cycle animates limbs, claws, head, jaw and tail. A travelling body wave is applied
after route calculation, so the torso articulates even when the page is stationary.
The route no longer replaces the visible body motion. Radial expansion adds breathing.
The display is larger, and spine spacing is extended 20% without stretching the skull.

The derivative preserves the detailed source body and all three original texture payloads.
The stock flat tail plume is replaced with twelve closed, rounded, tapered locks,
coloured mostly crimson with cream accents. The locks form a compact longitudinal
tuft rather than a radial fin. Each has its own delayed four-joint follow-through.
Two tapered gold whiskers curve from the upper muzzle with five joints each.
The malformed source lower mouth is replaced with a closed, independently hinged
mandible, a dark palate and separate ivory tooth rows. Upper teeth stay entirely
with the skull and lower teeth entirely with the jaw. A restrained opening cycle
prevents the former stretching and folding across the mouth.
Meshopt compression reduces the download to approximately 12 MB. No simplification
or texture re-encoding is applied to the final asset. Tests check texture hashes,
normalized skin weights, torso/limb separation, actual animation and bounded poses.

The original head had two iris markings on each side. A separate colour UV layer
covers those markings while preserving the original normal-map UVs. Exactly one
inset amber eye and vertical pupil is modelled on each side, with upper lids and
blink animation. The derivative adds 3,264 triangles for these details. The low rear mane is shortened by up to 12%; the upper
horns are protected. The reference sheet's crimson, cream and gold palette is retained.

The original inner feet were joined across the centreline. Independent left/right
poses stretched that connection into a gold strip. The Blender build now splits
the lower-foot seam, removes the connecting web and caps the exposed surfaces.
Each distal foot is weighted entirely to its own claw joint; deep toes never
inherit the spine or opposite leg. The derivative retains roughly 468,000 source body and upper-head triangles and adds the new details.
Regression checks reject cross-leg foot faces and verify distal triangle lengths
through a complete flight cycle, in addition to the anatomical weight checks.

Shoulder, elbow and wrist movement is staggered with wrist counter-flexion. The
left/right and fore/hind phases differ. Loose mane locks and tail plumes lag the
main head/body movement. The opening route shows the lower body on screen while
retaining the tested head/body clearance through the hero departure.
Local upright spine frames replace the former head-driven global barrel roll.
Continuous skull, tail, mane and deep-limb weight blends prevent thin surface
strips at region boundaries; the tail surface is also checked through the cycle.

To rebuild locally with Blender installed:

1. Run Blender in background mode with `--python scripts/rig_dragon.py`.
2. Run `node scripts/restore_ryu_textures.mjs` to restore the exact embedded textures.
3. Run `npx gltfpack -i tmp/ryu-rigged-original-textures.glb -o public/models/ryu-rigged.glb -c -kn -ke -vp 16 -vt 16 -vn 12 -ar 16`.

The editable Blender master is generated at `art/ryu-rigged.blend` and is kept locally.

All canvases share downloaded geometry and textures, with independent skeletons. The original procedural
dragon is no longer used. `scripts/supplied-dragon.test.mjs` checks file integrity
and that no external texture/buffer dependencies have been introduced.
