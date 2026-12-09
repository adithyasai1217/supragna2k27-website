# Final targeted mobile optimization

8 December 2026. Base: `ac3285879735ab8a642577b3c12d81f1c6fe9c7d`, fetched main / merged PR #21. Branch: `codex/final-mobile-optimization`. Draft review only; no merge, deployment, DNS change or hosting mutation. This supersedes historical measurements in `AUDIT_REPORT.md` without deleting them.

## Findings and implementation

The original dragon's decoded 4K textures dominate memory and cold loading. Meshopt already compresses geometry. Recompressing or simplifying the mesh would risk the rig and artistic identity without addressing the main cost. Native rendering dominated a software-GPU CPU trace; no evidence justified rewriting the established path/rig algorithms.

- **Original untouched:** SHA-256 `cc6e72439d9a0bc48471de037b89e0a424d6464ce923f5e76f1a34763709547a`. Geometry, Meshopt bytes, nodes, bones, skin weights, animations, accessors, materials and samplers are compared byte-for-byte or structurally in regression tests. Only derivative image payloads and corresponding buffer offsets change. Original models remain in source.
- **Three tiers:** local GPU/WebGL2 capability, software-renderer detection, available memory/core hints, coarse pointer, connection/save-data classify one asset before download. Viewport width is not the classifier. Missing hints choose Balanced. A conservative governor observes actual submitted frame intervals/cost: 2 s settling, at least 60 samples across 8 s, over 35% slow samples to reduce tier. At most two downward steps per session; no oscillation, telemetry, persistence or extra variant downloads.
- **High:** original assets, 60 FPS cap, existing maximum DPR 1.75 and full effects. **Balanced:** 2K color/normal and 1K ORM, max DPR 1.25, 60 FPS cap. **Low:** 1K textures, max DPR 1, 30 FPS cap, 60% ambient petal/cycle-smoke population. Fire page transitions retain their original particle rate and sprite art.
- **Pacing:** use RAF timestamps with phase-locked fractional scheduling, tested at 60/90/120/144 Hz. This is a rendering cap, not a change to authored flight paths. Rig, body lengths, turns, lighting, eye/claw/fang geometry, event data, fees and page layout are unchanged.
- **Initialization:** Enter prewarms selected GLB bytes without constructing an unused actor. One shared download and parse; rejected requests reset for retry. Desktop decoration waits for the renderer's shared parse within the existing 2.5 s budget. Shared geometry/materials remain shared; independently animated actors still require skeleton clones. Per-instance skeleton/environment/renderer disposal remains intact.
- **Mobile sprites:** initial Home defers unused navigation-sheet warmup until Enter; other routes retain prewarm. Orientation replacement drops the previous cached decoded sheet only after the desired sheet succeeds. Old-generation and timeout guards remain. Browser image-cache reclamation is implementation-dependent; no measured decoded-image memory claim is made.
- **Caching:** content hashes version derivative URLs; only one variant is fetched per session. A measured downshift changes DPR/cadence/effects, not the asset already downloaded. A High session can therefore retain original texture memory after downshifting; avoiding another download is intentional.

## Asset and memory results

| Asset | GLB bytes | Images | RGBA before mips | Estimated full mip chain |
|---|---:|---|---:|---:|
| Original / High | 11,267,536 | 4K / 4K / 2K | 144 MiB | 192 MiB |
| Balanced | 6,928,396 | 2K / 2K / 1K | 36 MiB | 48 MiB |
| Low | 4,201,476 | 1K / 1K / 1K | 12 MiB | 16 MiB |

Transfer reduction: 38.5% Balanced, 62.7% Low. Texture allocation reduction: 75% / 91.7%. These are RGBA texture estimates, not total process RAM, measured VRAM, or driver allocations. Render targets, decoder buffers, shared source textures and transition contexts add overhead. Normal vectors are renormalized after resize. Derivatives use high-quality WebP (97 / 95), keeping existing standard browser decoding and mip generation.

Reproduce assets: `node scripts/generate-dragon-tiers.mjs`. Manifest: [public/models/adaptive/manifest.json](../../public/models/adaptive/manifest.json). Pinned existing Sharp dependency; no new production dependencies.

## Measured frame performance

[First GPU trial](final-hardware-frame-profile.json), [RAF timestamp confirmation](final-hardware-frame-confirmation.json). Actual local Intel UHD via ANGLE D3D11, Chromium, mobile viewport 390 x 844 / DPR 2.625, desktop 1440 x 844 / DPR 1.5, no CPU/network throttle. Device hints were overridden only to exercise tiers; this is **not physical Android/iPhone or 144 Hz certification**. Sixteen-second scripted scroll/idle windows; mean FPS uses the visible rendered span. Offstage frames intentionally stop, so whole-window draw rates are also retained in raw evidence.

| Case | Visible-span average FPS | Draw interval p50 / p95 | UI RAF p95 | Observed long tasks |
|---|---:|---:|---:|---:|
| Baseline mobile (first trial) | 29.85 | 17.1 / 33.6 ms | 16.8 ms | 2, total 4,937 ms |
| Low mobile (confirmation) | 29.97 | 33.4 / 43.0 ms | 16.7 ms | 0 |
| Balanced mobile (confirmation) | 59.63 | 16.7 / 19.2 ms | 16.7 ms | 0 |
| Baseline desktop (first trial) | 60.01 | 16.6 / 18.4 ms | 16.8 ms | 0 |
| High desktop (confirmation) | 57.89 | 16.6 / 27.5 ms | 16.8 ms | 0 |

Baseline and confirmation are single trials, not statistically established guarantees. High's visible window is short because the dragon is offstage for much of the scroll; its ~58 FPS result is below baseline 60 and merits physical/larger-sample follow-up. Balanced improved after replacing callback-time jitter with native RAF timestamps (first trial 43.46 FPS). Low targets stable 30, not matching a 144 Hz display's refresh rate. A display's refresh rate does not establish GPU throughput.

Default headless SwiftShader measured ~0.7-1 effective draw/s before and after; native GPU/software initialization dominates and the target fails there. [Software-GPU diagnostic](final-frame-profile.json) is retained separately; filtered/empty visible samples in that file are not meaningful FPS claims. No rig rewrites were made in response to that environment.

## Actual first rendered pose, separately from Lighthouse

[Raw readiness](final-model-readiness.json). Pixel 7 browser emulation, Chromium default software GPU, CPU 4x throttle, 150 ms latency, 200,000 B/s download, 93,750 B/s upload, cold pages. Timed Enter until `renderedVisible` and a nonempty posed spine, including decode/upload, not just `data-ready`. Screenshots taken after timing.

| Metric | Main baseline | Candidate Auto / Low |
|---|---:|---:|
| Enter to rendered pose | 101.258 s | 58.765 s |
| Model request duration | 71.118 s | 34.900 s |
| Model encoded bytes | 11,267,536 | 4,201,476 |
| Initial page to Enter button | 5.844 s | 11.934 s |

First pose improved 42.0% in this trial. Cold initial Enter readiness regressed in this software-rendered run, so this is not an across-the-board loading improvement. Extreme cold 3D readiness remains long; no promise of instant loading is made. Historical 86.8 s was a separate run, not this baseline. Local host load/native initialization make single trials noisy.

## Lighthouse: targets remain unverified / unmet

No animation was hidden or removed to increase scores. Both before/after initial pages transferred **zero GLBs**; post-entry graphics improvements therefore do not directly improve intro Lighthouse. Use the GPU-backed paired run below; software-GPU diagnostics are also retained rather than cherry-picked. Full reports are gzip JSON alongside the summaries.

| GPU-backed local run | Performance | Accessibility / BP / SEO | LCP | TBT | CLS | Initial transfer |
|---|---:|---|---:|---:|---:|---:|
| Before mobile | 42 | 100 / 100 / 100 | 5.359 s | 10,526 ms | 0 | 1,577,776 B |
| After mobile | 42 | 100 / 100 / 100 | 5.189 s | 9,662 ms | 0 | 1,212,998 B |
| Before desktop | 61 | 100 / 100 / 100 | 0.993 s | 1,717 ms | 0 | 923,565 B |
| After desktop | 61 | 100 / 100 / 100 | 0.996 s | 1,766 ms | 0 | 926,106 B |

[GPU-backed summary](final-hardware-lighthouse-summary.json). Earlier software run: 40->49 mobile, 93->64 desktop ([diagnostic](final-lighthouse-summary.json)); its unattribuable/native long tasks and inconsistent desktop result are not evidence of a reliable gain. Historical 79 / 99 is not asserted current. Mobile 90+, desktop 95+, mobile LCP <2.5 s and TBT <200 ms **were not achieved** in these runs. Desktop LCP and CLS meet their targets. Native startup dominates long tasks; further intro/native profiling needs reproducible release hardware before changing stable cinematic features. This PR is a measured asset/memory improvement, not a performance certification.

## Rejected or deferred trials

- Lossless resized WebP Balanced grew to 14,040,184 B; rejected. Low was 6,635,196 B. [Evidence](final-webp-lossless-experiment.json).
- KTX2/Basis with full mips: all-UASTC Balanced 12,689,868 B (larger than original); mixed ETC1S/UASTC Balanced 8,077,452 B, still larger than retained 6,928,396 B. GPU-compressed memory potential is real, but production CSP rejected the Three Basis decoder's dynamic JavaScript wrapper with an `unsafe-eval` violation. `wasm-unsafe-eval` alone does not authorize it. KTX4.4.2 official Web archive SHA was checked; offline encoding worked. KTX runtime/vendor files were removed from production and CSP was restored unchanged. [UASTC](final-uastc-experiment.json), [mixed](final-ktx-experiment.json). Worker decoding remains deferred until a CSP-compatible pipeline is justified; no unsafe-eval relaxation.
- Meshopt is retained byte-for-byte. Adding Draco or simplification is redundant/risky without evidence. Shader compile stalls are not solved by recoding mesh topology. Existing environment creation/disposal remains; no unsupported claim of eliminating GPU driver compilation.
- Optional quality control was evaluated and omitted: Auto avoids layout changes, manual switching downloads and unnecessary UI complexity. No intrusive popup.

## Visual comparisons

[Visual capture results](final-visuals.json), [isolated studio results](final-studio.json). Deterministic reduced-motion pose, same seed/viewport/camera/light. [Original head/body](visuals/before-studio.png), [Balanced](visuals/balanced-studio.png), [Low](visuals/low-studio.png). Intro, Home, Events, About and school-circle screenshots for each are in `visuals/`.

High and baseline detail screenshots are pixel-identical. Balanced preserves silhouette, color/material identity, horns, eyes, fangs and claws; Low softens fine texture grain in closeups as expected. It is reserved for constrained devices. Neither variant reshapes anatomy. Visual review cannot establish perceptual equivalence on every display. Geometry/path regression tests provide additional preservation evidence. Page transition sprite art and authored timing remain unchanged; before/after captures are included separately.

## Domain and security: read-only

`supragna2k27.in` DNS returned NXDOMAIN. GitHub Pages API: `cname: null`, workflow build, HTTPS enforced, current URL `https://adithyasai1217.github.io/supragna2k27-website/`. A custom-domain certificate cannot be verified while DNS is unresolved. No domain purchase or settings change was performed.

GitHub.io response supplies HSTS `max-age=31556952`. The inspected response does **not** supply CSP, nosniff, X-Frame-Options, Referrer-Policy or Permissions-Policy headers. App HTML supplies CSP and referrer meta; `frame-ancestors` cannot work through meta. `public/_headers` and `.htaccess` apply only on compatible hosts, not GitHub Pages. Existing CSP remains unchanged (including narrowly scoped wasm permission and React style attributes). Dependency audit: 0 known vulnerabilities. Build credential, source-map, static-security and external-link checks pass. Public transfer details remain public by design; registration remains closed.

Manual owner setup, only after approval:

1. Verify domain ownership in GitHub account settings using GitHub's account-specific TXT value. Do not invent a token.
2. Set repository Settings -> Pages -> Custom domain to `supragna2k27.in`; remove conflicting apex records after consulting the DNS owner.
3. Apex A records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`. `www` CNAME: `adithyasai1217.github.io` (no repository path).
4. For apex deployment set `SITE_BASE=/`, `VITE_SITE_URL=https://supragna2k27.in`, then rebuild/deploy and enable Enforce HTTPS after certificate provisioning.
5. If retaining repository-only hosting for indexing, explicitly set `SITE_BASE=/supragna2k27-website/` and `VITE_SITE_URL=https://adithyasai1217.github.io/supragna2k27-website`. The current intended canonical default still points at the unresolved official domain; choose deliberately rather than silently changing ownership intent.
6. Recheck canonical, OG URL, sitemap/robots and direct routes on the chosen production origin. For response-only headers, an owner-approved Cloudflare Pages/CDN setup can apply the existing policy. Do not claim those headers active on GitHub Pages.

## Files and reproducibility

- `src/dragon/graphicsQuality.ts`: hints, governor, cadence and effect budget.
- `src/dragon/dragon3d.ts`: variant selection, shared byte/parse cache, DPR/frame scheduling.
- `src/dragon/DragonTrail.tsx`, `src/transition/FireDragonTransition.tsx`: pass native RAF timestamps only; no path changes.
- `src/home/Home.tsx`, `src/App.tsx`: intent-driven warmup and bounded shared preparation.
- `src/transition/mobilePlayback.ts`: orientation cache ownership.
- `src/components/SakuraCanvas.tsx`, `src/dragon/breath.ts`: Low ambient effect budget.
- `scripts/generate-dragon-tiers.mjs`, `scripts/adaptive-graphics.test.mjs`, `public/models/adaptive/*`: reproducible assets and preservation tests.
- Both CI workflows run the added tests. `AUDIT_REPORT.md` marks prior state historical. Evidence is under `audit/final-mobile`.

Node checks: `npm ci`, `npm audit`, `npm run lint`, `npm run build`; `node --experimental-strip-types --test scripts/*.test.mjs` (85 passing); all three `test_dragon_lead_in`, `test_school_row_path`, `test_transition_flight` programs pass. Root and repository-prefixed builds include static route shells and 404 fallback. No previous architecture-wide layout audit was repeated.

## Production-readiness checklist

- [x] Original GLB hash, geometry, rig and animation preservation; derivatives separate.
- [x] Registration closed; official event content/fees unchanged; no backend.
- [x] Unit/path tests, lint, TypeScript, build, secret checks and dependency audit.
- [x] Conservative adaptive rendering without repeated variant downloads.
- [ ] Owner review of draft PR; fresh merge/deploy approval.
- [ ] Physical-device visual/performance acceptance and thermal testing.
- [ ] Reproduce target Lighthouse scores on controlled release hardware; current targets unmet.
- [ ] Owner resolves DNS/canonical production-origin choice and verifies HTTPS/headers.

## Physical-device checklist (not performed)

- Budget Android 4 GB / 60 Hz, midrange Android 6-8 GB / 90 Hz, user's 144 Hz Android, Safari iPhone.
- Cold/warm first entry on Wi-Fi and constrained mobile data; rotation while loading and during transition.
- Scroll Home/Events/About forward/back slowly and quickly; check natural motion/turns and circle alignment.
- Repeated primary navigation, back/forward, tab hide/restore and interruptions; no stuck covers or flashing previous page.
- Observe real FPS/p95, memory/thermal behavior over 10-15 minutes, low-power mode and battery drain. Do not infer these from desktop emulation.
- Compare eyes, fangs, mane, claws, colors and silhouettes at native DPR; inspect Low closeup detail before acceptance.


## Final browser compatibility and recovery results

[Three-engine results](final-browser-compat.json): actual model rendering ready in Chromium Android emulation (Balanced), Firefox (High), WebKit iPhone emulation (Balanced); portrait and landscape checks; six navigations each; no page exceptions; one GLB request per session and two canvases after return to Events. Navigation including authored cinematic transition and route work ranged 2.48-7.59 s across these emulations; these are wall times, not click-handler latency. No claim that all navigation is instantaneous. [All 21 fault/device cases](fault-browser-results.json) pass, including stalled/failed assets/chunks, decode failure/stall, WebGL loss/restoration, Canvas2D failure, rotation, reduced motion, rapid clicks/history, invalid route and closed-registration query handling. [Transition capture results](final-transitions.json): before/after desktop and mobile opening screenshots, no page errors. Capture uses a QA-only RAF freeze; screenshots are not frame-timing evidence. An initial capture timed out because that QA freeze also stopped Playwright RAF polling; using timer polling corrected the harness without changing production code.

Found one existing repository-prefix issue during the targeted compatibility review: desktop transition torii image used `/images/torii.svg`. It now uses `BASE_URL`, preserving the image while allowing the GitHub repository prefix. Root transition captures remain visually unchanged.

Reproduction harnesses are in `tools/`. Run from repository root with Playwright/Lighthouse installed in isolated `tmp/qa-tools` and `PLAYWRIGHT_BROWSERS_PATH=tmp/browser-cache`. The `final-servers.mjs` harness expects current `dist`, baseline `tmp/final-baseline` built from the base commit, and prefixed `tmp/final-prefixed`; ports 5190/5191/5192. These local tools are not shipped to the production site. Benchmark hint overrides/RAF freezes are QA-only. Run benchmarks sequentially with other test workloads stopped. Install browser tooling separately; production dependency tree is unchanged.


[Prefix check](final-prefix.json): direct Events/About/Register/Engineering return 200; canonical and OG URLs use the configured repository origin/path; sitemap/robots include it; unknown route returns 404; selected GLB and desktop gate image load without 404s or page exceptions. The production origin variables were overridden only for this test artifact.

[Sustained smoke](final-sustained.json): 60 seconds of active scrolling plus eight transitions, four GC checkpoints; one model request, two canvases, no page exceptions, reported JS heap stayed 39.6 MB. `performance.memory` is rounded/implementation-specific; this short stable count trend does not prove absence of native GPU leaks or thermal issues. Source/resource cache intentionally persists for session reuse. Physical long-duration acceptance remains open.
