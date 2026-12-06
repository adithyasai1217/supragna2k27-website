# Current crimson dragon

The website loads `crimson-flight.glb` (about 9.0 MiB), derived from the supplied
`Crimson Dragon 3D Model(hair).glb`. The supplied file remains unchanged outside
this repository. Its SHA-256 is
`b5fe1fca59d2d05da2556e1c2573c84e1c824ae8f0a650d9939665fb87af36e3`.

The source is an untextured, unrigged sculpt with 1,686,412 triangles. Blender
reduces the body to about 497,000 triangles and assigns crimson, ivory and warm gold
materials to anatomical regions. The sculpted jaw, teeth,
mane, four limbs and curled tail remain actual source geometry. The central nose
loop is removed by surface connectivity and its muzzle opening is capped. A third
curved appendage behind the horns is separated by geodesic tip ownership and
removed. The remaining branching gold horn surfaces are replaced by exactly two
closed, unbranched swept horns attached to the skull. A separate red tongue is
attached to the jaw, with a rough finish to limit white specular glare. Two
complete scalp rim loops are sealed and triangulated beneath a low rounded crown.
The crown is covered with relief taken from the dragon's actual sculpted crest,
conformed to the scalp so the repair does not appear as a smooth bald cap.
The tongue is recessed behind the lower lip throughout its animation cycle. Two
matched, tapered gold whiskers are fitted beside the upper lip; their roots follow
the skull and four joints per side provide gentle follow-through. Exactly two
almond-shaped amber irises and conforming slit pupils sit on the socket surfaces,
with a dark iris rim and no emission. Each pupil has conforming directional
gaze and dilation morphs, with paired focus holds and short refocusing movements.
Eye-bone blinks close and reopen the visible lenses twice per cycle. The visible opening is enlarged to
0.042 units wide and 0.021 units tall in source coordinates, and lowered slightly below the
brow. Dorsal spikes and connected horn islands use warm gold. Distinct crimson and warm
ivory locks follow the mane and plume surface connectivity; the beard remains cream.
Anatomical hues are separate face materials. Neutral vertex relief adds darker
sculpted recesses without interpolating red into ivory. Two embedded 256-pixel
normal maps provide subtle scale microtexture and directional hair detail.
Metalness, roughness and lacquer highlights differ between skin, hair and gold.
The visible tongue is red and teeth share a neutral white material. This is a reference-informed
refinement of the supplied sculpt, not an exact reconstruction of the drawings.

A 60-bone armature has 33 spine controls plus head, jaw, limb, tail, eye and
whisker controls. Surface geodesics separate nearby parts of the curled bind pose.
Weights are smoothed on a lower resolution proxy and the detailed topology,
then reduced to adjacent joints without rank-switching between distant bones.
The head region is separated by connectivity; jaw weights never draw from torso
bones. Two mane morph targets provide a small breeze without pulling the neck.

`Crimson_Living_Pose` and `Crimson_Mane_Breeze` run over 7.5 seconds. The existing
website route drives the spine through source-to-route frames, while the authored
cycle alternates the four legs through shoulder reach, elbow tuck and wrist
flexion, with opposite-side phase offsets. The jaw opens during the same 1.2-3.6
second envelope that drives fire breath and relaxes between exhales. Head nods,
tail follow-through, whiskers and eyelids provide secondary motion. Transition
fire holds the jaw open around its actual hinge axis. Runtime body waves and breathing
remain active. A heading-based upright frame keeps the skull upright in outbound and
returning flight, spreading the bank through vertical turns instead of snapping
or rotating the whole skull upside down. The registration waypoint no longer adds
a full-circle loop, and the idle body wave is gentler. Shallow hind-hip
weights are locally smoothed without changing distal paw bindings. The crimson model is displayed at 78% of its initial size in both
length and girth, with the head anchored to the same route; flame size follows
the smaller muzzle. Transition motion uses a faster head-to-tail wave with a
nonzero tail envelope and delayed plume-joint flexion; the head stays anchored.
The archived straight rig is also supported by the adapter.

About uses `AboutDragon.tsx` with a responsive 66–144px body width, matching the Home flight scale.
Desktop flight enters beside the title, descends in a reserved right-hand lane,
then passes around the schools heading and flies right-to-left behind the medallions.
It continues down a reserved left lane through the committee to a footer waypoint
whose scroll trigger matches the actual bottom of the document.
Reversing scroll reverses its progress. On narrow screens the route starts at
the schools, with its trailing entrance outside the heading to keep the copy clear.
About disables fire bursts over its text. Transition tail waves complete a cycle
in 0.95 seconds with stronger trailing displacement and delayed plume flexion.
Home and page-transition routes stay separate.

Rebuild with Blender 5.3 and meshoptimizer's gltfpack:

1. `blender --background --python scripts/refine_crimson_model.py -- --source "PATH/Crimson Dragon 3D Model(hair).glb"`
2. `blender --background --python scripts/rig_crimson_native.py`
3. `blender --background --python-exit-code 1 --python scripts/detail_crimson.py`
4. `npx gltfpack -i tmp/crimson-detailed-raw.glb -o public/models/crimson-flight.glb -c -kn -ke -vp 16 -vt 16 -vn 12 -ar 16`

The finish pipeline saves editable `art/crimson-detailed.blend` and
`art/crimson-detailed-rigged.blend` masters with packed normal images, preserving
the earlier refined masters. The centre loop is removed and capped; hip weights and eye motion receive the
corrections described above. Other sculpted anatomy and authored articulation remain.

The editable masters are `art/crimson-refined.blend` and
`art/crimson-refined-rigged.blend`, generated locally and excluded from git.
Regression checks cover normalized skin weights, animation deformation, finite
flight poses, the route's neck anchor and mouth direction. A separate motion check verifies that
the actual skinned paws and jaw articulate, rather than only unused controls. They do not establish
that every possible camera angle or route is free of self-intersection.

## Archived earlier dragon

The following describes the retained earlier assets, which are no longer loaded
by the website.


`ryu-original.glb` is the user's supplied `dragon 3d.glb`, copied without re-exporting,
decimation, recolouring or texture replacement.

SHA-256: `0e30b128ff69d4e5c51c673a4e94900fc945d5b0b9b74928295f9b295efadf3e`

The source contains 572,232 triangles, three embedded WebP textures and one material.
It has no skeleton or animation clips. The earlier website loaded `ryu-rigged.glb`, a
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
