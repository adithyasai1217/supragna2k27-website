# Current website verification - 8 December 2026

Scope: current GitHub Pages site and its matching production build. The owner authorized fixing errors and automatic publication of tested changes.

## Corrections

- Home statistic and descriptive text now match the six central events in the supplied poster.
- About lists those same six events in poster order, removing the stale AI Odyssey reference from its overview. Event names are read from the shared poster data.
- Static route metadata says six central events, and the registration shell title says Registration Coming Soon.

Department event records and older source records are preserved; this does not remove their data. No dragon motion, dimensions, payment data or registration availability was changed by this follow-up.

## Fresh checks

- All 74 automated tests passed, including route interpolation, rig articulation, local frame alignment, payment/security scanning, event catalogue and static route metadata.
- ESLint and production build passed. The existing large Three.js/model chunk warning remains a performance consideration, not a build failure.
- npm audit reported zero known dependency vulnerabilities at check time.
- Chromium production-preview layout sweep: 13 routes at 390 and 1440 px, 26 visits total; no page runtime errors, failed same-origin HTTP assets or document horizontal overflow. Routes: Home, Events, About, Register, Contact, Sponsors, Media Partners, Brochure and all five schools. GLB requests were deliberately blocked for this layout-only sweep; these results do not measure 3D frame rate.
- Live registration checks: plain, pass, central-event and sponsorship query links all show Coming Soon, without form/payment controls; mobile overflow and Events return-link checks passed.
- Live Home/Events: six poster cards in correct order, search/details dialog and mobile layout checks passed.
- Live Contact: Dr. K. Sita Kumari appears correctly.

## Limits

This is not a claim of perfection. Physical phone frame rates, subjective animation quality and every possible scroll/input combination were not measured by this content/layout audit. The original 3D asset remains demanding on low-end hardware. Registration remains intentionally closed. Static hosting does not provide server-side payment verification. Prior animation reports describe their own specific versions and measurements.
