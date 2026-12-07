# Domain and security-header actions requiring owner approval

Read-only investigation: 7 December 2026. No DNS, domain, GitHub Pages setting or repository-variable changes were made.

## Confirmed cause

- Windows DNS lookup and Cloudflare DNS (1.1.1.1) returned NXDOMAIN for supragna2k27.in.
- Google Public DNS over HTTPS returned Status 3 (NXDOMAIN) for apex and www NS/A/AAAA/CNAME queries, with an in. authority response. There is no usable public DNS delegation/record at the queried names. This does not establish whether the user owns or has registered the domain.
- GitHub Pages API: cname=null, build_type=workflow, https_enforced=true, published URL=https://adithyasai1217.github.io/supragna2k27-website/.
- Repository Actions variables: empty; SITE_BASE is not set.
- The GitHub Pages URL responds over HTTPS. The custom host fails before HTTP, so no custom-host redirect chain, TLS certificate or asset response can be validated. This is not a JavaScript/base-path failure or merely the local browser failing.
- Source has no CNAME file. For this Actions-based publishing source, GitHub manages custom domains through Pages settings; a CNAME file is not required and would be ignored. Do not add one as a claimed fix.

Evidence is committed at docs/audit/domain-audit.json. Findings are a point-in-time observation, not a continuous DNS monitor.

## Exact owner-approved setup sequence

1. At the registrar, confirm ownership, registration/renewal status and authoritative nameserver delegation for supragna2k27.in. Do not buy or change ownership as part of this PR.
2. Verify the domain in the owning GitHub account using the TXT record value GitHub supplies. Do not invent the verification token.
3. In repository Settings -> Pages -> Custom domain, save supragna2k27.in before pointing DNS to GitHub, following GitHub's takeover-prevention guidance.
4. At the authorised DNS provider, configure these apex A records (review existing conflicting records first):

   | Name | Type | Value |
   |---|---|---|
   | @ | A | 185.199.108.153 |
   | @ | A | 185.199.109.153 |
   | @ | A | 185.199.110.153 |
   | @ | A | 185.199.111.153 |
   | www | CNAME | adithyasai1217.github.io |

   Do not put the repository name into the CNAME value. Do not add wildcard DNS. Optional IPv6 requires the corresponding official GitHub AAAA records and owner review.
5. In repository Settings -> Secrets and variables -> Actions -> Variables, set SITE_BASE to /. This is a public build-path variable, not a credential. Keep it unset while publishing only to the repository URL.
6. Review/approve PR #2 before merging and publishing its root-base build. The agent has not merged or deployed it.
7. Once DNS checks and GitHub certificate provisioning succeed, confirm Enforce HTTPS remains enabled. GitHub notes certificate/setup availability may take up to 24 hours; failed DNS must be resolved first.
8. Verify apex, www, /events, /contact and direct school/register routes, their refreshes, canonical URLs and asset MIME/status. Also verify the original GitHub URL's redirect/final path. Confirm there is no duplicated repository prefix or redirect loop. These custom-domain checks cannot be passed before setup.

Official instructions and DNS values: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

## Security headers on the current host

| Protection | Observed / implemented status |
|---|---|
| CSP | Production HTML meta CSP works on static Pages. Existing executable-inline/eval restrictions remain. A response CSP is not configurable through repository _headers/.htaccess on GitHub Pages. |
| HSTS | GitHub's HTTPS response supplied Strict-Transport-Security: max-age=31556952. No custom-domain HSTS result is claimed. |
| Referrer policy | index.html already supplies strict-origin-when-cross-origin as a supported meta policy. No response Referrer-Policy header was observed. |
| nosniff | X-Content-Type-Options response header was absent. No HTML-meta substitute is claimed. |
| Frame protection | X-Frame-Options/frame-ancestors response protection was absent. frame-ancestors is not effective in a meta CSP. No JavaScript frame-buster is presented as equivalent protection. |
| Permissions policy | Response Permissions-Policy was absent. The app does not request camera/microphone/geolocation, but that is not equivalent to a deny policy. No ineffective meta policy was added. |

To enforce the missing response headers, approve a CDN/reverse-proxy or a host such as Cloudflare Pages that actually processes the existing _headers configuration. Match its response CSP to src/security/policy.ts with frame-ancestors 'none' added; set nosniff, DENY, strict-origin-when-cross-origin and camera=(), microphone=(), geolocation=(). Preserve the existing style-attribute/WASM exceptions needed by React and the local mesh decoder. Re-test real responses and all interactive pages after a hosting change. HSTS includeSubDomains/preload should only be considered after reviewing every subdomain's HTTPS readiness.

This recommendation changes no hosting setting and does not claim the existing alternative-host files are enforced by GitHub Pages.
