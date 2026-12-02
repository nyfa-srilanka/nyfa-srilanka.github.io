# NYFA project status and handover

**Last updated:** 2026-12-02 (Sri Lanka time)  
**Scope:** National Youth First Aid (NYFA) public website, member portal and learning management system (LMS).  
**Current milestone:** Phase 1 member portal implementation and restricted staging setup; production registration remains closed.

## How to continue this project

Read this file first when beginning a new development session. After every major milestone, update the completed work, decisions, configuration, verification results, outstanding items and deployment instructions here. Distinguish observed results from user-reported setup and planned work. Commit the status update separately from unrelated changes. The repository is public: never include personal information, credentials, keys, tokens, private project identifiers, internal test accounts, database exports or sensitive operational details. Keep private administration records in an institution-controlled private location.

## Project at a glance

| Component | State | Location |
| --- | --- | --- |
| Public dashboard | Existing public service | https://nyfa-srilanka.github.io/ |
| Member portal | Phase 1 local implementation; restricted staging setup in progress | Separate local `nyfa-member-staging/` folder; private hosting/repository pending |
| LMS | Not yet implemented | Architecture and integration to be designed after member portal security acceptance |

## Public website

- Repository: `nyfa-srilanka/nyfa-srilanka.github.io`, public, default branch `main`.
- Existing implementation is a static dashboard with public aggregate data, training calendar, district exploration, maps and approved photo galleries. It does not authenticate members or store individual training records.
- GitHub Actions: `.github/workflows/nyfa-pages.yml` prepares an explicit public file list, fetches dashboard/gallery snapshots, validates them, performs anonymous cross-browser checks and deploys GitHub Pages. Runs on pushes to `main`, a schedule and manual dispatch. `.github/workflows/nyfa-health.yml` monitors public availability and browser functionality.
- The local `nyfa-preview-source/` checkout has pre-existing preview and metadata changes; these have not been committed or deployed as part of the member portal work. Preserve them and review separately.
- GitHub write access remains blocked: on 2026-12-02, creating this document through the connected GitHub integration returned HTTP 403 (`Resource not accessible by integration`). Read access and repository metadata were verified. The owner must authorize repository contents writes via normal GitHub integration permissions, or add this document through their own authorized GitHub session. Do not bypass access controls.

## Member portal — completed implementation

- Separate responsive staging interface matching the dashboard's navy/teal palette; safe synthetic-demo mode is the default.
- A single national registration entry point is planned; no per-event QR codes, attendance codes, or mandatory session verification.
- Google OAuth is the intended primary login, with verified email one-time code as fallback. No password or separate email confirmation step is planned for participants.
- Minimal profile: name, optional district, preferred language. English interface currently; language preference is collected but full localization is pending.
- Attendance is self-reported by date, at most one record per member per date. Verification is separate and optional. Self-report is not proof of attendance or certification.
- Database migration and automated policy tests prepared; a restricted test-account model, private profiles, least-privilege access, server-controlled roles, distinct verification state and MFA-gated verification are implemented in source. No production verification interface yet.
- Draft privacy notice, adult-only synthetic-test safeguard, closed public registration, abuse-control configuration guidance, secure hosting headers and setup instructions prepared. Institutional approval and youth safeguards are mandatory before real enrollment.

### Local source and tests

The member portal must remain separate from the public repository. Its current local project folder is `nyfa-member-staging/`; arrange an institution-owned **private** source repository and approved staging host before deployment. The folder contains:

- `README.md` — complete provisioning, security acceptance, deployment and handover instructions.
- `dist/` — portal HTML, styles, application logic and demo-by-default configuration.
- `supabase/migrations/` and `supabase/tests/database/` — database structure and automated security test suite.
- `tests/model.test.js` — synthetic application tests; `preview.mjs` — loopback-only preview server.

Verified on 2026-12-02: all four local application tests passed; JavaScript syntax checks passed; local preview returned HTTP 200 and the non-public migration path was not served. Local preview was stopped afterward. Backend RLS tests and live authentication flows have **not yet been run**. Do not describe this as a production security certification.

To run the local demo from the member portal folder: `node preview.mjs`, visit `http://127.0.0.1:4173/` and use fictional data only. Run `node --test tests/model.test.js` for application tests.

## Staging setup progress (reported by project owner)

- Existing Supabase organization selected; account MFA enabled.
- Separate `nyfa-member-staging` project created. Mumbai was recommended for proximity; actual selected region must be confirmed in project settings. Hosting/transfer approval remains outstanding for production.
- Closed-registration settings were discussed: public sign-up and anonymous sign-in off, verified email on. Check actual saved settings before testing.
- Phase 1 database migration was run in the staging SQL editor successfully, as reported by the owner. Verify the migration and run database tests before enabling connected staging.
- Google Cloud OAuth staging project and consent configuration (External, Testing) created, as reported by the owner; web OAuth client setup begun. Confirm the authorized redirect URI matches the Supabase-provided callback and finish the connection in the protected provider settings. Do not publish the OAuth app or share credentials.

## Next steps in order

1. Confirm Google OAuth client creation, the callback URI, institution-controlled ownership and restricted tester audience. Configure Google provider in Supabase using its protected settings. Do not put client secrets in any source/document.
2. Configure email OTP delivery and verification, rate limits, anti-bot protection and secure staging access. Confirm signup remains closed. Use synthetic test identities only.
3. Establish the private source repository and approved HTTPS staging host; prepare the locally bundled, reviewed authentication dependency and configure only the necessary public client settings in the staging build. Keep demo defaults until ready.
4. Run the database policy tests on a disposable local test stack, then complete end-to-end staging tests for Google, OTP, isolation, authorization, MFA, duplicate reports, account revocation and sign-out. Document outcomes privately; summarize acceptance here.
5. Complete institutional approval: data controller, privacy notice and support contact, data residency/transfer review, retention/deletion, safeguarding/guardian-consent procedure, incident response, security review and accessibility/localization. No minor or real member data until approved.
6. Reserve one institution-owned permanent registration URL and configure its redirect only after approval. Production will use a separate clean backend. Do not distribute QR codes until the approved destination is ready.
7. Add a single approved member registration link to the public dashboard through repository review and existing deployment gates. Do not embed private member data or authentication secrets in the dashboard.
8. Define LMS requirements and design: approved learning content, member identity reuse, progress and assessment model, certificates only based on approved evidence, access control, safeguarding and separate acceptance tests. No LMS implementation or deployment has been verified yet.

## Deployment instructions and release gates

- **Public dashboard:** review changes against `main`, run existing public validation/browser gates, and deploy via the existing GitHub Pages workflow. This Markdown status document does not need to be included in the deployed public file list.
- **Member staging:** follow the separate portal `README.md`, run security tests first, deploy only web assets to approved protected HTTPS staging, and connect only the staging backend. Never place private backend provisioning material or records in the public GitHub repository.
- **Production portal/LMS:** no release without documented institutional approval, independent security review, tested role/access controls, approved privacy and youth safeguards, and deployment verification. No real data collection is currently authorized by this project status.

## Milestone log

| Date | Milestone | Result |
| --- | --- | --- |
| 2026-11-26 | Public dashboard preview checkout | Existing local UI/metadata changes preserved; deployment state not inferred from local files. |
| 2026-12-02 | Phase 1 member portal | Local implementation and four passing application tests; backend tests pending. |
| 2026-12-02 | Staging provisioning | Supabase setup, migration and Google OAuth configuration in progress; user-reported steps recorded above. |
| 2026-12-02 | Project handover | Introduced this rolling project status record; update after each major milestone. |
