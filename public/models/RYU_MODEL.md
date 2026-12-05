# Supplied dragon

`ryu-original.glb` is the user's supplied `dragon 3d.glb`, copied without re-exporting,
decimation, recolouring or texture replacement.

SHA-256: `0e30b128ff69d4e5c51c673a4e94900fc945d5b0b9b74928295f9b295efadf3e`

The file contains 572,232 triangles, three embedded WebP textures and one material.
It has no skeleton or animation clips. Blender 5.3 was used to inspect its shape,
orientation and textures. The website applies GPU curve deformation to the source
mesh for scroll and transition flight. The head and extremities use rigid anchors;
the source GLB remains unchanged. There is no synthetic jaw-opening animation.

All canvases share the downloaded geometry and textures. The original procedural
dragon is no longer used. `scripts/supplied-dragon.test.mjs` checks file integrity
and that no external texture/buffer dependencies have been introduced.
