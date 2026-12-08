# Mobile rendering follow-up - 8 December 2026

The 144 Hz complaint concerns sustained animation, not initial Lighthouse loading scores. A fast display does not guarantee a 6.94 ms rendering budget can be met.

## Changes

- Phone WebGL begins at a maximum 1.25 device-pixel ratio (previously 1.5), lowering its backing pixel count about 31%. Sustained slow frames lower this to 1.0. Resolution stays down for the renderer lifetime to avoid oscillation. DOM text is unaffected.
- Phone dragon drawing is limited to 60 updates per second with residual timing retained on 90/120/144 Hz displays. Animation uses elapsed time, not frame count. Native scrolling remains uncapped. This is a ceiling, not a guarantee of 60 FPS.
- Petals use elapsed time, preventing accelerated motion on high-refresh displays; phone petals draw at approximately 30 FPS. The original population and shapes remain.
- Phone breath effects use a 1.0 backing ratio. Canvas rebuilds skip unchanged sizes. The opaque phone header no longer blurs the moving scene beneath it.
- The underlying route dragon pauses while the transition fully covers it, including its waiting phase. The transition dragon continues moving.
- The original GLB, textures, all rig/eye/jaw/limb animation, flight paths and desktop rendering limits are unchanged. No geometry simplification was attempted because of the history of visual defects.

## Evidence and limitations

Windows headless Chromium, Pixel 7 viewport, SwiftShader software GPU, local Vite build. The same idle / scroll / Contact crossing scenario was run before and after. This is a rendering stress test, not real phone GPU performance, and not a measurement of physical panel refresh rate.

| Scenario | Before RAF FPS | After RAF FPS | Before p95 interval | After p95 interval |
|---|---:|---:|---:|---:|
| Idle | 1.14 | 3.79 | 883 ms | 300 ms |
| Scrolling | 1.05 | 3.91 | 1050 ms | 300 ms |
| Crossing | 1.08 | 3.81 | 2317 ms | 950 ms |

One run per version; timing varies with software GPU and host load. Do not extrapolate this ratio to phones. The candidate drew 432,941 triangles in five draw calls; the detailed original model remains substantial for low-end phones. Candidate rig update p95 was 0.4-0.6 ms; JS submission timing excludes asynchronous GPU execution. The first baseline submission hook was invalid, so no before/after GPU or submission claim is made. The discarded control phase was reset by navigation and is not reported.

Validation: production build, lint, 48 automated tests, plus nine entrance, six school-row and six transition path viewports. Cadence tests simulate 60/90/120/144 Hz and sustained slow frames. Real-device testing is still required before claiming smooth 60 FPS on any particular phone. Changes require separate approval before merge/publication.


## Transition-specific replacement (follow-up)

The previous adaptive-resolution change still created a second WebGL renderer, PMREM environment and model upload for phone transitions. The 50 ms clamped animation clock also stretched a stalled flight across several real seconds. The follow-up replaces only phone transition rendering with 91-frame / 1.5-second playback baked from the exact original model, original rig, original flight path and original fire shader. The tail, limbs and jaw are animated in these frames; this is not a static image moving across the screen. Portrait and landscape have separate assets. Gate zoom, labels, fire breath, full-tail clearance and the desktop renderer remain.

Mobile transition now allocates no WebGL context and downloads no GLB. Images are decoded and raster-warmed during idle preloading and under the closing cover, before the visible crossing. Opening follows wall time and cannot expand into a long clamped-clock flight. The route dragon pauses while the mobile overlay owns the screen. Initial image/network loading can still extend the covered waiting phase; a failed image falls back to a cover/wipe and never traps navigation.

Tradeoff: the mobile transition uses fixed pre-rendered viewpoints and a 0.75 raster scale for the dragon, rather than a live 3D scene at phone screen density. Portrait assets total 357,558 bytes; landscape assets total 628,642 bytes, plus small manifests. Decoded RGBA surfaces are roughly 31 MB portrait / 47 MB landscape before browser overhead, versus loading another live model/material environment. The original scrolling dragon is still live 3D. Rebuild assets after changing that model or the transition flight path; asset tests verify model SHA-256 and completely empty first/final dragon frames.

Reproduce with local Vite running on 5183 and Playwright available in PLAYWRIGHT_MODULE:

- `node scripts/bake-mobile-transition.mjs` then `node scripts/bake-mobile-fire.mjs`
- `node scripts/verify_mobile_transition.mjs` (PREVIEW_BASE_URL can select another deployment base)

Native headless Chromium / SwiftShader checks after raster warm-up, one run per configuration, 8 December 2026:

| Scenario | Closing p95 | Opening p95 | Worst opening interval |
|---|---:|---:|---:|
| Portrait, first crossing | 16.7 ms | 16.7 ms | 16.8 ms |
| Portrait, repeat | 16.7 ms | 16.8 ms | 16.8 ms |
| Landscape, 4x CPU, first | 16.7 ms | 50 ms | 66.8 ms |
| Landscape, 4x CPU, repeat | 16.7 ms | 50 ms | 100 ms |

No GLB requests or page runtime errors during Contact/Sponsors crossings. This checks the transition in isolation; it is not an actual phone GPU measurement. A screenshot taken during measurement was excluded because screenshot capture itself produced a stall. Build, lint and 49 automated tests passed, including original rig and flight regressions and new raster provenance/full-tail-exit checks. Publication requires separate approval.
