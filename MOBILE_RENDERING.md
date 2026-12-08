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
