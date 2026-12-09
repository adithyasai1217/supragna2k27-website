# Critical production loading fix — 9 December 2026

Base/deployed release before work: `eeece8e9b5c4bde55e2385610513285417022d68` (PR #23), verified successful Pages workflow run 48233999690. PR #22 was merged/deployed as 168fe01; its quality reductions were superseded by PR #23. Source reports mentioning drafts/previous approvals are historical. This task authorizes normal validated merge/deployment in this repository only.

## Diagnosis

Two application-level priority dependencies were verified. Home gave its original responsive logo low fetch priority while intro was visible. Its download could not begin until Home's lazy React chunk mounted. Model byte prewarming dynamically imported the entire dragon3d module (roughly 692 KB uncompressed including Three.js) before starting the 11.27 MB original GLB. On mobile baseline the module started at 3.727 s and model at 7.086 s. These are avoidable network/initialization dependencies, not evidence that mesh detail must be reduced.

Network delivery also matters: production document curl observation DNS 13 ms, TCP cumulative 93 ms, TLS cumulative 207 ms, TTFB 503 ms, total 503 ms; these are cumulative curl milestones, not separate phase durations. Earlier live Low file transfer was ~132 KB/s and 31.8 s for 4.2 MB; this historical observation is not an original-model benchmark. An 11.27 MB file cannot arrive within 5 seconds over such a connection. No evidence of DNS/base-path/deployment failure or mandatory model-related screen was found. Original HTML/branding and Enter are independent from model completion; authored intro covers the homepage logo until Enter. Do not confuse network completion with visible logo reveal.

## Fixes

- HTML preloads the exact existing logo URL/srcset/sizes with high priority; Home image also high priority. No pixels, dimensions, responsive candidates, typography or branding changed.
- New `src/dragon/modelBytes.ts` has a single same-origin, fixed static GLB request/cache, independent of Three.js. XMLHttpRequest is used for asynchronous binary asset bytes (not a backend/API); completion/error/180 s timeout handled, failed cache resets for recovery. Test proves concurrent callers deduplicate and failed download can retry. No credentials, storage, external service or dependencies introduced.
- Home starts background model bytes after critical logo decode. Enter reuses the same request. Heavy GLTF/Meshopt module/renderer initialization remains lazy, parsed source shared. Routes/content never await this download; existing navigation budgets/watchdogs remain. No extra variant requested.
- Existing browser caching/stable original asset URL retained; no cache-busting URL churn, service worker or hosting configuration. Existing asynchronous loader/image decoding and renderer disposal retained. No speculative compression or shader/material changes without measured benefit.

## Paired measurements

Local production builds, cold browser contexts, actual laptop Intel GPU through Chromium ANGLE D3D11. Desktop 1440x900 DPR1: 20 ms latency, 5,000,000 B/s, CPU1x. Android emulation 390x900 DPR2: 100 ms, 1,000,000 B/s, CPU4x. Not physical phone testing. Single runs; hardware scheduling noise and parallel test contention may affect values. JSON waterfalls include all resource starts, durations, bytes, paints and long tasks. Screenshots are captured after timings, not timing evidence.

| Observation (navigation start) | Desktop before | Desktop after | Mobile before | Mobile after |
|---|---:|---:|---:|---:|
| Enter button attached/available | 1.580 s | 0.776 s | 3.928 s | 2.088 s |
| Intro removed / content navigation available after automated Enter | 4.568 s | 3.139 s | 7.521 s | 4.258 s |
| Logo loaded and visible after intro exit | 4.627 s | 3.163 s | 8.836 s | 4.321 s |
| First fully posed original dragon frame | 8.267 s | 4.946 s | 21.614 s | 19.845 s |
| Logo request start / completion | .596 / .693 s | .149 / .329 s | 2.404 / 3.139 s | .172 / 1.387 s |
| Model request start | 1.600 s | .774 s | 7.086 s | 2.077 s |
| Model request duration | 3.789 s | 3.209 s | 12.831 s | 16.030 s |

The early mobile model starts sooner but its transfer duration is longer; report both rather than attributing all elapsed time to decoding. Broadband dragon target met in this trial, mobile 5-10 s not met. Logo network completion <1 s broadband is met, but actual homepage logo visibility <1 s is not (preserved intro intentionally covers it). Navigation under3 s narrowly missed after intro; no artificial animation time was removed because cinematic behavior is protected. Enter responsiveness is measured by available actionable DOM, not proof of worst-case input latency.

Separate geometry decode, image decode, driver shader compile and GPU upload durations were not isolated: first-pose latency includes them. No fabricated per-stage numbers. JS parsing/execution and LCP/TBT require trace/Lighthouse attribution; unattribuable native time cannot truthfully be labeled shader time.

## Fidelity

Original GLB SHA-256 before/after: `cc6e72439d9a0bc48471de037b89e0a424d6464ce923f5e76f1a34763709547a`, 11,267,536 bytes. No asset changes at all. Original geometry/textures/maps/materials/rig/animation/path/camera/light source unchanged. Full-quality-only selection, native DPR and full effects from PR #23 remain; older downscaled files remain archived and unselected. No lossy or quantized derivative used. Main bundle/module resource sizes are in waterfalls; dragon module 691,836 -> 691,708 bytes in measured builds; the dependency split matters more than its tiny size change.

## Scope and limitations

No official event, dates, venue, fees, coordinator, school, registration, SEO, DNS, canonical or hosting configuration changes. Registration stays Coming Soon. No deployment to supragna.in. No guarantee of 5-10 s on slow production connections or limited GPUs; visual quality takes priority. Browser count/short navigation smoke tests cannot prove absence of native GPU leaks or certify thermal behavior; long physical-device testing remains necessary. Existing archival quality reports describe historical reductions, not this runtime.


## Validation and test-environment qualification

86 Node tests pass, including new concurrent static-byte deduplication/error-retry regression. ESLint, TypeScript/production/security/static build checks, zero-vulnerability dependency audit and all three path programs pass. Three engines load original High model, portrait/landscape and six navigations each: one GLB request, two canvases after return, no page exceptions. Root and prefixed direct route checks return 200, unknown path 404; no missing assets. Identical seeded camera/light/pose screenshots compare pixel-identical to the original full-quality reference under every simulated hint. Registration remains Coming Soon.

Software-GPU context-restoration test hit its 6 s click timeout twice. An isolated identical check reproduces on both unchanged baseline (6.365 s timeout) and candidate (6.120 s timeout); no new context/rig/material code changed. Original full-resolution reupload in SwiftShader blocks native work. The unmodified 21-case fault/device suite was rerun using actual Intel ANGLE D3D11 via a QA-only Playwright launch adapter, retaining every assertion/timeout; context-loss/restoration passes there. This is an environment qualification, not proof that software rendering is smooth. A second failed run also hit empty responses while the test build was being refreshed; browser tests now run against stable completed artifacts. These failed attempts are disclosed rather than erased or counted as successes. Software rendering remains a known limitation; no quality reduction was used to fix its benchmark.

Visual scripts freeze RAF only inside QA after setting identical posed spine/time, not in product code. Screenshots at end of performance runs are not synchronized animation frames and should not be used for pixel diffs; `*-studio.png` is the deterministic comparison.


## Lighthouse paired diagnostic

Same Lighthouse 13.7, local completed production builds, Chromium Intel ANGLE D3D11; only URL switched between saved baseline 5193 and candidate 5190. These initial-load audits do not click Enter. Scores are single lab runs, not physical-device ratings.

| Metric | Mobile before | Mobile after | Desktop before | Desktop after |
|---|---:|---:|---:|---:|
| Performance | 39 | 92 | 56 | 75 |
| FCP | .968 s | .751 s | .544 s | .531 s |
| LCP (Lighthouse simulated) | 65.146 s | .751 s | 1.760 s | 9.993 s |
| TBT | 8,052 ms | 335 ms | 1,660 ms | 0 ms |
| CLS | 0 | 0 | 0 | .000135 |
| Accessibility / BP / SEO | 100/100/100 | 100/100/100 | 100/100/100 | 100/100/100 |

Desktop LCP regressed in this Lighthouse simulated metric despite FCP/TBT improvement; do not hide it or claim every target met. Its LCP node is the unchanged intro vertical kanji, with the trace breakdown reporting ~856 ms element render delay vs the simulation's ~9.99 s. This is distinct from timed logo reveal or actual first dragon frame. Lighthouse simulation and concurrent background-transfer graphs can differ from measured event timings; the raw report is retained for reproduction. No cinematic content/timing was changed to inflate the score.

Reproduction: install Playwright/Lighthouse in existing isolated `tmp/qa-tools`, set `PLAYWRIGHT_BROWSERS_PATH=tmp/browser-cache`, run tools from repository root. Baseline is built from eeece8e into tmp/critical-baseline and served on5193; candidate dist on5190. Profile uses CLI port/label. QA tools never ship in the application bundle. Full per-resource network waterwalls and long-task observations are in paired JSON; full Lighthouse reports are gzip JSON. `before/after-*.png` performance captures are not synchronized-pose diff fixtures.


JS boot/parse/script attribution, CSS/font request timings and long-task detail are extracted in `trace-attribution.json`. Native/driver work is not separately attributable to texture vs shader from these browser observations. First-pose timing observes completed CPU-side renderer submission of a nonempty posed spine; screenshots subsequently confirm visible full detail. No GPU timestamp/compositor presentation timestamp was instrumented.

The route-shell generator removes the Home logo preload on every non-Home route and 404; a regression fixture asserts this, avoiding wasted critical bandwidth on direct event/contact entry. Existing responsive logo source selection remains byte-identical.

Rejected restoration warm-up trial: one hidden render before announcing restored readiness did not resolve the software-rendered click timeout (candidate still ~6.075 s timeout). Reverted entirely; no GPU/scene initialization change is retained beyond deferring the module import. This avoids presenting an unmeasured warm-up as a fix.


Timing qualification: Playwright button availability is an upper-bound observation after document load, not a compositor timestamp or physical-user visible/settled button measurement. The original CSS staggers Enter by 1.4 s and animates it for 1 s; automation can act on an opacity-animated control before a person would choose it. Those authored delays remain unchanged to preserve intro behavior. LogoVisible is the observed post-Enter reveal, not the early HTML preload completion. These distinctions prevent claiming an instantly visible interactive intro solely from a DOM query.


## Slow-network result and final local validation

Paired Pixel 7 emulation, CPU4x, latency150 ms, 200,000 B/s download / 93,750 B/s upload, software GPU, original 11,267,536 B, native DPR2.625: baseline Enter-to-pose **84.915 s**, request **72.021 s**; candidate Enter-to-pose **87.160 s**, request **79.931 s**. Candidate Enter availability observed at6.376 s vs7.643 s baseline. No page exceptions. Slow-network dragon time did not improve in this trial and remains a limitation; do not substitute the broadband result for it. Early priority/dependency fixes improve critical usability but cannot guarantee faster delivery of an unchanged large asset over every connection. No lossy/downscaled fallback was used.

The isolated final hardware-backed 21-case recovery/device suite passed all cases, preserving assertions and deadlines (`recovery-results.json`). The full layout sweep passed 24 width/engine cases, each14routes (336 route checks). That sweep's later fault portion recorded one reduced-motion timeout while another software-GPU diagnostic ran concurrently; see `layout-run.json`. Its isolated final rerun passes. Default software-GPU restoration timeout remains baseline-reproducible, not suppressed; see `software-gpu-results.json`. This limitation is not a claimed successful software-GPU test.

Changed implementation: index.html (responsive critical preload), Home.tsx (high logo priority, lightweight background bytes), dragon/modelBytes.ts (deduplicated static loader), dragon3d.ts (reuse that loader), route-shells.mjs (Home-only preload), targeted loading/route regression tests and both CI test lists. Audit documentation/evidence only otherwise. No package/dependency, geometry, texture, rig/path/camera/light/effect, domain, canonical or hosting change. Safe merge/deploy uses normal protected GitHub workflow; release identifiers and live verification are reported with the final delivery.
