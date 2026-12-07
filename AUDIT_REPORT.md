# SUPRAGNA 2K27 audit and fixes

Date: 7 December 2026 (Asia/Calcutta). Initial local base: e41abe9. Final remote base incorporated: f9ec178 (newer dragon/model work). Branch: codex/production-audit-fixes.

## Review status

Targeted fixes are ready for review. This is not an assertion that every device or production hosting configuration is verified. Main has not been modified or deployed by this audit. No backend, authentication, database or payment service was introduced. Official event data, dates, fees, bank/UPI details, dragon GLB, rig, authored animation and flight paths were preserved.

## Confirmed issues and changes

Locations refer to this branch; line numbers identify the relevant implementation entry point.

| Severity | Confirmed issue / root cause | Fix / affected location |
|---|---|---|
| High | WebGLRenderer construction could throw from an active effect and disrupt the page. Model-load failures had no visual fallback. | Nullable renderer creation, themed static dragon/gate fallback and independent transition completion. `src/dragon/dragon3d.ts:22`, `src/dragon/DragonTrail.tsx:33`, `src/intro/Intro.tsx:36`, `src/transition/FireDragonTransition.tsx:44`. Unsupported WebGL and a failed model request were exercised in local test harnesses. |
| High (performance) | Home animated and loaded the active dragon behind the opaque entry overlay. The intro also cloned a model it never displayed. | Mount the flight canvas only after entry, begin the shared model request during the gate exit, and instantiate the intro renderer without a dragon. `src/home/Home.tsx:41`, `src/intro/Intro.tsx:37`, `src/dragon/dragon3d.ts:79`. Normal flight quality and path math unchanged. |
| Medium | Valid event-specific registration URLs were ignored, losing the user's context; arbitrary IDs were indistinguishable from valid links. | Resolve IDs against the actual school/department/event data, show an event-of-interest hint, reject mismatched IDs as a general-registration warning. This does not claim an event booking. `src/data/registrationContext.ts:5`, `src/pages/registration/Registration.tsx:29`. |
| Medium | Editing and resubmitting a summary generated a different random reference, making reconciliation confusing. | Retain one CSPRNG reference for that mounted form and ignore submission after completion. `src/pages/registration/Registration.tsx:42`. Refresh/new tabs still create new references by design; no cross-device idempotency is claimed. |
| Medium | Changing the URL's pass parameter on an already-mounted registration page did not update selection. | Synchronise an actual URL pass change and return to editable state. `src/pages/registration/Registration.tsx:43`. Fees remain Rs. 300 / Rs. 500. |
| Medium | Phone validation discarded all non-digits, so letters embedded in an otherwise valid number were accepted. Inputs lacked required semantics and length bounds. | Reject invalid characters before normalisation; retain supported +91/0/formatting conventions. Add required and bounded inputs. `src/data/registrationConfig.ts:71`, `src/pages/registration/Registration.tsx:83`. |
| Medium | Payment summary copy said access to all events even though some events have eligibility restrictions. | On-page and downloaded summaries explicitly retain event eligibility conditions and unverified/no-entry warnings. `src/pages/registration/Registration.tsx:166`, `src/pages/registration/ticket.ts:83`. |
| Medium | Long words could exceed the PNG drawing area; names/college text was truncated to a fixed number of lines. | Character-wrap overlong words and size the canvas for all resulting lines. `src/pages/registration/ticket.ts:14`. |
| Medium | The Arts & Commerce register button overflowed at 320px because its label could not shrink/wrap. | Bound width and allow wrapping. `src/components/school.css:62`. Rechecked: button right edge 292px within 320px viewport; document width 305px. |
| Medium | Direct GitHub Pages /contact returned HTTP 404, relying on a React fallback. Static HTML lacked a page title/description/canonical and sharing metadata was always Home. | Generate 13 real route entry files with page titles, descriptions and canonical/social URLs, then let React own active metadata. Normalise trailing-slash canonicals. `scripts/route-shells.mjs:3`, `src/site/PageMetadata.tsx:10`, `src/UseCanonicalUrl.tsx:8`. Local root and repository-prefix builds tested. Production deployment remains pending approval. |
| Medium | GitHub Pages build always used the repository prefix, incompatible with a root custom-domain deployment. | Add explicit SITE_BASE override to Vite and the Pages workflow. Empty defaults preserve existing repository Pages. `vite.config.ts:7`, `.github/workflows/pages.yml`. Set repository variable SITE_BASE to / only when custom-domain hosting is configured. No DNS or Pages settings changed. |
| Medium | Intro props/textures were not disposed on cleanup. Fire shader compilation/link failure leaked allocated resources. | Dispose intro geometry/material/maps; delete fire shader/program objects on failure, release buffer/program on detach, avoid drawing lost contexts. `src/intro/Intro.tsx:99`, `src/transition/fire.ts:54`. Regression tests cover failure and cleanup. |
| Medium | The renderer did not guard context loss, and motion preference changes were only read at mount. | Pause GPU render during loss/hidden document; restore canvas on recovery; subscribe/unsubscribe to reduced-motion changes; stop the trail frame work in hidden tabs. `src/dragon/dragon3d.ts:50`, `src/dragon/DragonTrail.tsx`. Native GPU restoration across devices remains unverified. |
| Low | No keyboard skip link, unnamed event dialogs, and background controls remained keyboard-accessible behind the intro. | Add skip link/focusable main, dialog names, and inert background while entry dialog is open. `src/site/SiteNav.tsx:25`, `src/site/PageShell.tsx:13`, `src/site/Sections.tsx:35`, `src/components/SchoolDepartmentsPage.tsx:92`, `src/home/Home.tsx:50`. |
| Low | Invalid favicon MIME type; no festival structured data. | Correct image/png type and add Event microdata using the existing official festival dates. `index.html:6`, `src/home/Home.tsx:61`. |

## Validation executed

- `npm ci`: successful after stopping the workspace's running Vite/esbuild process, which initially locked esbuild.exe. Existing lockfile used; no dependency upgrades.
- `npm audit --audit-level=low`: zero known vulnerabilities across 314 installed packages at audit time.
- `npx tsc -b`, `npm run lint`, default production build: passed.
- Repository-prefix production build with GITHUB_PAGES=true: passed, including CSP/static/security checks. SITE_BASE=/ is the same root asset configuration exercised by the default build; custom-domain DNS remains unverified.
- `node --experimental-strip-types --test scripts/*.test.mjs`: 35 tests passed, zero failed after incorporating remote main. Initial baseline had 28; newer main added the red-dragon regression suite. Added coverage: all real event contexts/mismatches, phone formats, route shells, fire resources and long summary text.
- Existing lead-in, school-row and transition flight regression scripts: passed at their configured nine/six/six viewport sets. Existing sculpt, bone weights, jaw, pupils, tongue, tail and About flight tests also passed. No model or flight path files changed.
- Browser matrix: Home, registration, Events, all five schools, About, Contact, Sponsors, Media Partners and Brochure at widths 320, 375, 390, 430, 768, 1024, 1440, 1920. Initial 104-case overflow matrix found one Arts & Commerce failure; fixed and rechecked at 320px. Final summary text also checked at 320px. No broken images were observed in that matrix. This is a geometry/interaction check, not proof that every rendered pixel is perfect.
- Browser workflow: empty form errors; one-day selection/day requirement; Rs. 300 QR/app reference; edit/resubmit preserves reference; Rs. 500 QR/app request; PNG download and visual inspection; event hint; named school dialog and Escape; entry dialog inert background; primary Contact transition; back, forward and refresh; repository-prefixed nav links and refresh. Normal-page console checks returned no errors.
- Failure harnesses (ignored tmp files): all WebGL contexts unavailable; GLB request returns 404; reduced-motion query enabled. Gate/dragon fallbacks appeared, content remained accessible, navigation completed, reduced-motion navigation had no transition overlay. Expected renderer/network errors in failure harnesses are not counted as clean normal-page consoles.
- Lighthouse 13.7.0: mobile lab audits of local production preview, default simulated 4x CPU / slow mobile network. Scores and timings below. No real Android hardware or field INP measurement was available.

## Performance measurements

The Home before/after pair below was measured before incorporating the newer remote dragon. It isolates hidden-dragon deferral at that earlier stage; it is not a measurement of the final model or every change relative to current main. Final-current measurements are recorded separately below. Single runs on this machine are indicative and variable. The intro is still present; these numbers do not describe the post-entry dragon flight workload.

| Metric | Home before deferral | Home after deferral | Registration audit |
|---|---:|---:|---:|
| Performance score | 38 | 47 | 96 |
| Accessibility / best practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 | 100 / 100 / 100 |
| FCP | 0.8s | 0.8s | 0.8s |
| LCP | 53.2s | 6.6s | 2.8s |
| Total blocking time | 11,270ms | 1,990ms | 40ms |
| CLS | 0 | 0 | 0 |
| Speed Index | 7.2s | 4.1s | 2.0s |
| Initial transfer | 10,520,669 bytes | 1,017,545 bytes | See local evidence |

**Final after remote integration:** Home performance 46, LCP 6.7s, TBT 2,350ms, CLS 0, initial transfer about 995 KiB; registration performance 96, LCP 2.8s, TBT 30ms, CLS 0. Both had accessibility/best-practices/SEO 100; no failed network requests in those two Lighthouse runs. Optional agentic-browsing remained 50. These are local mobile lab runs, not field measurements.

The initial audited main JS chunk was about 270.6 kB raw / 85.8 kB gzip and its lazy Three.js/dragon chunk about 683.6 kB raw / 174.3 kB gzip. Initial local GLB was crimson-flight.glb (9,502,960 bytes). Final remote main now uses red-chinese-dragon.glb (11,267,536 bytes, about 10.75 MiB), which this audit preserves byte-for-byte. No mesh decimation, texture degradation or visual-quality reduction was performed. Unused-JavaScript and large-chunk warnings remain; lowering them safely needs further profiling of the cinematic experience.

The initial matrix and historical performance pair predate remote integration; after integration, Home/About geometry, live-model rendering, fallback behaviour and flight regression tests were rechecked. Local raw Lighthouse reports and compact timings are in ignored `tmp/audit-lighthouse-*.json` and `tmp/audit-performance-summary.json`. They are not production telemetry. Lighthouse's optional agentic-browsing category was 50 and is not included in the three 100 scores; its llms.txt/ARD suggestions were not implemented. Lab TBT is not field INP.

## Security and hosting findings

- The existing private-credential/source-map checks pass. No new secret, backend configuration or third-party script was introduced. Public bank/UPI/contact data remains intentionally public for manual payment; hiding it in JavaScript cannot make it secret.
- Existing CSP remains unchanged, including no executable inline script or unsafe-eval allowance. React style-attribute and local WASM exceptions remain narrowly scoped. Existing noreferrer/noopener protections are retained.
- Actual GitHub Pages /contact response included HSTS but returned 404 and did not include the repository's configured response CSP, frame protection, nosniff or Permissions-Policy headers. `_headers` and `.htaccess` cannot configure GitHub Pages. HTML meta CSP remains active. Model cache policy was added to `_headers` for hosts that support it; it does not change GitHub's caching policy.
- Custom domain https://supragna2k27.in/ and /contact failed DNS resolution here; an independent web fetch also could not access it. This is an environment-observed blocker, not proof of worldwide outage. Its TLS, headers, routing and cache behaviour cannot be certified.
- Static payment summaries remain forgeable and are never admission passes. UPI fields can be edited in the payer app. Organiser settlement reconciliation is mandatory. See PAYMENT_ARCHITECTURE_RECOMMENDATION.md for a separately documented future design, not an implemented backend.

## Remaining work / approval boundaries

1. Review and approve this PR before merging or deploying. Main is unchanged.
2. Verify custom-domain DNS/hosting ownership and configure SITE_BASE=/ only for a root deployment. For response security headers, use an appropriately configured CDN/static host; no migration or DNS change was made.
3. Home's mobile performance remains below target. The artistic entry, large high-detail model and Three.js cost still require device profiling. Optimisations that alter shaders, textures, model topology or cinematic timing need visual review; none were silently substituted.
4. Firefox/WebKit, physical low-end Android, native UPI app handoff/payment, real settlement, native print UI, social-network crawler previews and multi-device GPU context restoration were not executed. Browser automation available for this audit was Chromium. Do not treat these as passed.
5. Sponsor/media partner slots and missing organiser schedules/venues remain intentional placeholders. No official event facts were invented or altered. Earlier Robo War weight ambiguity remains an organiser question.
6. Archived models crimson-flight.glb (9,502,960 bytes), dragon.glb (3,343,772 bytes), ryu-original.glb (18,558,168), ryu-rigged.glb (11,251,048) are not referenced by active src runtime code. They remain available as historical/source assets and are copied to dist, but are not automatically requested. Their deletion or moving them out of public was deferred to preserve supplied material and old URLs. No claim of reduced deployment artifact size is made.
7. Legacy components with obsolete routes exist but are not used by App's active route graph. They were not rewritten or deleted just to improve a scan score.

## References

Vite's official deployment guidance distinguishes root/custom-domain base / from repository Pages /REPO/: https://vite.dev/guide/static-deploy.html#github-pages. Three.js API reference: https://threejs.org/docs/. All test results above come from actual commands/browser observations in this audit.

PR: https://github.com/adithyasai1217/supragna2k27-website/pull/2 (draft, unmerged). Newer remote model/rig/path changes were merged into the audit branch; they are not audit modifications relative to current main.

## Event catalogue follow-up (7 December 2026)

At the owner's explicit request, the Home/Events competition section now displays the 29 events from all seven supplied documents instead of the earlier seven-card central list. Groups retain central/school/department identities, and every card opens the existing source-backed details. Registration links retain the matching school, department and event ID. A search supports names, department codes and descriptions. No source event rules, prices or payment details were rewritten.

This content follow-up is additional to the audit measurements above; those Lighthouse results describe the earlier audit commit, not a new performance measurement of the expanded catalogue. Added a catalogue regression covering all 29 unique events, all seven sources and valid registration contexts. Browser checked 29 cards, Business Management search, Corporate Chanakya details and registration context, empty search results/reset and overflow at 320/390/768/1440px.
