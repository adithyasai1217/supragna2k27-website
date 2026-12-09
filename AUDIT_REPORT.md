# Critical loading fix — 9 December 2026

Current implementation/evidence: [critical loading report](audit/critical-loading/REPORT.md). Previous sections describe historical releases and measurements.

# Full-quality restoration — 9 December 2026

Pending owner approval; not merged/deployed. The zero-compromise requirement supersedes adaptive fidelity reductions documented below. See [restoration report](audit/full-quality-restoration/REPORT.md).

# Final targeted mobile optimization — 8 December 2026

Current work: `codex/final-mobile-optimization`, based on fetched main `ac3285879735ab8a642577b3c12d81f1c6fe9c7d` (merged/deployed PR #21). This branch is **not merged or deployed**. Fresh owner approval is required before either action. DNS and hosting settings were inspected only.

The current report and evidence are in [audit/final-mobile/REPORT.md](audit/final-mobile/REPORT.md). Earlier audit sections below are historical evidence, including their test counts, measurements and release status. Registration remains Coming Soon; no backend, Firebase or gateway was added. Official event data, schedules, venues and fees are unchanged.

# Historical runtime reliability audit — 8 December 2026

Historical snapshot: PR #21 was subsequently merged and deployed as `ac3285879735ab8a642577b3c12d81f1c6fe9c7d` with owner approval. The original approval/deployment statements and 80-test count below describe that earlier audit, not the current branch.

Branch at that time: `codex/runtime-reliability-fixes`. Baseline fetched from `origin/main`: `c0754a851faaef320f7a6f1be5d588d7bdb3657f`. This section supersedes the historical audit below. No merge, deployment, DNS or hosting-setting mutation is authorized by this audit request or has been performed.

## Confirmed findings and fixes

| Severity | Reproduction / root cause | Rectification and final source location |
|---|---|---|
| High | Desktop Contact → Sponsors with an indefinitely stalled GLB stayed in `waiting`; route and decoration were joined with unbounded `Promise.all`. | Independent essential route load (20 s deadline) and decorative preparation (2.5 s budget), existing fallback on decoration failure, closing/opening watchdogs, abortable transaction subscriptions and monotonically increasing request IDs. `src/App.tsx:105`, `src/App.tsx:129`, `src/App.tsx:169`, `src/runtime/loading.ts:1`. Original flight timing remains 650/1500 ms in healthy cases. |
| High | Mobile Canvas2D returning null threw `Cannot read properties of null (reading clearRect)` and stayed in `closing`. | Validate both contexts before drawing; timed callbacks still complete without Canvas2D. Catch drawing exceptions and switch to the existing transition fallback. RAF/ResizeObserver cleanup remains paired with effect lifetime. `src/transition/MobileTransition.tsx:17`, `src/transition/FireDragonTransition.tsx:40`, `src/dragon/breath.ts:9`. |
| High | Failed/stalled lazy chunks and render exceptions had no React recovery boundary. | Global boundary in `src/main.tsx:11`; route and transition boundaries in `src/App.tsx:192`; independent decoration boundary in `src/dragon/LazyDragonTrail.tsx:12`. Themed Retry / Reload / Return Home screen in `src/runtime/ErrorBoundary.tsx:3`; bounded lazy route loading in `src/runtime/recoverableLazy.tsx:4`. Failed native module imports can be cached by the browser, so Retry starts a fresh document rather than repeatedly using a rejected import promise. A missing entry bundle itself cannot be repaired by React code that never loaded. |
| Medium | `/register/?school=engineering` → primary Register retained the school query. | Compare normalized pathname, search and hash, including empty search/hash, and remove only the exact deployment prefix. `src/runtime/location.ts:1`, `src/App.tsx:143`. History cancels stale requests; malformed encoded hashes cannot throw during scrolling. Registration stays closed for every query. |
| Medium | Mobile playback selected its sheet only at mount, while App selected its component from the current viewport on every render. | Lock desktop/mobile choice per navigation transaction. Resize selects the matching portrait/landscape sheet without resetting the phase clock; generation IDs ignore old orientation results and disposed subscriptions. Decode promises have a 5 s deadline and failed cache entries are evicted. `src/App.tsx:162`, `src/transition/MobileTransition.tsx:36`, `src/transition/mobilePlayback.ts:7`. |
| Medium | `/schools` worked in React but had no static route shell; old sitemap still advertised parked Gallery. CI overwrote 404 with Home metadata. | Add schools to the shared generated route list, emit a distinct noindex 404 shell, generate sitemap/robots from that list, remove the CI overwrite. `scripts/route-shells.mjs:4`, `scripts/route-shells.mjs:31`, `.github/workflows/pages.yml`. Existing themed not-found screen is retained, now explicitly named `NotFound` in App, separate from Registration Coming Soon. Static noindex is removed when React owns the page, preventing duplicate/persistent robots metadata. |
| Medium | Canonical/social/structured URLs were independently hardcoded; Twitter's template URL pointed to X rather than the page. | Shared validated `config/site.mjs:1`, `src/site/publicUrl.ts:1`, `src/UseCanonicalUrl.tsx:1`, `src/site/PageMetadata.tsx:1`, `src/home/Home.tsx:1`, `vite.config.ts:13`, route-shell generator and HTML template. `VITE_SITE_URL` controls the full public URL including an optional repository prefix. The intended official domain remains the default. |
| Medium | A stalled page-decoration model could leave an empty visual indefinitely, and asynchronous drawing/resize exceptions bypass React boundaries. | Existing static dragon fallback appears after 15 s while the original shared model request continues; it clears when the model is ready. Canvas-null, frame and resize errors are isolated; intro drawing errors now retain the existing CSS fallback and working Enter button (`src/intro/Intro.tsx:28`). Model readiness/loss/restoration subscriptions and resources are cleaned up. `src/dragon/DragonTrail.tsx:27`, `src/dragon/DragonTrail.tsx:47`, `src/dragon/DragonTrail.tsx:205`, `src/dragon/DragonTrail.tsx:246`. |

| Low | Direct trailing-slash routes did not mark the active primary link (`/contact/` returned no `aria-current`). | Normalize the active pathname before comparing links. `src/site/SiteNav.tsx:13`. No navigation options or layout were redesigned. |

The first three baseline reproductions are recorded in `audit/runtime-reliability/reproductions.json`. After fixes, bare Register removes the query, Canvas2D-null navigation completes without a page exception, and stalled GLB navigation completes with no transition left mounted.

## Additional Civil Engineering update requested during this audit

The owner supplied `LIST OF EVENTS FOR SUPRAGNA.pdf` on 8 December. Its complete one-page table was extracted and visually inspected. `src/data/officialEvents.ts:10` and `src/data/officialEvents.ts:67` now use this source for all four CE events:

| Event | Confirmed venue | Confirmed date/time |
|---|---|---|
| Bridge It | Transportation Lab | 19 February 2027, 11:30 AM; 20 February 2027, 2:00 PM |
| Seismic Table | Strength of Materials Lab | 19 and 20 February 2027, 2:30 PM on both days |
| Auto CAD | CE-105 | 20 February 2027, 11:30 AM |
| Civil Quest | CE-217 | 20 February 2027, 9:30 AM |

Eligibility, themes and faculty contact numbers were checked against the new PDF and preserved. Unspecified team size/prizes are not invented. A source-backed test checks all four venues, schedules, source filename and coordinator phones. This is the only owner-authorized official-content update in the runtime audit; other event facts and fees remain unchanged.

## Validation

- `npm ci`: passed after stopping the workspace's old Vite preview/esbuild process that held an executable open on Windows. The initial EPERM installation attempt was an environment lock, not a source failure.
- `npm audit`: zero known vulnerabilities, including low severity.
- ESLint, TypeScript, production build and security checks: passed. Both root-domain and repository-prefixed production artifacts were generated.
- 80 Node regression tests passed (74 existing + 6 added), covering deadlines/abort, URL identity, site configuration, schools/static 404/sitemap and all existing security/event/dragon checks.
- The three additional dragon path programs passed: nine hero sizes, six school-row widths and six transition widths. No path, rig, animation, model, texture, eye, claw, fang or original creative asset was changed.
- Browser results and exact coverage are recorded in `audit/runtime-reliability/browser-results.json`. The final layout sweep injects unavailable WebGL and HTTP 503 model responses deliberately to test independent content availability; actual-model tests are separate. A native static server serves real directory shells and a 404 fallback, rather than a dev server that silently makes all routes succeed.
- `scripts/runtime-browser.mjs` is an optional repeatable Playwright suite; browser installation stays outside the production dependency tree. Set `PLAYWRIGHT_MODULE` to the installed Playwright module URL and `RUNTIME_BASE_URL` to the production preview. `RUNTIME_FAILURES_ONLY=1` runs only fault injection. Results go to `tmp/runtime-browser.json`.

The completed matrix covers 14 active routes × 8 widths × 3 engines (336 root-route checks), plus 14 routes × 2 widths × 3 engines (84 repository-prefix checks). All passed in the stated graphics-isolation mode. All 21 fault/device checks passed, including actual Chromium WebGL context loss/restoration, Android navigation and WebKit iPhone navigation. Three post-update CE dialog checks passed (root mobile/desktop and prefixed mobile), with no overflow or page exceptions. A first context-loss test incorrectly waited for the intentionally hidden lost canvas to be visible; correcting the assertion to attached verified the existing hide-and-restore behavior. These are desktop browser engines/device emulations, not physical Android/iPhone or 144 Hz hardware certification.

## Measured performance and visual preservation

Fresh Lighthouse baseline/candidate comparison on the same Windows host, sequentially with no other browser workload, default simulated mobile throttling and the Lighthouse desktop preset. One run per variant/mode; differences this small do not establish a statistically significant speedup. Earlier parallel-workload pilot runs were confounded and are not used for this comparison.

| Artifact | Mode | Performance | LCP ms | TBT ms | CLS |
|---|---|---:|---:|---:|---:|
| Main baseline | Mobile | 79 | 752 | 894 | 0 |
| Final candidate | Mobile | 79 | 752 | 929 | 0 |
| Main baseline | Desktop | 99 | 903 | 0 | 0.000135 |
| Final candidate | Desktop | 99 | 903 | 0 | 0.000135 |

Accessibility / best practices / SEO were 100 in all four isolated runs. The final artifact was rechecked after the browser suite and CE update; the earlier candidate run scored 81 mobile / 99 desktop, while the final confirmation scored 79 / 99. Both are ordinary single-run variation, not evidence of a speedup. See measurements JSON for final numbers and tool versions. No content was newly hidden, no animation removed, and no extra interaction was added to obtain these scores. The existing intro still covers Home until entry; these initial-load scores do **not** measure high-detail dragon readiness.

Actual cold post-entry readiness, Chromium Pixel 7 emulation at 390×844 CSS pixels, DPR 2.625, CDP 4× CPU throttle, 150 ms latency and 200,000 bytes/s download / 93,750 bytes/s upload, first original dragon pose rendered (not just load-event fired):

| Artifact | Enter button available ms | Enter → rendered dragon ms | GLB request duration ms | Model transfer bytes |
|---|---:|---:|---:|---:|
| Main baseline | 4518 | 86396 | 70347 | 11267836 |
| Final candidate | 4521 | 86780 | 70785 | 11267836 |

No meaningful readiness improvement is claimed: the original high-quality download remains the bottleneck. Both tests had zero page exceptions and renderer DPR 1.25. Screenshots were taken only after timing finished. These software-GPU measurements cannot certify a physical phone's steady-state FPS.

Model review confirmed 11,267,536 bytes, Meshopt geometry and WebP embedded textures: 4096² + 4096² + 2048² = **144 MiB decoded RGBA before mipmaps** (approximately 192 MiB including a full mip chain), before geometry/framebuffers/PMREM. Original SHA-256 remains `cc6e72439d9a0bc48471de037b89e0a424d6464ce923f5e76f1a34763709547a`. Existing shared request cache, adaptive phone DPR/frame budget, hidden-document rendering suspension, off-stage render gating and GPU cleanup were retained. Sprite decoding is now bounded and orientation-correct; keeping both decoded orientation sheets can still cost tens of MiB.

KTX2/Basis could reduce GPU texture memory and transfer size, but requires a separately generated derivative, decoder/transcoder assets, material/normal-map checks and real-device/visual approval. No derivative replaced the original and none is represented as visually approved. Worker decoding / asynchronous shader compilation are follow-up options, not claimed optimizations. The large Three.js chunk still triggers Vite's >500 kB warning.

During rapid full-document replacement, two early WebKit runs reported an intermittent cancelled-request access-control error, and repeated software-GPU contexts stalled a later desktop-width attempt. An isolated eight-width WebKit abort sweep completed without that error. Final layout tests isolate unavailable graphics and wait for page content; real model/context-loss checks are separate Chromium tests. This is not proof of high-detail WebKit rendering on physical iOS.

Before/after mobile screenshots were inspected: original red/ivory/gold model, logo, scale, scene placement and cinematic theme are retained. Petals, countdown and breath frames differ with wall time; this is not a pixel-identical animation comparison. Original model/sprite provenance and all flight/path tests passed. No subjective claim of perfect motion on every device is made.

## Domain, deployment and owner approval

Read-only checks on 8 December 2026: `Resolve-DnsName supragna2k27.in` returned NXDOMAIN. GitHub Pages API returned `cname: null`, workflow publishing, HTTPS enabled and `https://adithyasai1217.github.io/supragna2k27-website/`. Therefore the official domain is **not currently configured**, independently of React/SEO fixes. No DNS or Pages settings were changed.

Owner-approved manual setup options:

1. To use the intended official domain, verify ownership in GitHub first using the account-specific TXT value it supplies. In repository Settings → Pages, set the custom domain to `supragna2k27.in` before pointing DNS at GitHub. Configure apex A records `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`, or the provider's supported ALIAS/ANAME alternative. If using `www`, CNAME it to `adithyasai1217.github.io` (no repository suffix). Remove conflicting records only after reviewing the provider's current records. Avoid wildcard records. Once validated/certificate issued, enforce HTTPS.
2. For that root-domain build, set Actions variables `SITE_BASE=/` and `VITE_SITE_URL=https://supragna2k27.in`. A workflow-published Pages site does not require a source CNAME file; its Pages custom-domain setting is authoritative.
3. If the owner instead explicitly wants the repository URL indexed while DNS is pending, set `SITE_BASE=/supragna2k27-website/` and `VITE_SITE_URL=https://adithyasai1217.github.io/supragna2k27-website`. This is an explicit owner choice, not an automatic replacement of the official domain. The code and both build formats were tested without changing repository variables.
4. GitHub Pages still ignores `_headers` and `.htaccess`. CSP is applied via built HTML; HSTS, X-Frame-Options, frame-ancestors and other response-only headers need a capable host/proxy. No weaker CSP or hosting migration was introduced.

Primary configuration reference: [GitHub custom-domain documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

Remaining limitations: physical low-end-phone GPU/FPS/refresh-rate testing, subjective cinematic approval, domain ownership/DNS setup, and any compressed model derivative remain unverified or require owner action. Registration and all query-linked registration destinations remain Coming Soon; no payment, Firebase, backend or authentication feature was activated. A browser tab with its main thread permanently blocked or a missing initial application script cannot be repaired by an in-app timeout.

**Release boundary: draft PR only. Fresh owner approval is required before merging or deploying this branch.**

---

# Historical audit (superseded for current runtime status)

# SUPRAGNA 2K27 production audit

Updated 7 December 2026, Asia/Calcutta. Branch: `codex/production-audit-fixes`. Review: [PR #2](https://github.com/adithyasai1217/supragna2k27-website/pull/2).

## Status and boundaries

This continues the existing audit and document-backed event update. It supersedes the earlier measurements and browser limitations in this file. No merge, production deployment, DNS, Pages setting, domain ownership or backend change was performed. The production website does not contain these pending PR changes yet.

The active red Chinese dragon GLB, original textures, rig, animation clips, jaw/eye mechanisms, claws, fangs, desktop transition timing is unchanged. The original audit preserved authored desktop routes; the later circle-waypoint follow-up intentionally updates Events/About school routes at the owner's request. The owner subsequently requested mobile motion changes; phone lanes, on-screen scale and transition timing now have a responsive treatment, described below. Official event facts, dates, fees and bank/UPI information remain unchanged. All original creative assets remain in the repository. Static payment summaries remain unverified and invalid for entry until organiser bank reconciliation.

## Measured performance

The Lighthouse results in this section were captured for commit 022117f before the mobile-motion follow-up below; they are not fresh scores for that follow-up. Production preview, same Windows machine and installed Chrome, Lighthouse 13.7.0. Mobile uses Lighthouse's default simulated slow-mobile network and 4x CPU multiplier; desktop uses its desktop preset. Baselines are single runs; candidate values are medians of three runs per mode, measured sequentially without concurrent browser workloads. Comparisons use detached worktrees, not changes to main.

| Version | Mode | Performance | LCP ms | TBT ms | CLS | Initial transfer bytes |
|---|---|---:|---:|---:|---:|---:|
| Main `f9ec178` | Mobile | 43 | 6761 | 5416 | 0 | 12,285,437 |
| Main `f9ec178` | Desktop | 66 | 1308 | 1056 | 0.009574 | 12,285,437 |
| Previous audit `7161402` | Mobile | 47 | 6692 | 2037 | 0 | 1,018,798 |
| Previous audit `7161402` | Desktop | 75 | 1174 | 531 | 0.009574 | 1,018,798 |
| Optimized candidate, three-run median | Mobile | 100 | 757 | 43 | 0 | 921,094 |
| Optimized candidate, three-run median | Desktop | 100 | 667 | 0 | 0.000149 | 634,238 |
| Final confirmation, lower machine benchmark | Mobile | 72 | 787 | 1931 | 0 | 921,231 |
| Final confirmation, lower machine benchmark | Desktop | 79 | 739 | 458 | 0.000149 | 634,375 |

After the final reduced-motion CSS and failed-module fallback changes, one confirmation run per mode measured mobile **72** (LCP 787ms, TBT 1931ms, CLS 0) and desktop **79** (LCP 739ms, TBT 458ms, CLS 0.000149). These lower scores are retained, not discarded. Lighthouse's machine benchmark index fell from about 3020 in the earlier candidate run to 587.5 in the mobile confirmation, suggesting substantial host performance variation; this is evidence of a confounder, not proof of its entire cause. Initial LCP remains below target, but the final confirmation does **not** establish the performance-score/TBT targets across slower conditions. Do not advertise a guaranteed 100 score. The three-run candidate medians and all final confirmations are separately recorded.

Accessibility, best practices and SEO were 100 in these runs. The separate optional agentic-browsing category was 50; its llms.txt/agent-description recommendations were not implemented. Full numeric run metadata and final confirmation are in [audit-performance-summary.json](audit-performance-summary.json). Baselines precede the 29-event catalogue follow-up; the optimized build includes it, so this is an end-to-end comparison, not an isolated experiment for each individual change.

**These are initial navigation/intro measurements, not a claim that the full dragon is interactive in 757ms.** Lighthouse does not count canvas drawing as LCP and does not press Enter. The gate rise/exit, entry interaction and full dragon remain. Previously Home also loaded behind the opaque intro; it is now visibility-hidden until entry begins, then revealed during the same exit. Transfer varies with DPR and responsive logo selection. Actual slow-device post-entry measurements are documented below.

The main application chunk is approximately 270.88 kB raw / 85.86 kB gzip; the separately loaded Three.js/dragon chunk is 685.72 kB raw / 175.01 kB gzip. The latter still triggers Vite's >500 kB warning. Code splitting avoids this cost on the entry screen, but does not eliminate it when the dragon is needed. No artistic shader, texture-resolution, DPR or model-quality downgrade was made to hide this cost.

## Confirmed issues and implemented fixes

| Finding | Change and reason |
|---|---|
| Entry screen imported Three.js, created a WebGL renderer and PMREM environment for flat sun/glow/gate planes | `src/intro/Intro.tsx` and new `src/intro/stage.ts` use Canvas2D with the equivalent original projection, gate dimensions, sun/glow parameters and timing. Projection regression checks old math at five viewports and multiple rise/exit times. The original gate vector is preserved for the page transition zoom. |
| SVG turbulence had expensive first rasterization even after removing Three.js | Bake the original gate and background noise at their existing raster sizes. `scripts/bake-intro-assets.mjs`, `scripts/assets/*`, `public/images/intro/*`, `src/styles/theme.css`. Visible pixels match native SVG raster exactly; invisible RGB in fully transparent pixels may differ. SHA manifests guard the sources and results. |
| Home paint/petals competed with the opaque intro | `src/home/Home.tsx` hides only the covered Home subtree until entry starts and pauses its Sakura canvas. `inert` is retained. The logo's priority rises when entry starts. Content appears during the original fade; no additional click or wait is introduced. |
| Home/About/Events content depended on fetching the renderer module | `src/dragon/LazyDragonTrail.tsx` separates page content from decorative 3D loading, with a static fallback only on a failed renderer download. `src/App.tsx` / `src/transition/FallbackTransition.tsx` allow navigation to complete if the transition dependency fails. Normal cinematic rendering is unchanged. |
| GPU frames submitted for an empty/not-ready dragon | `src/dragon/dragon3d.ts` skips empty GPU renders and clears once after a visible actor hides. It adds testable ready/lost/failure state without changing pose/path math or the shared model-request cache. |
| Petals continued after live motion-preference changes and did needless hidden-document work | `src/components/SakuraCanvas.tsx` subscribes to reduced motion/visibility, cancels/clears appropriately and resumes one loop. Fine-pointer intro pulse also now obeys reduced motion. Normal petal density, shapes and motion are preserved. |
| Small displays fetched only the full logo; favicon used a large artwork source | `scripts/optimize-responsive-images.mjs`, responsive 620px logo and 64px favicon. The original 1774px logo remains the high-density option; no original image is overwritten. Home-only gate preload in `scripts/route-shells.mjs` respects deployment base. |
| Four archived, non-runtime GLBs inflated every deployment | `scripts/production-assets.mjs` excludes only their output copies after build, guarded against runtime references. Sources remain untouched. Opt in with `INCLUDE_ARCHIVED_ASSETS=true` for historical URLs. |
| Editing after payment could invite another transfer | Registration adds an explicit instruction to retain the original reference/UTR and ask an organiser before changing the pass or paying again. Fees and payment logic are unchanged. |
| Apache policy repeated a directive | Removed only the duplicate Permissions-Policy line. This does not make Apache configuration effective on GitHub Pages. |

### Visual comparison

The entry screen was compared to the previous audit build at 390x844 after the rise settled. Mean absolute channel delta: 0.833/255; 8,045 of 329,160 pixels exceeded a 15-channel delta. Screenshots were visually inspected: gate shape, scale, sun, typography and spacing retained; minor browser raster/glow/antialiasing differences remain. This is not a claim of identical pixels on every GPU.

[Before](docs/audit/previous-intro.png) / [optimized](docs/audit/optimized-intro.png). The original SVG and model are preserved; only the entry renderer implementation and reusable rasterization changed. No current renderer should be described as a new or simplified dragon.

## Asset investigation

Deployment bytes: main 125,419,851; previous audit 125,468,200; optimized approximately 83.27 million. Most reduction is 42,655,948 bytes of archived model output, not a reduction in the active dragon download. See [asset inventory](docs/audit/asset-inventory.json).

| Archived model, still in public/source | Bytes excluded from default dist |
|---|---:|
| crimson-flight.glb | 9,502,960 |
| dragon.glb | 3,343,772 |
| ryu-original.glb | 18,558,168 |
| ryu-rigged.glb | 11,251,048 |

No active src runtime reference uses these models; model regression tests still read the preserved files. After a future deployment their historical model URLs will stop serving unless the opt-in is used. No permanent source deletion occurred. Other large retired art and legacy-component assets were conservatively retained; a text reference is not proof of an active route dependency.

The active `red-chinese-dragon.glb` is 11,267,536 bytes and already uses meshopt compression, quantization and WebP textures. Its three images are 4096x4096, 4096x4096 and 2048x2048. Whole-file gzip: 10,676,811 bytes; Brotli q6: 10,664,908 bytes, only about 5% saving. A second lossy compression or lower-resolution texture/model derivative was not substituted. Decoded RGBA textures alone are approximately 144 MiB before mipmaps and other GPU resources.

## Browser, interaction and failure verification

Actual headless Playwright engines installed and launched: Chromium 159.0.8154.6, Firefox 159.0, WebKit 27.2. WebKit is a Playwright engine build, not proof of branded Safari behavior on Apple hardware. Pixel 7 and iPhone 13 profiles are emulation, not physical devices.

The production suite checks all 13 active pages at widths 320, 375, 390, 430, 768, 1024, 1440 and 1920 in all three engines: 312 geometry cases. It checks horizontal overflow, missing images, school dialogs and Escape, all 29 event cards, Management search/details, registration context, empty-form errors, one-day/day selection, 300/500 UPI amount, stable edit/resubmit reference, PNG download, primary navigation, history and refresh. Native `WEBGL_lose_context` loss/restoration, WebGL unavailable, model 404 and reduced-motion navigation were exercised. The browser report distinguishes expected fault-test errors from normal-page errors.

A WebKit screenshot helper attempts to inject an inline stylesheet which the strict CSP blocks. That warning is classified only during the screenshot call; CSP was not weakened. Normal-page console errors and failed network requests are reported separately. The first final WebKit run completed 26 functional cases but logged one access-control diagnostic when the harness abandoned an in-flight GLB during hard navigation. That run is retained in the evidence. A focused final WebKit rerun awaited model readiness before hard navigation: 26 cases passed with no console errors or failed responses. Earlier harness timing/target mistakes were also corrected; this does not claim that interrupted requests never produce browser diagnostics.

Final Chromium, Firefox and focused WebKit runs each passed 26 cases, including renderer/core-chunk failures. Android and iPhone emulation also passed. Final results and any supplemental checks are recorded in [browser results](docs/audit/browser-results.json). These are geometry and workflow tests, not a guarantee that every rendered angle or external app works perfectly. Native UPI handoff/settlement, physical low-end devices, native print dialogs, social crawler rendering and field INP remain untested.

### Slow mobile and CPU simulation

A separate Chromium Pixel 7 emulation applies actual CDP network throttling (200,000 bytes/s download, 150ms latency) and 4x CPU slowdown. An initial cold run measured 7.63 seconds until the intro text was fully opaque and approximately 87.21 seconds from Enter to decoded/cloned model-ready signal, with a maximum observed post-entry main-thread task around 6.68 seconds. This signal is not proof that every GPU upload/first frame has completed. Download, high-resolution texture decode/upload and shader setup remain expensive; the timing is from software/headless emulation, not physical hardware or a field percentile.

The diagnostic run subsequently reached Contact and About without another GLB request, then hit a harness mistake querying Home-only petals on About. Its partial timing is retained as such. A subsequent throttled run measured 5.58 seconds to opaque intro text and 87.65 seconds to model-ready; Contact/About/Home navigation and single-request checks passed, then failed a fixed 350ms canvas-clear assertion under load (the final signal-based run below confirms delayed completion). That failure is not represented as a complete pass. A focused no-WebGL motion test passed clear, pause and resume in Chromium, Firefox and WebKit (see [motion-results.json](docs/audit/motion-results.json)); expected GLB failure was injected there to isolate the petals. The corrected signal-based final run completed successfully: intro text fully opaque in 10.33s, Enter to model-ready 88.51s, one GLB request through Contact/About/Home navigation, maximum observed post-entry task 5.787s, and successful petal clear/pause/resume. Reduced-motion clear took 3.942s under this load, so a functional pass does not imply immediate responsiveness on slow hardware. See [slow-device-results.json](docs/audit/slow-device-results.json); earlier partial evidence is retained in [slow-device-partial.json](docs/audit/slow-device-partial.json). The slow cold-load limitation is real even though initial Lighthouse targets pass. Further material/texture/model quality changes would require a separately reviewed artistic trade-off. No spinner-only or static-dragon substitute was used in successful normal rendering.

## Registration and static security

The existing regression suites continue to cover CSPRNG references, 300/500 amounts and QR decoding, mismatched event IDs, phone/email/form validation, invalid characters, long names and summaries. In each browser the form was edited and resubmitted with the original reference retained. The on-page summary and downloaded PNG retain explicit PAYMENT NOT VERIFIED / NOT VALID FOR ENTRY wording and source event eligibility conditions.

A static site cannot authenticate a summary, verify settlement, enforce UPI request amounts, stop an edited screenshot, or provide authoritative multi-tab/cross-device idempotency. Organisers must match the actual bank credit, correct recipient, amount, reference/UTR and attendee, then maintain a controlled approval/admission register. See [PAYMENT_ARCHITECTURE_RECOMMENDATION.md](PAYMENT_ARCHITECTURE_RECOMMENDATION.md). No secrets, server signing keys, Firebase, authentication, database or gateway were added. Public banking/contact fields are intentionally public. Client-side cryptography is not represented as payment verification.

`npm ci` succeeded with the existing lockfile. `npm audit --audit-level=low` reported zero known vulnerabilities among 314 installed packages. Build-time source/public/dist scans continue to block private credentials and published source maps. Zero known audit advisories does not establish absence of all vulnerabilities.

## Domain and headers

`supragna2k27.in` and `www` returned public DNS NXDOMAIN (Google DNS and Cloudflare/Windows resolver checks). GitHub's Pages API reported `cname: null`, workflow deployment, HTTPS enabled at the repository URL; Actions variables were empty, so SITE_BASE is unset. There is no source CNAME file; for this Actions deployment, configuring Pages is required and simply adding a CNAME file is not a fix. The custom domain fails before HTTP/TLS, not because of a React route or a local browser-only failure. Domain ownership/registration status is not inferred from NXDOMAIN.

The repository URL responded HTTPS 200 and supplied HSTS max-age=31556952. Response CSP, X-Frame-Options, nosniff, Referrer-Policy and Permissions-Policy were absent. Supported HTML meta CSP and strict-origin-when-cross-origin referrer policy remain. `_headers` and `.htaccess` are not enforced by GitHub Pages; frame-ancestors cannot be supplied through meta. A CDN/compatible static host is required for the missing response policies. No ineffective substitute or weakened CSP was introduced.

Canonical/social URLs deliberately still target the intended `https://supragna2k27.in` domain, so they currently point at an unresolved host. This SEO limitation remains until the owner either configures that domain or approves a permanent switch of public URLs to repository Pages. Root, repository-prefix (GITHUB_PAGES=true), and explicit custom-root (GITHUB_PAGES=true, SITE_BASE=/) builds passed. Chromium checked all 13 generated route files for HTTP 200 in each Pages variant, deployment-prefixed local assets, registration refresh and Home navigation/art loading; no failed asset responses were observed. Evidence: [base-build-results.json](docs/audit/base-build-results.json). Root/repository base support is in code; local success cannot prove live custom-domain TLS, assets, redirects or direct routes before DNS/Pages setup. Existing live direct-route behavior is not changed until PR deployment.

Exact manual steps, approval boundaries and official GitHub instructions: [DEPLOYMENT_RECOMMENDATIONS.md](DEPLOYMENT_RECOMMENDATIONS.md). No domain, hosting, merge or deployment action was taken.

## Reproduction and evidence

- `npm ci`, `npm audit --audit-level=low`, `npm run lint`, `npx tsc -b`, `npm run build`.
- `node --experimental-strip-types --test scripts/*.test.mjs`: 39 passing tests, zero failures at this revision; final lint and credential scans also passed.
- `node scripts/test_dragon_lead_in.mjs`, `node scripts/test_school_row_path.mjs`, `node scripts/test_transition_flight.mjs`: nine/six/six viewport sets passed.
- CI now includes the new intro projection, raster manifest and archive-exclusion tests plus the existing model/flight suites. Original creative assets are still available to those tests.
- For optional browser QA, install Playwright outside the production dependencies, install its three engines, set PLAYWRIGHT_MODULE to the absolute/local module entry, optionally PLAYWRIGHT_BROWSERS_PATH, and run `node scripts/browser-audit.mjs` against a root production preview at 5184. AUDIT_BASE_URL and AUDIT_OUTPUT override its target/output. `scripts/slow-device-audit.mjs` runs the separate slow-device case at 5184. `scripts/motion-preference-audit.mjs` isolates live petal clear/pause/resume in all three engines, deliberately failing WebGL/model loading so GPU work does not obscure that check. AUDIT_ENGINES=webkit selects a focused engine rerun in the main suite (without device emulation). These scripts do not deploy or send payments.
- `scripts/bake-intro-assets.mjs` regenerates exact-size raster assets with native Chromium and sharp; `scripts/optimize-responsive-images.mjs` regenerates the responsive logo/favicon. Source/output manifest tests catch accidental source mismatch.
- Compact performance, browser, DNS and asset evidence is committed under `docs/audit/`; full local Lighthouse traces and browser screenshots are in ignored tmp. Evidence is dated, not a promise of future hosting state or future scores.

## Remaining approval-dependent work

1. Review PR #2 before merge/deployment. Production remains unchanged by this continuation.
2. Configure/verify the custom domain and later test its certificate, redirects, real route responses and assets. Approve CDN/host changes if response security headers are required.
3. Review high-detail dragon cold-load performance on physical Android/iPhone hardware. The unchanged large model/textures remain a significant slow-network/GPU bottleneck. Adaptive quality was not added because a measured, visually validated quality floor is not established.
4. Actual UPI settlement and entry authenticity require organiser reconciliation or a separately approved backend. Do not issue verified admission solely from browser summaries.
5. Intentional sponsor/media placeholders, missing organiser schedules/venues and earlier Robo War weight ambiguity remain organiser content questions. No facts were invented to fill them.

## Mobile motion follow-up

The owner reported that phone transitions looked poor and scroll flight moved almost straight down. Confirmed causes: a minimum 66/68px body width reused on phones; school/event waypoints sharing the same 82%-width lane; and an opening clock based on wall time, which could consume most of the flight during the first shader/texture upload. The gate's CSS zoom could also finish while a slower dragon crossing was still in progress.

- `src/dragon/mobileFlight.ts` supplies phone body/crossing scales and a continuous document-space S lane. `DragonTrail.tsx` samples long gaps at regular intervals so the 29-event section cannot flatten the route. Reversing scroll follows the same lane; existing limb, jaw, eye and travelling tail animations remain active.
- `src/transition/flight.ts` uses shallower phone turns. `FireDragonTransition.tsx` warms the exact model off-screen behind the cover and advances mobile opening time by at most 50ms per rendered frame. This avoids jumping to the end after a stalled frame; slow hardware can take longer in wall time. Desktop crossing size, path and clock remain unchanged.
- The mobile gate zoom follows that same progress value, with an ember backdrop and phone-sized torii. It holds its pose during model preparation and stays synchronized if frames are slow. No model, texture, bone, material or animation clip was edited.
- Added three meaningful phone route/clearance/stalled-frame regressions; 42 automated tests, ESLint, TypeScript/production build and the existing nine/six/six viewport flight scripts passed. `scripts/mobile-motion-audit.mjs` exercises scroll/reverse-scroll and the actual phone crossing in Chromium, Firefox and WebKit, including a gate-opacity and frame-progress check. Final checks passed in all three engines: Chromium 29 opening samples, Firefox 32, WebKit 29; largest progress increment 0.034, with gate opacity 1 around one-third of the crossing and successful navigation to Contact. Results/screenshots are recorded under [docs/audit/mobile-motion](docs/audit/mobile-motion). The Chromium transition screenshot uses a brief debugger pause to capture a rendered pose; the frame-progress checks run through the complete crossing. Browser profiles remain emulation; this is not physical-device certification or a guarantee of high FPS on every phone.

The earlier audit's preserved-path statements refer to its original scope; this follow-up intentionally changes the phone route/scale/timing at the owner's request. The slow-network high-detail asset limitation and approval boundary for deployment remain.

## School circle follow-up

Events and About now use the five actual medallion centers, in displayed order: Engineering, Science, Management, Arts & Commerce, Law. Removed the side-lane substitutions, last-circle offsets and reversed desktop About order. The head of the route is pinned to the interpolated waypoint while the body keeps its rounded curve; the correction blends in/out to avoid a jump at the school section. On mobile About, the first circle remains the target until that circle reaches the viewport, rather than being passed above the fold.

The long catalogue-to-school approach and Events exit are regularly sampled to prevent Catmull-Rom overshoot/hairpin loops when adjacent control-point gaps differ greatly. About leaves Law to the right before turning down toward the committee, with descent banking delayed until after the circle row. The original model/rig, travelling body/tail wave, page transition, pricing and navigation remain unchanged.

Validation: 45 automated tests, ESLint, TypeScript and production build passed, including six-viewport exact-center/sequence regressions, a Law-exit regression, and a long-catalogue no-backtracking test. Browser geometry checks compared actual DOM circle centers with waypoint coordinates, then measured the rendered route endpoint at each scroll stop. Final 1440px Chromium checks passed on both pages (maximum endpoint error 2.30 CSS px for Events and 0.96px for About; fractional scroll stops round to CSS pixels). Earlier 390px candidate checks passed both pages with maximum errors below 0.21px, before the additional desktop approach/exit refinement. They are not physical-phone tests.

Final desktop results and inspected screenshots: [school-circles](docs/audit/school-circles). `scripts/school-circle-audit.mjs` is an optional Vite-dev check at localhost:5183 (PLAYWRIGHT_MODULE / PLAYWRIGHT_BROWSERS_PATH as in the other browser scripts; AUDIT_ENGINES and AUDIT_WIDTHS select cases). It reads the existing Vite renderer module, waits for fresh converged frames and tolerates integer scroll rounding. This checks the route endpoint/centerline, not a claim that the dragon's nose tip is pixel-aligned with a label. Earlier harness mistakes reading an unrendered curve or sampling stale frames were corrected; they are not reported as app defects. No production deployment was performed.
