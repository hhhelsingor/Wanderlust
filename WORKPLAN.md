# Wanderlust implementation workplan

## Status and planning rules

**Status:** W-01 through W-16 complete and accepted; W-17 through W-20 remain
tracked as the navigation and cartography continuity phase, W-21 through W-30
are complete and accepted.

This plan decomposes the Wanderlust specification into independently verifiable
vertical slices. Acceptance of W-01 does not authorize implementation of later
work items, dependency installation for later work, deployment, GitHub
repository creation, or GitHub Issue creation.

**AFK** means the work can be executed autonomously once the preceding
acceptance criteria are met. **HITL** means a human decision, approval or
clarification is required before the work can continue.

Every work item follows the same format:

- **Objective**
- **Scope and deliverable**
- **Dependencies**
- **Mode**
- **Verification**
- **Acceptance criteria**
- **Stop and escalate when**

An item is complete only after both a focused technical review of the affected
code/contracts and focused functional verification of the observable behavior.
Evidence must identify the application environment and implementation revision
used.

## Product boundary

Wanderlust v1 is a local-first, deterministic personal dream-vacations
database. It collects inspirations, sources, observations, personal notes,
locations, categories and tags, and makes the globe the primary exploration
experience.

The following are not part of this plan:

- travel planning, booking, reservations or itineraries
- collaboration, sharing or multi-user permissions
- autonomous discovery, AI or language-model runtime behavior
- mandatory cloud services or runtime MCP/agent dependencies
- automatic duplicate merging
- inferred exploration status for empty geographic areas

## Domain terminology

- **Inspiration:** a place, experience or destination the user may want to
  experience.
- **Source:** original material from which one or more inspirations originate.
- **Source association:** a many-to-many link between an inspiration and source.
- **Observation:** a source-specific statement attached to one association.
- **Video timestamp:** an optional time reference attached to an observation.
- **Personal note:** the user's own thought, separate from observations.
- **Location:** optional latitude and longitude for an inspiration.
- **Category/tag:** organization metadata applied to inspirations.

Missing information is explicit. Inspirations may lack sources, coordinates,
categories or tags. Sources may exist without inspirations. Image attachments
are not listed in the original specification and are excluded from mandatory
scope.

## Environment readiness and operating assumptions

The implementation environment must provide:

- Docker Desktop with Docker Compose support.
- A Python version supported by the selected backend framework.
- Node.js and the selected frontend package manager.
- A browser automation/runtime capability for acceptance verification.
- An available pair of host ports for frontend and backend, discovered before
  Compose bindings are chosen; the PostgreSQL container should not require a
  published host port.
- A local persistent volume location for PostgreSQL and application data.
- A unique application environment identity for each verification run, distinct
  from other Compose projects and browser sessions.
- A recorded running implementation revision, such as a commit or immutable
  source revision, before functional evidence is collected.

Port conflicts, unavailable Docker, missing package registries, uncertain
geographic-data licensing, or an inaccessible browser verification environment
are blockers, not reasons to silently change scope.

## Work items

### W-01 — Prepare and prove the local development environment

**Status:** Complete and accepted following review and verification. No
critical or high findings remain.

**Objective:** Establish a reproducible local execution boundary before feature
work begins.

**Scope and deliverable:** Confirm Docker, Python, Node/frontend tooling,
browser verification, available host ports, environment-variable handling and
persistent-volume locations. Record the selected local commands and port
bindings in the project documentation. Do not publish secrets.

**Dependencies:** None

**Mode:** AFK, with HITL escalation for unavailable tools, port conflicts that
cannot be resolved safely, or environment policy decisions.

**Verification:** Run Compose configuration validation, start a minimal health
path, inspect host-port availability, and prove that configuration is read from
uncommitted environment values.

**Acceptance criteria:**

- The selected frontend/backend ports are free and documented.
- Docker Compose can resolve all services without modifying unrelated stacks.
- PostgreSQL and application data have named persistent volumes.
- No committed credential or secret is required.
- A browser can reach the local frontend health/start page.
- The environment identity and running implementation revision are recorded.

**Stop and escalate when:** Docker is unavailable, the selected ports are
occupied, persistence cannot be established, or a required external service is
proposed.

**Acceptance record:**

- Environment identity: `w01-local`
- Compose project: `wanderlust-w01-local`
- Running implementation revision:
  `w01-src-038131913a093e04` (SHA-256-derived working-tree revision)
- Frontend URL: <http://127.0.0.1:15273/>
- Backend health URL: <http://127.0.0.1:18082/health>
- Documented host bindings: frontend `127.0.0.1:15273`, backend
  `127.0.0.1:18082`; PostgreSQL remained internal-only.
- Evidence: `docs/W-01-local-verification.md`; Compose configuration
  validation passed, services started in the isolated project, PostgreSQL was
  healthy, HTTP health checks returned 200, and Playwright/Chromium reached
  the frontend start page showing the environment and revision.
- Review outcome: W-01 accepted; reviewers reported no critical or high
  findings.

The following non-blocking reviewer recommendations are recorded for later
maintenance and were intentionally not implemented in this acceptance
follow-up:

- Keep persistent volume names explicitly fixed and stable.
- Apply least privilege to the backend's database password/user arrangement.
- Replace mutable base image tags with pinned image references.
- Add a favicon to the frontend.

### W-02 — Validate the globe technology and interaction contract

**Status:** Complete and accepted following corrected independent verification
and review. No critical or high findings remain.

**Objective:** Resolve the most technically uncertain and product-defining risk
before building the rest of the product around it.

**Scope and deliverable:** Build a disposable feasibility slice using synthetic
records only. Compare the selected 3D globe approach against the required
interaction contract: rotate, zoom, valid-coordinate markers, nearby-marker
disambiguation, selection, resize, keyboard/list fallback, and operation
without runtime map/cloud dependencies. Confirm geographic-data licensing and
whether deterministic local assets are sufficient.

**Dependencies:** W-01

**Mode:** AFK. Globe library selection is a delegated technical decision. It
becomes HITL only if satisfying the requirements requires a material scope
change, an unapproved dependency or explicit human authorization.

**Verification:** Exercise the globe in a real browser at desktop and narrow
viewports. Place synthetic markers at global, identical and nearby coordinates.
Force a globe initialization failure and verify that the accessible collection
remains usable.

**Acceptance criteria:**

- A recognizable interactive 3D Earth can be rendered locally.
- Rotation and zoom work without a mandatory runtime cloud request.
- Synthetic markers can be selected and nearby markers remain distinguishable.
- Globe resize and teardown are stable across navigation and reload.
- A keyboard-accessible non-globe path remains usable if the globe fails.
- Geographic assets have an identified license and attribution plan.

**Acceptance record:**

- Status: implemented locally and independently accepted. W-01 baseline
  health/API boundary was preserved.
- Technology decision: Three.js `0.171.x`, bundled locally with esbuild.
  The Earth surface is a deterministic canvas texture generated by the
  application; no map tiles or geographic dataset are shipped or requested.
  Three.js and esbuild are MIT-licensed. Attribution and the no-external-
  request decision are recorded in `docs/W-02-feasibility.md`.
- Synthetic records cover global, nearby and identical coordinates, plus one
  explicitly unlocated record. The collection is keyboard reachable and is
  the fallback when initialization is forced with `?globe=fail`.
- Local verification performed: npm bundle build, Compose rebuild/start,
  backend health/API proxy checks, and real-browser desktop/narrow viewport
  checks for rendering, marker selection, list fallback, forced failure,
  reload and resize. Exact evidence is recorded in
  `docs/W-02-feasibility.md`.
- Corrective iteration: after the initial verification, accessible `Zoom in`
  and `Zoom out` controls were added and independently reverified, including
  keyboard activation and visibility in the narrow viewport. This was the one
  corrective iteration.
- Final verification environment: `w02-local` using Compose project
  `wanderlust-w02-local`.
- Final running implementation revision: `w02-src-working-tree` (no Git
  commit created).
- Final frontend URL: <http://127.0.0.1:15274/>
- Final forced-fallback URL:
  <http://127.0.0.1:15274/?globe=fail>
- Final backend health URL: <http://127.0.0.1:18083/health>
- Independent verifier and reviewer result: all W-02 acceptance criteria
  passed; W-02 accepted with no critical or high findings.

**Passed acceptance criteria:**

- A recognizable interactive 3D Earth rendered locally.
- Rotation and zoom worked without mandatory runtime cloud requests.
- Synthetic markers were selectable and nearby/identical-coordinate markers
  remained distinguishable.
- Globe resize, reload and teardown behavior were verified.
- The keyboard-accessible collection fallback remained usable, including
  forced globe initialization failure.
- Geographic asset licensing and the deterministic local-data approach were
  identified and recorded.

The following non-blocking recommendations remain deferred and were not
implemented in this documentation follow-up:

- Add a favicon.
- Add `pageshow` handling for bfcache lifecycle restoration.
- Disable or otherwise make fallback controls inert when the globe is
  unavailable.

**Stop and escalate when:** The globe cannot meet these criteria without an
unapproved cloud dependency, a material scope change or explicit human
authorization, cannot be made reliable in the target browser, or the product
experience would need to be reduced to a flat map.

### W-03 — Deliver the tracer-bullet inspiration journey

**Status:** Complete and accepted following final independent technical review
and verifier approval. No critical or high findings remain.

**Implementation status:** Implemented in the working tree; focused
development verification and final acceptance evidence are recorded in
`docs/W-03-local-verification.md`.

**Implementation evidence:** Added a versioned PostgreSQL migration and
backend-authoritative inspiration API for title-only creation, optional
description/personal note, validated coordinate enrichment, retrieval and
migration startup. Replaced synthetic frontend records with the persisted API,
an accessible capture form, collection detail selection, persisted globe
markers, explicit missing-data rendering, and visible loading/empty/success/
error states. W-03 uses Compose project `wanderlust-w03-local` with ports
15275/18084 and dedicated volumes; the W-01/W-02 environment values and
volumes remain available through explicit environment configuration.

**Corrective iteration 1 evidence:** Findings W03-001, W03-003 and W03-F01
were corrected without changing the W-03 scope. The frontend proxy now
buffers mutation request bodies before forwarding them, fixing the deployed
title-only UI/API contract. Migration 002 enforces paired coordinates and
range constraints in PostgreSQL, alongside backend validation. Collection
load failures render an explicit unavailable state rather than the empty
collection message. The isolated W-03 project was rebuilt and restarted;
focused proxy/API and database checks passed. Real-browser rerun remains
unverified because no callable browser automation runtime was available.

**Corrective iteration 2 evidence:** Finding W03-R1-001 was corrected in the
isolated `w03-local` environment (`wanderlust-w03-local`, frontend
`127.0.0.1:15275`, backend `127.0.0.1:18084`) at source revision
`w03-r1-iter2-src-b2f423378a139fc0`. The form now deliberately handles native
HTML constraint cases in its submit path, exposes field-level accessible
errors for blank titles and invalid/pair-missing coordinates, clears stale
status before validation, and preserves backend validation and the existing
API contract. Build, Compose, health, and API journey checks passed for
title-only, blank-title, invalid-coordinate-after-success, located-save and
reload cases. No callable real-browser runtime was available for the requested
browser checks in this iteration; fallback and browser results therefore
remain unverified and independent acceptance is not claimed.

**Corrective iteration 3 evidence:** The collection-load verification gap was
addressed in the isolated `w03-local` environment
(`wanderlust-w03-local`, frontend `127.0.0.1:15275`, backend
`127.0.0.1:18084`) at source revision
`w03-r3-src-4c321c9cf12f7269`. The development/verification-only URL
`/?collection=fail` deterministically exercises the existing explicit
collection-unavailable state without providing fake collection data or
changing normal operation. Build, health, proxy and API regression checks
passed. No callable browser runtime was available for the final browser
rerun, so the browser-visible forced-error result is not claimed as
independently verified. No independent acceptance is claimed.

**Acceptance record:**

- Three corrective iterations were completed and reviewed:
  1. Proxy mutation-body buffering, database coordinate constraints, and
     truthful collection-load failure state.
  2. Native form constraint handling and accessible field-level validation.
  3. Deterministic `/?collection=fail` verification path for collection
     failure handling.
- Final environment: `w03-local`; Compose project
  `wanderlust-w03-local`.
- Final running implementation revision:
  `w03-r3-src-4c321c9cf12f7269`.
- Final frontend URL: <http://127.0.0.1:15275/>
- Final backend health URL: <http://127.0.0.1:18084/health>
- Collection failure verification URL:
  <http://127.0.0.1:15275/?collection=fail>
- Independent technical review and verifier result: all W-03 acceptance
  criteria passed.
- Product score: **8.8/10**.

**Passed acceptance criteria:**

- Title-only inspirations save successfully.
- Optional description, personal note, and location can be added later.
- Valid coordinates produce globe markers; missing coordinates do not.
- The accessible collection reaches every inspiration without globe
  interaction.
- Missing data is displayed explicitly and never fabricated.
- Failed persistence is visible and never presented as success.

The remaining non-blocking technical recommendation is to build-gate
`?collection=fail` so the development/verification-only failure path cannot
be exposed unintentionally in a production build. This is not currently a
blocker and was not changed in this acceptance follow-up.

**Objective:** Prove one complete vertical slice from UI capture to persistent
retrieval and globe/list navigation.

**Scope and deliverable:** Implement the smallest end-to-end inspiration flow:
create an incomplete inspiration, persist it in PostgreSQL, show it in an
accessible collection, optionally add valid coordinates, and open its details
from both the collection and the globe. Include backend validation and truthful
loading, empty, success and error states.

**Dependencies:** W-01, W-02

**Mode:** AFK after the W-02 technology decision.

**Verification:** Use API tests and a real-browser journey with a title-only
record, a record with coordinates and a record without coordinates. Reload and
re-query the records.

**Acceptance criteria:**

- A title-only inspiration saves successfully.
- Optional description, personal note and location can be added later.
- Valid coordinates produce a globe marker; missing coordinates do not.
- The accessible collection reaches every inspiration without globe interaction.
- Missing data is displayed as missing, never fabricated.
- Failed persistence is visible and never presented as success.

**Stop and escalate when:** The backend and frontend contracts diverge, the
globe cannot consume persisted coordinates, or incomplete capture requires
unrequested mandatory fields.

### W-04 — Add inspiration enrichment and lifecycle management

**Status:** Complete and accepted following final independent technical review
and verifier approval. No blocking findings remain.

**Implementation evidence:** Added migration `003_add_inspiration_metadata.sql`
for explicit category/tag arrays and backend-authoritative validation for
metadata and coordinate pairs. Added PATCH enrichment and DELETE lifecycle
endpoints; deletion only targets the inspiration row and does not introduce
source or association cascades. The frontend now exposes an edit form for all
W-04 fields, visible mutation errors, explicit browser confirmation before
removal, and refreshed collection/globe state after successful mutations.
Missing optional values remain null/empty and no images or source workflow were
added.

**Development verification:** In the existing `w03-local` environment using
Compose project `wanderlust-w03-local`, the backend and frontend images were
rebuilt without stopping unrelated projects. Backend unit validation tests
passed (5 tests), Python compilation passed, frontend `npm run build` passed,
Compose startup and migration application passed, and API journey checks
passed for metadata creation, invalid coordinates (400), edit, reload and
confirmed deletion. Frontend URL:
<http://127.0.0.1:15275/>. Backend health URL:
<http://127.0.0.1:18084/health>. Running revision:
`w04-src-working-tree`.

**Acceptance record:**

- Three corrective iterations were completed and reviewed:
  1. Proxy mutation-body buffering, database coordinate constraints, and
     truthful collection-load failure state.
  2. Shared globe-status refresh plus explicit, accessible, value-preserving
     coordinate validation that does not mutate on invalid input.
  3. Collection-load versioning for stale-response protection, explicit
     latitude/longitude validation messages, and bodyless `204` deletion.
- Final environment: `w03-local`; Compose project
  `wanderlust-w03-local`.
- Final running implementation revision:
  `w04-final-correction-3`.
- Final frontend URL: <http://127.0.0.1:15275/>
- Final backend health URL: <http://127.0.0.1:18084/health>
- Final API base URL: <http://127.0.0.1:18084/>
- Final independent technical review and verifier result: all W-04
  acceptance criteria **PASS**.
- Final verifier score: **9.4/10**.

**Passed acceptance criteria:**

- **PASS** — Existing inspiration fields can be edited and persisted.
- **PASS** — Coordinates are accepted only as a valid latitude/longitude pair.
- **PASS** — Removal requires explicit confirmation.
- **PASS** — Cancelled removal leaves the record unchanged.
- **PASS** — Successful removal is reflected after reload.
- **PASS** — Failed mutations produce a visible error.

**Remaining non-blocking recommendations:** Serialize concurrent frontend
mutations, add frontend async mutation/load test coverage, and preserve the
backend response content type when proxying a bodyless `204`.

**Objective:** Make saved inspirations maintainable over time.

**Scope and deliverable:** Add edit and confirmed removal for title,
description, personal notes, location, categories and tags. Preserve source
entities when an inspiration or association is removed. Keep backend rules
authoritative.

**Dependencies:** W-03

**Mode:** AFK

**Verification:** Browser and API tests cover edit, cancelled removal,
confirmed removal, invalid coordinates, missing optional data and reload.

**Acceptance criteria:**

- Existing inspiration fields can be edited and persisted.
- Coordinates are accepted only as a valid latitude/longitude pair.
- Removal requires explicit confirmation.
- Cancelled removal leaves the record unchanged.
- Successful removal is reflected after reload.
- Failed mutations produce a visible error.

**Stop and escalate when:** A lifecycle operation would delete an unrelated
source or association entity, or the backend cannot preserve data invariants.

### W-05 — Add sources and bidirectional associations

**Status:** Complete and accepted following final independent technical review
and verifier approval. No blocking findings remain.

**Implementation evidence:** Added migration `004_add_sources.sql` with
persistent source and many-to-many association tables, foreign keys and a
composite uniqueness key. Added backend-authoritative source validation and
CRUD/link endpoints, including idempotent duplicate linking and association-
only deletion. The frontend now provides source creation/editing, source
reuse/linking from an inspiration, association removal, loading/error/empty
states, and navigation in both directions. W-06 observations and timestamps
are intentionally not included.

**Development verification:** Backend unit tests (9), Python compilation and
the focused API integration test passed (10 tests total); frontend
`npm run build` and `git diff --check` passed. The existing
`wanderlust-w03-local` Compose project was rebuilt with the existing named
volumes and migration startup/health passed. API journey at
`http://127.0.0.1:18084` created two inspirations, two sources, linked one
source to both inspirations and the second to one, repeated a link
idempotently, removed one association, and verified source/other-link
survival. Source PATCH editing and the frontend proxy
`http://127.0.0.1:15275/api/sources` also passed. No real-browser journey was
available in the initial tool environment; the corrective iteration added a
real headless Chromium journey and the final verifier accepted the browser
workflow.

**Corrective implementation iteration 1 (W05-F01):** Fixed source-creation
success/reset handling. The source-create success handler now captures the
actual form before its asynchronous mutation work, safely resets that form,
refreshes the source list and source details, and only announces success after
both refreshes complete. Refresh failures remain visible errors rather than
becoming false success. Backend source validation, idempotent duplicate
association behavior, association-only deletion, and many-to-many semantics
were not changed.

**Corrective development verification:** In `w03-local`
(`wanderlust-w03-local`; frontend `http://127.0.0.1:15275/`, backend
`http://127.0.0.1:18084/`) at uncommitted source revision
`w05-r1-src-B7342DF0D1A21B24`, `npm run build`, Python compilation, the
backend unit suite (9 tests), and the source-association API integration test
(1 test) passed. The live API journey created two inspirations and two
sources, reused one source across both inspirations, linked the second source
to one inspiration, repeated a link idempotently, removed one association,
and verified entity/link survival and source-list persistence. A real
headless Chromium journey created a source through the UI and observed
`Source saved.`, a success class, an empty reset form, refreshed source
details, and no page errors.

**Acceptance record:**

- Final environment: `w03-local`; Compose project
  `wanderlust-w03-local`.
- Final running implementation revision: `w05-r1-local`.
- Final uncommitted source revision:
  `w05-r1-src-B7342DF0D1A21B24`.
- Final frontend URL: <http://127.0.0.1:15275/>
- Final backend URL: <http://127.0.0.1:18084/>
- Final API base URL: <http://127.0.0.1:18084/>
- Final independent technical review and verifier result: all W-05
  acceptance criteria **PASS**.
- Product score: **9.1/10**.

**Passed acceptance criteria:**

- **PASS** — A source can exist without an inspiration.
- **PASS** — One source can support multiple inspirations.
- **PASS** — One inspiration can have multiple sources.
- **PASS** — Duplicate links are rejected or idempotently ignored.
- **PASS** — Removing a link does not delete either entity or unrelated links.
- **PASS** — Both navigation directions are available and truthful.

**Remaining non-blocking recommendations:** Verify source edit success after
refresh, trim blank source validation input, and add broader integration
coverage.

**Objective:** Implement the source model and its many-to-many relationship as
an end-to-end user workflow.

**Scope and deliverable:** Create and edit incomplete sources with URL, title,
source type and applicable metadata. Create or reuse a source, link it to one or
more inspirations, prevent duplicate associations, and remove only an
association. Provide navigation from inspiration to sources and source to
inspirations.

**Dependencies:** W-03, W-04

**Mode:** AFK

**Verification:** Create two inspirations and one source in the browser. Link
the source to both, link a second source to one inspiration, remove one link,
and verify that all remaining entities and links persist.

**Acceptance criteria:**

- A source can exist without an inspiration.
- One source can support multiple inspirations.
- One inspiration can have multiple sources.
- Duplicate links are rejected or idempotently ignored.
- Removing a link does not delete either entity or unrelated links.
- Both navigation directions are available and truthful.

**Stop and escalate when:** The relationship cannot be enforced in persistent
storage, or source reuse requires silently merging distinct sources.

### W-06 — Add observations and actionable timestamps

**Status:** Complete and accepted following independent technical review and
browser verification. No critical or high findings remain.

**Implementation evidence:** Added versioned migration
`005_add_observations_and_timestamps.sql` with observations owned by a
composite source association and repeatable timestamp rows cascading with that
association. Added backend-authoritative validation, nested API responses,
create/delete endpoints, human-readable timestamp labels and explicit
action-link metadata. The frontend now records multiple observations and
timestamps per linked source, displays unsupported timestamps as informational
text, and keeps personal notes in the inspiration model and form.

**Provider/link decision:** The implementation supports canonical YouTube
watch URLs (`youtube.com/watch?v=...`), short URLs (`youtu.be/...`), Shorts,
and embed URLs. For these formats it replaces/sets the `t` query parameter
with the stored whole-second offset. Other HTTP(S) sources, missing URLs and
YouTube URLs without an identifiable video are deliberately non-actionable;
their timestamps remain visible as information. No provider URL is fabricated
and the original source URL is not changed. This is a technical decision
within the specification's provider ambiguity; other video providers can be
added later without changing stored observations.

**Verification evidence:** In isolated environment `w06-local` using Compose
project `wanderlust-w01-local` (frontend `127.0.0.1:15273`, backend
`127.0.0.1:18082`), the frontend build passed, 12 backend validation tests
passed, 2 source/observation integration tests passed, and the combined
backend suite passed with 14 tests. Compose rebuild/start, health checks and
frontend/backend HTTP checks passed. The browser journey created an
inspiration with a separate personal note, created and linked a YouTube
source, saved an observation with two timestamps, confirmed actionable
human-readable links, reloaded and confirmed persistence, and verified the
explicit invalid-timestamp message. A current direct API check returned HTTP
400 for a negative timestamp. Full evidence is recorded in
`docs/W-06-local-verification.md`.

**Acceptance record:**

- Final verification environment: `w06-local`; Compose project
  `wanderlust-w01-local`.
- Final frontend URL: <http://127.0.0.1:15273/>
- Final backend health URL: <http://127.0.0.1:18082/health>
- Independent technical review: no critical or high findings; W-06
  implementation criteria satisfied by inspection.
- Independent product verification: all W-06 acceptance criteria passed;
  product score **8.35/10**.
- Corrective fixes verified: qualified joined source columns fixed the
  observation-create 500; observation forms now surface custom invalid
  timestamp messages instead of suppressing them through native constraints.

**Objective:** Preserve why an inspiration was saved without conflating source
observations and personal notes.

**Scope and deliverable:** Add repeatable observations to a source association.
Support multiple optional video timestamps per observation. Render timestamps in
human-readable form and as actionable links only when the source format supports
deep linking.

**Dependencies:** W-05

**Mode:** HITL for provider/link-format decisions if the supported source types
cannot be determined from the specification; otherwise AFK.

**Verification:** Record multiple observations and multiple timestamps for one
association. Open supported links, inspect unsupported URLs, enter invalid
values and verify persistence after reload.

**Acceptance criteria:**

- Multiple observations can exist for the same source/inspiration pair.
- Multiple timestamps can exist on one observation.
- Personal notes remain separate.
- Supported video timestamps open the relevant moment.
- Unsupported or URL-less timestamps are shown as information, not misleading
  links.
- Negative, non-integer and otherwise invalid timestamps are rejected by the
  backend and explained by the frontend.

**Stop and escalate when:** A timestamp behavior would require fabricating a
provider-specific URL or silently changing source meaning.

### W-07 — Add categories, tags, search and filtering

**Status:** Complete and accepted following final independent technical review
and verifier approval. No blocking findings remain.

**Implementation evidence:** Added free-form category and tag capture and
editing, case-insensitive search across title, description, personal note,
categories and tags, exact case-insensitive category/tag filters, filter
clearing, distinct filtered-empty and collection-error states, and filtered
globe marker/status synchronization. The taxonomy remains deliberately
reversible: no predefined taxonomy or automatic classification was introduced.

**Development verification:** Frontend build passed and the backend regression
suite passed (14 tests, 2 skipped). The existing `wanderlust-w01-local`
Compose project was rebuilt with its existing named volumes and remained
healthy. Independent browser verification at
<http://127.0.0.1:15273/> created and removed synthetic records, verified
assignment/editing, searches across all required fields, category/tag and
combined filtering, clearing, no-result behavior, collection failure mode,
filtered globe status after editing, and reload persistence. Existing
containers and data were preserved.

**Acceptance record:**

- **PASS** — Categories and tags can be assigned and edited.
- **PASS** — Search finds relevant inspiration content.
- **PASS** — Filters reduce results predictably.
- **PASS** — Clearing filters restores the complete collection.
- **PASS** — No-result state is distinct from an error state.
- Technical review score: **8.55/10**.
- Product verification score: **8.9/10**.
- Cleanup: **verified**; synthetic records were removed and the dedicated
  Playwright browser was closed and checked.

**Objective:** Make the collection useful beyond individual record navigation.

**Scope and deliverable:** Add category/tag assignment, collection search,
browsing and filtering. Keep filtering semantics explicit and avoid inventing a
taxonomy not approved by the user.

**Dependencies:** W-03, W-04

**Mode:** HITL only if a taxonomy or tag-group meaning is needed; otherwise AFK.

**Verification:** Create records with overlapping and distinct metadata. Search,
apply filters, clear filters and verify empty-result behavior.

**Acceptance criteria:**

- Categories and tags can be assigned and edited.
- Search finds relevant inspiration content.
- Filters reduce results predictably.
- Clearing filters restores the complete collection.
- No-result state is distinct from an error state.

**Stop and escalate when:** Implementing the feature requires selecting a
taxonomy, tag-group semantics or automatic classification not present in the
approved scope.

### W-08 — Harden persistence and failure paths

**Status:** Complete and accepted following final independent technical review
and verifier approval. No blocking findings remain.

**Implementation evidence:** Added contiguous numbered migration validation,
SHA-256 checksums for applied migrations, explicit rejection of missing or
changed migration integrity data, client-boundary UUID validation, and focused
rollback/replay/error coverage. Existing connection-scoped transactions remain
authoritative for multi-step writes. README recovery guidance now documents
restart, migration replay, persistent volumes, failure handling and safe
isolated cleanup.

**Development verification:** Backend unit checks passed (17 tests) and the
available integration tests were exercised through the running backend
environment. The checks covered migration replay, checksum failure, migration
history gaps, malformed relationship IDs returning 400, invalid associations,
transaction rollback of a failed observation/timestamp write, and preservation
of existing data. Frontend build passed and the existing
`wanderlust-w01-local` Compose project was rebuilt with its named volumes
preserved.

**Acceptance record:**

- **PASS** — Failed database operations do not report false success or leave
  partial relationships.
- **PASS** — Migrations are repeatable and preserve existing application data.
- **PASS** — Invalid input and unavailable dependencies produce predictable
  errors.
- **PASS** — Recovery and cleanup behavior is documented and verified.
- Technical review score: **8.4/10**.
- Product verification score: **8.5/10**.
- Cleanup: **verified**; synthetic browser records were removed, the dedicated
  Playwright browser was closed, and existing Docker resources were preserved.

**Objective:** Ensure the implemented vertical slices fail safely and preserve
data under realistic operational failures.

**Scope and deliverable:** Add focused transaction boundaries, migration
verification, retry-safe mutation behavior, explicit error responses, recovery
documentation and cleanup for resources introduced by the implemented features.
Do not add image attachments; they are outside the approved mandatory scope.

**Dependencies:** W-03, W-04

**Mode:** AFK

**Verification:** Exercise failed writes, invalid relationships, migration
replay, reload, container recreation and isolated test-data cleanup. Review
transaction and error-handling changes independently.

**Acceptance criteria:**

- Failed database operations do not report false success or leave partial
  relationships.
- Migrations are repeatable and preserve existing application data.
- Invalid input and unavailable dependencies produce predictable errors.
- Recovery and cleanup behavior is documented and verified.

**Stop and escalate when:** A hardening change would require an unapproved
external service or alter domain behavior beyond the approved work items.

### W-09 — Integrate the globe-first collection experience

**Status:** Complete and accepted following final independent technical review
and verifier approval. No blocking findings remain.

**Implementation evidence:** Added deterministic nearby/coincident marker
fan-out, accessible located-marker navigation, stable collection ordering,
selection-request guards for source details, an explicit initial loading state,
responsive marker navigation, and preserved globe-failure collection fallback.
Located and unlocated inspirations remain distinct, editable and persisted;
source observations, timestamps and personal notes remain available from
selection details.

**Development verification:** Frontend build passed, backend regression passed
(23 tests, 6 skipped), and `git diff --check` passed. The existing
`wanderlust-w01-local` Compose project was rebuilt with existing named volumes
preserved. Browser verification at
<http://127.0.0.1:15273/> covered located and coincident records, marker-index
selection, source/observation/timestamp and personal-note details, unlocated
editing, reload persistence, narrow viewport behavior, resize, keyboard
fallback and `?globe=fail`.

**Acceptance record:**

- **PASS** — The globe is the central navigation surface.
- **PASS** — Located inspirations appear at their positions.
- **PASS** — Nearby inspirations remain individually discoverable.
- **PASS** — Selection opens details, sources, observations and personal notes.
- **PASS** — Unlocated inspirations remain reachable and editable.
- **PASS** — Globe failure does not remove collection access.
- **PASS** — The experience remains usable at narrow viewports.
- Technical review score: **8.85/10**.
- Product verification score: **8.6/10**.
- Cleanup: **verified**; all synthetic inspirations and exact synthetic source
  IDs were removed, including source IDs
  `9f7c4ed8-7b58-4a40-81f3-d7fee670f44a` and
  `94f8d9da-007e-4eb9-8d9d-c84d14117ca6`; the dedicated Playwright browser
  was closed and checked.

**Objective:** Turn the validated globe feasibility slice into the primary
navigation experience.

**Scope and deliverable:** Connect persisted inspirations to the approved globe,
including marker selection, nearby-marker disambiguation, details access,
loading/empty/error states, responsive resizing and a complete list fallback.
Do not treat the flat collection as the primary replacement.

**Dependencies:** W-02, W-03, W-05, W-06, W-07

**Mode:** AFK within the delegated globe decision; HITL only if the validated
technology or interaction contract must change in a way that requires a
material scope change, an unapproved dependency or human authorization.

**Verification:** Exercise global, nearby and missing-coordinate records,
selection, reload, browser resize, keyboard navigation and a forced globe
failure.

**Acceptance criteria:**

- The globe is the central navigation surface.
- Validly located inspirations appear at their positions.
- Nearby inspirations remain individually discoverable.
- Selecting a marker opens details, sources, observations and personal notes.
- Inspirations without locations remain reachable and editable.
- Globe failure does not remove collection access.
- The experience remains usable at narrow viewports.

**Stop and escalate when:** The implementation degrades the globe to decoration,
loses records without coordinates, or makes the accessible fallback the only
reliable navigation path.

### W-10 — Perform cross-cutting hardening and release verification

**Status:** Complete and accepted following final independent technical review
and integrated product verification. No critical or high-severity findings
remain.

**Implementation evidence:** Added backend API contract coverage for health,
malformed JSON, unknown fields and malformed relationship IDs; migration
replay, checksum and rollback checks; frontend syntax/build checks through
`npm test`; deterministic `.env.example` values; and the W-10 local
verification runbook covering fresh deployment, persistence, recovery,
configuration, limitations and safe cleanup. Globe fallback now loads the
source library independently of globe initialization.

**Final verification evidence:** Fresh Compose project `wanderlust-w10-local`
was deployed from `.env.example` on temporary ports
<http://127.0.0.1:15274/> and <http://127.0.0.1:18083/health>. Runtime
identity was `w10-local` with revision
`w10-working-tree-66ea522007745f4c`; PostgreSQL migrations `001`–`005` were
present with checksums, and final synthetic data counts were zero. Backend
checks passed (25 tests, 8 skipped), frontend `npm test` passed, Compose
configuration/startup/health passed, and `git diff --check` passed. The
integrated browser journey covered incomplete capture, enrichment, source
reuse/linking, observations/timestamps, globe/list exploration, reload,
editing, confirmed removal, failure states and narrow layout.

The temporary W-10 containers, network and named volumes were removed by the
exact Compose project and volume names after verification. The existing
W-01 containers, volumes and user data were preserved.

**Acceptance record:**

- **PASS** — Fresh local deployment follows the documented commands.
- **PASS** — PostgreSQL migrations are versioned, repeatable and preserve data.
- **PASS** — Backend tests cover validation, relationships and persistence.
- **PASS** — Frontend syntax/build checks pass.
- **PASS** — Browser verification covers the complete journey.
- **PASS** — Persistence survives reload and container recreation.
- **PASS** — No required feature is a mock or success-shaped failure.
- **PASS** — Configuration, limitations, licensing and recovery behavior are
  documented.
- **PASS** — Final evidence names the environment, URLs, migration revision
  and implementation revision.
- Independent technical review: **8.75/10**.
- Independent product verification: **8.55/10**.
- Cleanup: **verified**; all synthetic inspirations, associations and sources
  were removed by exact IDs, dedicated Playwright browsers were closed and
  verified, and fresh W-10 Docker resources were removed.

**Objective:** Verify that the complete vertical product is deterministic,
maintainable and deployable locally.

**Scope and deliverable:** Add focused automated tests, API-contract checks,
database migration checks, browser acceptance journeys, configuration
documentation, application-data persistence checks and failure-path coverage.

**Dependencies:** W-03, W-04, W-05, W-06, W-07, W-08, W-09

**Mode:** AFK, with HITL for any newly discovered product decision or exception.

**Verification:** Run the smallest relevant checks for each slice, then obtain
a focused technical review and focused functional verification for every item.
Finally run a fresh-container acceptance journey using isolated synthetic data.
Do not use production data or alter unrelated Docker stacks.

**Acceptance criteria:**

- Fresh local deployment follows the documented commands.
- PostgreSQL migrations are versioned, repeatable and preserve existing data.
- Backend tests cover validation, relationships and persistence.
- Frontend/build checks pass with a configured lint/test strategy.
- Browser verification covers the complete journey:
  capture incomplete inspiration → enrich → create/reuse source → link →
  observe/timestamp → explore globe/list → edit → disassociate or remove with
  confirmation.
- Persistence survives reload and container recreation.
- No required feature is a mock or success-shaped failure.
- Configuration, limitations, licensing and recovery behavior are documented.
- Final evidence names a unique application environment identity, running
  frontend/backend URLs, database migration revision and implementation revision.
- Independent technical and product quality scores are each at least 8.0/10.
- All mandatory requirements are satisfied; scores cannot compensate for a
  missing mandatory requirement or unresolved critical/high finding.

**Stop and escalate when:** A mandatory acceptance criterion is not met, a
security/data-integrity defect remains, or verification depends on an
unapproved external service.

### W-11 — Make the globe the launch surface

**Status:** Complete and accepted following technical review and browser
verification.

**Dependencies:** W-10

**Implementation evidence:** Replaced the document-first launch layout with a
viewport-filling globe surface. The toolbar is an absolute overlay inside the
globe view, with Add and Collection grouped on the left and zoom/reset grouped
on the right. The launch state contains no title, introduction or editing form.

**Acceptance record:**

- **PASS** — The globe fills the available desktop and mobile viewport.
- **PASS** — The toolbar occupies no separate row above the globe.
- **PASS** — The exploration center remains clear of controls.
- **PASS** — Add and Collection remain reachable from the launch state.
- Technical review: **approved after panel-transition correction**.
- Product verification: **8.55/10**.
- Cleanup: **verified**; browser tabs and synthetic verification data were
  removed by exact ID.

### W-12 — Add closed read-only place details

**Status:** Complete and accepted following technical review correction and
browser verification.

**Dependencies:** W-11

**Implementation evidence:** Added a closed-by-default right place panel.
Selecting a marker or collection item opens read-only details with description,
personal note, location, categories, tags and source content. Editing is
explicitly entered through Edit. Panel transitions are mutually exclusive so
Collection and place details do not block one another, including on mobile.

**Acceptance record:**

- **PASS** — Place details are closed on launch.
- **PASS** — Selecting a place opens read-only details and sources.
- **PASS** — Edit is required before editing fields appear.
- **PASS** — Add opens the existing creation flow.
- **PASS** — Collection keeps unlocated inspirations reachable.
- **PASS** — Mobile panel placement leaves toolbar controls reachable.
- Technical review: **approved after W12-001 panel-transition correction**.
- Cleanup: **verified**; exact synthetic inspiration ID
  `73f8a6e6-5152-4e29-8f5e-c8187a98dbfa` was deleted and confirmed absent.

### W-13 — Improve local Earth rendering

**Status:** Complete and accepted following technical review and browser
verification.

**Dependencies:** W-12

**Implementation evidence:** Inspection showed the low-detail appearance came
primarily from the generated five-polygon canvas texture rather than the
64×48 sphere geometry. Replaced it with a bundled Natural Earth 50m land
dataset, rendered locally into a 2048×1024 equirectangular texture with
coastline strokes, natural ocean/land colors, graticule detail and polar caps.
The source is public-domain Natural Earth data and is documented in README.md.
Marker coordinates, clustering, fan-out and OrbitControls rotation/zoom
behavior were preserved. The zoom buttons were corrected to move the camera
distance directly because the installed OrbitControls build does not expose
`dollyIn`/`dollyOut`.

**Acceptance record:**

- **PASS** — The Earth has a smooth silhouette.
- **PASS** — The Earth is recognizable with natural land and ocean colors.
- **PASS** — British Isles, Denmark and the Mediterranean are represented by
  the detailed geographic dataset.
- **PASS** — Marker positioning, clustering and zoom behavior remain intact.
- **PASS** — Playwright captured the Europe/Africa default and Denmark zoom
  views.
- Technical review: **approved**, no findings.
- Cleanup: **verified**; exact synthetic W-13 IDs were deleted, the browser
  tabs were closed and no runtime map service was added.

Evidence:

- `docs/w13-default-europe-africa.png`
- `docs/w13-denmark-zoom.png`

### W-14 — Apply the dark visual system

**Status:** Complete and accepted following technical review and browser
verification.

**Dependencies:** W-13

**Implementation evidence:** Set dark color-scheme defaults and applied
charcoal surfaces, readable text, focus indicators and dark status styling to
the globe, toolbar, panels, collection, forms, dialog, loading, empty and
error states. Marker colors retain warm contrast over land and ocean.

**Acceptance record:**

- **PASS** — Default, selected-place and editor views use the dark theme.
- **PASS** — Loading, empty and error states use the dark theme.
- **PASS** — Keyboard focus remains visibly indicated.
- **PASS** — Markers remain distinguishable over the Earth.
- Cleanup: **verified**; browser tabs opened for verification were closed and
  verified.

### W-15 — Verify the globe-first follow-up

**Status:** Complete and accepted following independent technical review and
product verification.

**Dependencies:** W-14

**Verification evidence:** Frontend checks passed with `npm test`; the
`wanderlust-w01-local` environment was rebuilt on frontend port `15273` and
backend port `18082`, preserving the existing named volumes. Playwright
verified desktop `2162×1277` and mobile `390×844` journeys, including default
globe, Collection, Add, selected place, read-only details, Edit, unlocated
access, dark states and focus visibility.

Required screenshots:

- `docs/w11-w15-independent-default-desktop.png`
- `docs/w11-w15-independent-selected-desktop.png`
- `docs/w11-w15-independent-editor-desktop.png`
- `docs/w11-w15-independent-default-mobile.png`
- `docs/w11-w15-independent-selected-mobile.png`
- `docs/w11-w15-independent-editor-mobile.png`

Additional local evidence:

- `docs/w11-w15-default-desktop.png`
- `docs/w11-w15-selected-place-desktop.png`
- `docs/w11-w15-open-editor-desktop.png`
- `docs/w11-w15-default-mobile.png`
- `docs/w11-w15-selected-place-mobile.png`
- `docs/w11-w15-open-editor-mobile.png`

**Acceptance record:**

- **PASS** — Desktop and mobile globe-first journeys meet the requirements.
- **PASS** — Six required screenshots were retained as acceptance evidence.
- **PASS** — Temporary record ID
  `2b1ddd63-a67d-439d-b7c4-17f5e2e7b280` was deleted with HTTP 204.
- **PASS** — Dedicated browser tabs were closed and verified absent.
- Product verification score: **8.55/10**.
- Non-blocking observation: `/favicon.ico` still returns 404.
- Cleanup: **verified**; synthetic IDs, browser tabs and verification artifacts
  were tracked, and existing services, volumes and user data were preserved.

### W-16 — Add progressive online map detail

**Status:** Revised implementation complete and accepted after replacing the
raster overlay with the dark vector-map view.

**Dependencies:** W-13

**Objective:** Preserve the local globe at full zoom-out while providing a
consistent, detailed dark basemap at regional and city zoom levels.

**Scope:** Keep the bundled Natural Earth globe at world zoom and switch to a
full-viewport MapLibre detailed view using OpenFreeMap's dark vector style when
the user zooms into a region. Carry the geographic center and apparent scale
across the transition, update vector coverage while the user pans or rotates,
preserve marker selection and clustering, and return to the local globe when
zooming back out. Keep the globe usable when the external style or tile
requests fail.

**Out of scope:** Satellite imagery, building footprints, street-level
navigation, persistent tile caching, and replacing the local globe.

**Acceptance criteria:**

- **PASS** — Full zoom-out retains the bundled local globe and does not
  require network map tiles.
- **PASS** — Regional and city zoom replace the mosaic with a consistent dark
  vector basemap filling the viewport, with legible coastlines, labels and
  major roads.
- **PASS** — Singapore and coastal Denmark are recognizable in the detailed
  view; Singapore, Johor Bahru, Copenhagen and surrounding coastlines remain
  visible at the verified scales.
- **PASS** — Panning and map rotation request and render detail for the newly
  visible area.
- **PASS** — A saved pin remains aligned with the same geographic feature when
  switching between globe and detailed view, zooming, panning and rotating;
  clustering remains available for nearby pins.
- **PASS** — Detailed-map failure leaves the local globe usable and reports
  the fallback explicitly.
- **PASS** — Playwright retains screenshots for Singapore and coastal Denmark,
  verifies zoom-out return to the globe, and closes and checks all
  verification browser tabs.

**Verification evidence:** `npm test` passed. Playwright exercised the UI to
create synthetic Singapore and coastal-Denmark pins, select each, switch to
the OpenFreeMap dark vector view, verify detailed coastlines/labels/routes,
pan beyond the initial Singapore view, verify the selected marker remained
visible, and zoom back out to the local globe. Evidence:
`docs/w16-r2-singapore-final.png`, `docs/w16-r2-singapore-panned.png`, and
`docs/w16-r2-denmark-final.png`. The verification browser was closed; the
final tab listing contained only `about:blank`. The two synthetic acceptance
pins were removed through the UI.

Screenshots:

- `docs/w16-default-globe.png`
- `docs/w16-default-europe-africa.png`
- `docs/w16-singapore-regional.png`
- `docs/w16-singapore-close.png`

**Decision:** Use the free OpenFreeMap dark vector style
`https://tiles.openfreemap.org/styles/dark` through MapLibre GL JS for
zoomed detail. This is a separate detailed map view rather than a textured
patch because it provides consistent full-surface rendering and naturally
updates coverage during pan/rotation. The local Natural Earth texture remains
the launch and fallback layer. OpenFreeMap and OpenStreetMap attribution is
shown in the detailed view.

**Execution mode:** AFK after approval of the online OSM sourcing decision.

### W-17 — Preserve geographic continuity across renderers

**Status:** Implemented; acceptance evidence retained, full geographic-pin verification pending.

**Dependencies:** W-16

**Objective:** Make the local globe and detailed map behave as one
navigation experience while retaining the existing local-first fallback.

**Scope:** Compare retaining the current Three.js and MapLibre renderers with
replacing them with one renderer. Implement the smallest viable shared
navigation state if the comparison supports the two-renderer approach. The
shared state must carry geographic center, apparent scale, selected
inspiration, transition direction and marker data. Preserve the geographic
anchor, selected place and pin alignment when entering detail view and when
returning to the globe. A detailed-map pan followed by zoom-out must reveal
the same geographic area on the globe.

**Out of scope:** Replacing the local globe, changing persistence contracts,
adding new map providers, satellite imagery, building-level detail or
general-purpose offline tile caching.

**Acceptance criteria:**

- The documented renderer comparison is retained in the implementation
  evidence, with the two-renderer shared-state approach recommended unless a
  smaller one-renderer solution is demonstrated.
- A selected place remains selected through both handoff directions.
- After panning the detailed map, zooming back to the globe preserves the
  same geographic anchor within the documented transition tolerance of
  0.5 degrees at the map center.
- A saved pin remains on the same real-world feature through both handoff
  directions, with no duplicate or stale marker state.
- Nearby-marker clustering and the accessible collection remain usable.
- Detailed-map failure still leaves the local globe usable and reports the
  fallback state.

**Verification:** Focused Playwright journeys in Denmark and Singapore:
select a synthetic pin, pan the detailed map, cross the threshold in both
directions, and compare center, selected ID and marker coordinates. Run
frontend checks and a focused technical review of the state/transition code.
Retain before/after handoff evidence.

**Regression considerations:** W-16's accepted dark OpenFreeMap view,
attribution and local-globe fallback must remain intact. W-09/W-12 marker
selection, read-only details and collection fallback must not regress.

**Execution mode:** AFK. The renderer comparison is a bounded technical
recommendation; no product decision remains unresolved after the approved
plan.

**Milestone:** M8 — Navigation and cartography continuity.

### W-18 — Add gradual multi-scale zoom

**Status:** Implemented; focused transition and zoom checks passed, full landmark measurement pending.

**Dependencies:** W-17

**Objective:** Make zoom feel continuous from world through continent, region
and city scales across the renderer handoff.

**Scope:** Define one scale model shared by Three.js and MapLibre, add
intermediate zoom steps, and coordinate wheel, trackpad, pinch and toolbar
inputs. Separate renderer-handoff measurement from wheel-input measurement.
Prevent duplicate event handling, threshold oscillation and visible flicker
when zooming in either direction.

**Out of scope:** New geographic data sources, higher-detail imagery,
street-level navigation, changing the toolbar layout or changing the
world-scale globe artwork.

**Acceptance criteria:**

- A single slow mouse-wheel notch cannot jump from most of Europe to
  road-level detail around Aarhus.
- The renderer handoff has enough intermediate steps that the scale change is
  comparable to the neighboring zoom steps.
- At the handoff itself, the same two nearby visible landmarks remain within
  **5% relative screen-distance difference, with an 8 CSS-pixel minimum
  tolerance**, in both directions. The measured tolerance and landmark
  coordinates are recorded in the evidence.
- The wheel notch that triggers the handoff is measured separately and has a
  zoom delta comparable to the immediately preceding and following notches.
- Slow wheel input, rapid scrolling, trackpad gestures, zoom buttons and
  mobile pinch produce one coherent scale transition without double handling,
  flicker or threshold bounce.
- W-17 continuity and pin alignment remain accepted after rapid back-and-forth
  threshold testing.

**Verification:** Use Playwright with instrumented input traces at desktop and
mobile sizes. Measure two independently identified nearby landmarks before
and after each handoff, then repeat with slow/rapid wheel, trackpad-like
gestures, buttons and pinch. Retain threshold screenshots and event/scale
evidence.

**Regression considerations:** Preserve W-16 pan/rotation coverage loading,
W-17 geographic anchor continuity and the existing accessible zoom controls.

**Execution mode:** AFK.

**Milestone:** M8 — Navigation and cartography continuity.

### W-19 — Align natural-color cartography

**Status:** Implemented; natural-color detail styling verified, integrated regional/city acceptance pending.

**Dependencies:** W-17

**Objective:** Give the local globe and detailed map a shared natural-color
cartographic language while keeping all Wanderlust UI chrome dark.

**Scope:** Keep the toolbar, panels, forms and dialogs dark. Align the globe
and detailed map around blue water, natural greens and earth tones for land,
readable coastline contrast and clearly distinguishable Wanderlust pins.
Ensure city names, waterways and major roads become visible and legible as
the user moves closer.

**Out of scope:** Satellite imagery, building-level detail, street-level
navigation, changing the dark UI system or replacing OpenFreeMap.

**Acceptance criteria:**

- Toolbar, panels, forms and dialogs remain dark with existing readable
  contrast and focus indicators.
- World, continent, region and city views use blue water and natural land
  tones in both renderers, with coastlines distinguishable from either
  surface.
- City names, waterways and major roads are readable at the appropriate
  closer scales in Denmark and Singapore.
- Wanderlust pins remain visually distinct and easy to select over land,
  water, roads and labels.
- No palette change degrades W-17 handoff alignment or W-18 scale evidence.

**Verification:** Focused desktop and mobile visual checks at world, regional
and city scales in Denmark and Singapore, including selected pins and open
dark panels/forms. Retain screenshots and run contrast/focus regression
checks.

**Regression considerations:** Preserve W-14/W-15 dark-theme acceptance,
OpenFreeMap attribution and W-16 detailed-map fallback behavior.

**Execution mode:** AFK.

**Milestone:** M8 — Navigation and cartography continuity.

### W-20 — Complete integrated multi-scale acceptance

**Status:** In progress; integrated acceptance remains open.

**Dependencies:** W-17, W-18, W-19

**Objective:** Prove the complete world-to-city navigation and cartography
experience in the two required geographic areas.

**Scope:** Use Playwright to walk through world, continent, region and city
zoom in Denmark and Singapore. Retain screenshots at each scale and frames
immediately before and after the renderer handoff in both directions. Compare
the screen distance between two visible landmarks at the handoff and at the
neighboring zoom steps. Verify a pin at independently confirmed coordinates
stays aligned with its real-world feature. Exercise the local-globe fallback
when detailed tiles are unavailable and clean up all verification browser
resources.

**Out of scope:** Production deployment, new product features, satellite or
building-level imagery and unapproved external services.

**Acceptance criteria:**

- World, continent, region and city journeys pass in both Denmark and
  Singapore with retained screenshots.
- Before/after handoff frames exist for both directions and show the same
  geographic anchor and selected pin.
- Landmark screen-distance comparisons meet W-18's documented tolerance at
  both handoffs and show comparable neighboring zoom steps.
- Pins at independently confirmed coordinates remain aligned with the same
  real-world features through zoom, pan, handoff and return.
- Detailed-tile unavailability leaves a usable local globe with an explicit
  status.
- Existing collection, selection, editing and dark UI journeys remain usable.
- All Chrome windows/tabs opened for verification are closed and the final
  tab listing is checked; only pre-existing browser resources may remain.

**Verification:** Full integrated Playwright run at desktop and mobile sizes,
frontend checks, focused technical review and evidence review against every
criterion. Record the tested environment, implementation revision, input
traces, screenshot paths, cleanup result and any non-blocking limitations.

**Regression considerations:** W-01–W-16 accepted behavior and evidence
remain authoritative; a failed integrated gate returns the affected slice to
correction rather than reducing scope.

**Execution mode:** AFK after implementation approval.

**Milestone:** M8 — Navigation and cartography continuity.

**Implementation checkpoint (2026-11-27):** W-17/W-18 now retain shared
navigation state for mode, geographic center, apparent scale and selection.
The existing Three.js globe and MapLibre detail renderer remain separate,
with a hysteresis band at the handoff and a continuous globe-distance to
MapLibre-zoom mapping. The retired raster-mosaic path was removed. W-19 uses
the OpenFreeMap Liberty natural-color style for close detail while preserving
the local Natural Earth globe and dark Wanderlust UI. Frontend `npm test`
passed. Playwright evidence includes
`docs/w17-w20-default-mobile.png`, `docs/w17-w20-detail-mobile.png`,
`docs/w17-w20-selected-desktop.png`, and `docs/w17-w20-editor-desktop.png`.
The complete W-20 Denmark/Singapore landmark-spacing and located-pin journey
remains open because the current collection had no located verification pin.

**W-20 rerun checkpoint (2026-11-27):** A fresh Playwright session created
temporary, independently verified-coordinate pins for Aarhus
(`56.1629°, 10.2039°`) and Singapore (`1.3521°, 103.8198°`). Both regions
were exercised through globe → detailed map → globe return with the selected
pin preserved and the detailed renderer reporting two located markers.
Evidence: `docs/w20-denmark-before-handoff.png`,
`docs/w20-denmark-detail.png`, `docs/w20-denmark-after-return.png`,
`docs/w20-singapore-before-handoff.png`, `docs/w20-singapore-detail.png`,
`docs/w20-singapore-after-return.png`, and `docs/w20-fallback-final.png`.
The forced globe fallback retained collection access. The temporary pins were
removed through the UI and confirmed absent from the API; the Playwright
browser closed with no open tabs. Quantitative landmark-spacing and input-trace
measurements remain unrecorded, so W-20 remains in progress.

### W-21 — Right-size world-globe pins

**Status:** Complete and accepted.

**Dependencies:** W-15, W-17

**Objective:** Make single inspiration pins legible and selectable at world
scale without obscuring the geography they mark.

**Scope:** Render located globe pins at a stable approximately 10–12 CSS-pixel
diameter at world scale. Show selection with a thin halo, retain a larger
invisible mouse/touch hit target, and preserve existing coordinates, selection,
nearby-marker clustering and detail-map marker data.

**Out of scope:** Changing pin coordinates, clustering thresholds, detailed-map
marker styling, or adding new geographic data.

**Acceptance criteria:**

- At world scale, a single Jewel Changi Airport pin is approximately 11 CSS
  pixels in diameter on desktop and mobile.
- The pin remains centered on Singapore and does not cover the southern Malay
  Peninsula.
- The visible dot is anchored to its geographic surface point and is hidden
  when that point rotates behind the globe or atmospheric rim.
- A hidden pin has no active click target; when rotated back into view it
  reappears at the same geographic location and retains its current visible
  size and hit area.
- The selected pin has a visible halo or outline that does not alter its
  geographic center.
- The pin remains easy to select with mouse and touch through a larger
  invisible hit area.
- Existing marker coordinates, selection state and nearby clustering remain
  unchanged.

**Verification:** Use Playwright at desktop and mobile sizes with a temporary
  Jewel Changi Airport record at independently verified coordinates
  (`1.3644°, 103.9915°`). Measure the visible dot bounds, select it using the
  visible marker area, confirm the selected halo and inspect neighboring
  clustering. Remove the temporary record through the UI, retain screenshots,
  and close all verification browser resources.

**Regression considerations:** Preserve W-09/W-12 selection behavior, W-15
  globe-first dark styling and W-17 shared selection/marker continuity.

**Execution mode:** AFK.

**Milestone:** M8 — Navigation and cartography continuity.

**Acceptance checkpoint (2026-11-27):** World-globe pins now use a
screen-space-scaled visible dot targeting 11 CSS pixels, a thin selected halo,
and a larger invisible hit target. The Jewel Changi Airport verification pin
measured 11×11 pixels on desktop and 11×12 pixels on mobile, remained centered
on Singapore without covering the southern Malay Peninsula, and was selected
successfully from an offset within the hit area. Existing nearby marker
rendering remained present. Evidence: `docs/w21-jewel-desktop.png` and
`docs/w21-jewel-mobile.png`. The temporary verification record was removed
through the UI and confirmed absent from the API; the Playwright browser
closed with no open tabs.

**Acceptance checkpoint (2026-11-27, occlusion polish):** The marker now
stores its true Earth-surface point and uses camera-facing visibility for both
the visible dot and its invisible hit target. Playwright verification showed
the temporary Jewel Changi pin visible in the front view, absent after the
globe was rotated past the edge, and visible again after rotating back at the
same Singapore location. The same hide/show behavior was observed at mobile
viewport size. Evidence: `docs/w21-occlusion-front-desktop.png`,
`docs/w21-occlusion-behind-desktop.png`,
`docs/w21-occlusion-return-desktop.png`,
`docs/w21-occlusion-front-mobile.png`,
`docs/w21-occlusion-behind-mobile.png`, and
`docs/w21-occlusion-return-mobile.png`. The temporary record was removed
through the UI and confirmed absent from the API.

### W-22 — Manage inspirations and sources safely

**Status:** Complete and accepted.

**Dependencies:** W-03, W-05, W-06, W-12

**Objective:** Let users delete inspirations and manage source records and
associations without losing unrelated data or leaving the current view.

**Scope:** Add dark confirmation for inspiration deletion from map and
Collection details, including unlocated records. Delete cascades only the
inspiration's links and observations; linked source records remain. Add
source-title URL behavior, title-only rendering, source editing and deletion
from the reference shelf, shared-source edit explanation, and source unlinking
from inspiration details. Keep Add source and existing observation behavior.

**Out of scope:** Source discovery, automatic duplicate merging, bulk
operations, changing source ownership rules, or new observation fields.

**Acceptance criteria:**

- Delete inspiration is available from details opened through a pin or
  Collection, including an unlocated inspiration, and the dark confirmation
  names the inspiration and explains linked source/observation impact.
- Successful inspiration deletion closes the detail panel, refreshes
  Collection and map markers, preserves camera position, and leaves unrelated
  inspirations and shared source records intact.
- A source with a valid HTTP(S) URL opens its saved URL in a new tab from the
  reference shelf and inspiration details; a title-only or unusable-URL source
  remains plain text.
- Edit source opens a dark, prefilled modal. Saving updates the existing
  source wherever it is linked and preserves links and observations; shared
  sources explain that impact.
- Remove from inspiration unlinks only that association and its observations;
  Delete source removes the source, all links and their observations. Both
  actions use impact-confirming dialogs and keep the current view open.
- Cancel leaves data unchanged. Failed saves/deletes keep current data visible
  and show an actionable error.

**Verification:** Use disposable located and unlocated inspirations, a shared
source with an observation, a valid-URL source and a title-only source in
Playwright. Verify cancellation, new-tab URL opening, source edit/delete,
shared-source unlink preservation, inspiration deletion, reload persistence,
camera preservation, API cleanup and no remaining Chrome windows/tabs.

**Regression considerations:** Preserve W-03/W-04 inspiration lifecycle,
W-05/W-06 source and observation integrity, W-09 collection/map selection,
W-12 read-only detail behavior, and W-21 marker alignment.

**Execution mode:** AFK.

**Milestone:** M9 — Collection and source lifecycle.

**Acceptance checkpoint (2026-11-27):** W-22 was implemented and verified in
the running local environment at `http://localhost:15273/`. Playwright used
disposable records to verify deletion of both located and unlocated
inspirations, including opening the located record from the globe marker
index. Dark confirmations named each record and explained cascade impact;
cancellation left records unchanged, successful deletion closed the detail
panel, refreshed the collection/marker index, and preserved the globe view.
Valid HTTP(S) source titles opened new tabs from both the reference shelf and
inspiration details. A title-only source rendered as plain text. Shared-source
editing opened a prefilled dark modal with the shared-impact explanation and
preserved links and observations. Removing one shared link preserved the
source and its other inspiration link; deleting the source removed the source,
links and observations. Reload checks confirmed deletion persistence.
Temporary W-22 inspirations and sources were removed through the UI and
confirmed absent from the API. Frontend `npm test`, backend unit tests
(`17 tests`) and backend compilation passed. Browser cleanup confirmed no
open tabs. The source-delete API endpoint was added; existing foreign-key
cascades provide the required observation/link persistence semantics.

### W-23 — Give source observations a full-width responsive layout

**Status:** Complete and accepted.

**Dependencies:** W-22

**Objective:** Make source cards in inspiration details readable at the
desktop panel width and on mobile without horizontal overflow.

**Scope:** Place the source header, observation list, observation form and
wrapping source actions in explicit full-width rows. Allow long source titles
to wrap, make the observation textarea use the available card width, and let
timestamp fields and action buttons wrap naturally at narrow widths.

**Out of scope:** Source lifecycle behavior, observation persistence rules,
visual redesign of the surrounding panel, or changes to API contracts.

**Acceptance criteria:**

- The observation list and observation form occupy their own full-width rows
  beneath the source header rather than being constrained to one grid column.
- A long source title wraps without horizontal overflow.
- The observation textarea spans the available source-card width.
- Timestamp fields and source actions wrap naturally and remain readable at
  mobile width.
- The source card and details panel have no horizontal scrolling at the
  documented desktop and mobile widths.
- Existing observations, including multiple timestamps, remain visible and
  source actions continue to function.

**Verification:** Use Playwright with a disposable long-title source and an
  observation containing multiple timestamps. At the desktop panel width and
  a 390px mobile viewport, measure source-card, observation-list,
  observation-form, textarea and action bounds; confirm panel
  `scrollWidth === clientWidth`; retain screenshots; remove disposable
  records through the UI; and close all browser resources.

**Regression considerations:** Preserve W-05/W-06 observation and timestamp
  rendering, W-12 detail-panel behavior, W-22 source actions, and the dark
  responsive visual system.

**Execution mode:** AFK.

**Milestone:** M10 — Responsive source detail polish.

**Acceptance checkpoint (2026-11-27):** The source-association markup now has
  explicit full-width header, observation-list, observation-form and action
  rows. CSS constrains the shared grid without constraining child content,
  wraps long titles and actions, and gives textareas and timestamp controls
  the available width. Playwright verified a disposable long-title source
  with three timestamps at desktop and 390px mobile widths. Desktop and
  mobile panel `scrollWidth` matched `clientWidth`; the mobile textarea and
  action row measured 326px wide within the 362px panel, and all three
  timestamp pills remained visible. Evidence:
  `docs/w23-source-layout-desktop.png` and
  `docs/w23-source-layout-mobile.png`. The temporary inspiration was deleted
  through the UI, the temporary source was deleted through the reference
  shelf, and the remaining source API response contained only the pre-existing
  source. Browser cleanup confirmed no open tabs.

### W-24 — Capture sources directly from the globe

**Status:** Complete and accepted.

**Dependencies:** W-15, W-22

**Objective:** Let users save a source without first selecting or creating an
inspiration.

**Requirement references:** Quick source capture; existing source creation
and validation behavior.

**Scope:** Add `+ Add source` to the floating globe toolbar and open the
existing source form. Reuse its URL/title/source-type validation and save
behavior, then confirm success, refresh the reference shelf, close the form
and return to the same globe view and camera position.

**Out of scope:** Creating or editing inspirations, source detail redesign,
city/country containers, bulk capture, or new source fields.

**Constraints:** The backend remains authoritative for source validation and
persistence. The globe remains visible and usable; no source capture path may
require an inspiration selection.

**Acceptance criteria:**

- `+ Add source` is available from the floating globe toolbar.
- A user can paste a valid YouTube URL, save it through the existing source
  form, and see an explicit success result in the reference shelf.
- Saving a source does not create, select or modify an inspiration.
- Invalid source input uses the existing validation/error behavior and does not
  create a record.
- After success or cancellation, the user returns to the same globe view with
  the camera position preserved.
- The saved source remains available after reload.

**Verification:** In Playwright, record the globe camera state, open the
toolbar action, save a disposable YouTube source, verify the reference-shelf
entry and API persistence after reload, check invalid input and cancellation,
and compare the globe camera before and after. Remove only disposable data
through the UI and close all browser resources.

**Regression considerations:** Preserve W-15 floating-toolbar behavior,
W-22 source validation and reference-shelf actions, and W-21 pin visibility.

**Execution mode:** AFK.

**Milestone:** M11 — Source capture and source-led creation.

**Acceptance checkpoint (2026-11-27):** Playwright verified the floating
`＋ Add source` flow at `http://127.0.0.1:15273/`. A disposable YouTube source
was saved without selecting or creating an inspiration; the dialog closed,
the globe view remained in place, the source appeared in the reference shelf,
and reload persistence was confirmed during the source-led workflow. The
temporary source and dependent records were deleted through the UI after the
integrated verification.

### W-25 — Create inspirations from saved sources

**Status:** Complete and accepted.

**Dependencies:** W-03, W-22, W-24

**Objective:** Make a saved source a reusable starting point for creating
multiple linked inspirations.

**Requirement references:** Create inspirations from a saved source; source-led
creation workflow.

**Scope:** Make saved sources reopenable from the reference shelf and add
`Create inspiration` to the full source detail view. Open the existing
inspiration creation flow with the source attached, save the inspiration and
source association together, and allow the same source to create additional
inspirations. Preserve direct inspiration creation.

**Out of scope:** City and country container records, automatic duplicate
merging, changing source ownership, bulk creation, or a new creation form.

**Constraints:** Source links must be persisted through the existing
many-to-many model. A failed linked save must not present a success state or
leave a partial association without an actionable error.

**Acceptance criteria:**

- A saved source can be reopened from the reference shelf in a full source
  detail view.
- The source detail view exposes `Create inspiration` and opens the existing
  inspiration creation flow with that source already selected.
- Saving creates the inspiration and its source link together.
- The same saved source can create two distinct inspirations, each with its
  own persisted link and no duplicate or cross-record data.
- Reloading preserves the source and both linked inspirations.
- Direct inspiration creation remains available and does not require a source.
- Cancel and failed linked saves leave existing source and inspiration data
  unchanged and show an actionable error.

**Verification:** Use Playwright to save a disposable video from the globe,
reload, reopen it from the reference shelf, create two distinct disposable
inspirations from it, reload and verify both links from source and inspiration
views. Also verify direct creation, cancellation, failure visibility and API
cleanup. Close all browser windows and tabs opened for the run.

**Regression considerations:** Preserve W-03/W-04 creation and validation,
W-05 many-to-many links, W-06 observations, and W-22 source detail actions.

**Execution mode:** AFK.

**Milestone:** M11 — Source capture and source-led creation.

**Acceptance checkpoint (2026-11-27):** After reload, Playwright reopened the
disposable W-24 source from the reference shelf and used its full source
detail twice. Two distinct inspirations were created with the source attached
in the same backend transaction. The collection showed three records
including the pre-existing Changi inspiration, and each created inspiration
displayed the source association after save. Direct inspiration creation
remains available through the toolbar. The disposable source and dependent
inspirations were deleted through the UI after verification.

### W-26 — Present collection and editing as centered dialogs

**Status:** Complete and accepted.

**Dependencies:** W-22, W-25

**Objective:** Standardize Collection, detail and Add/Edit interactions as
centered dialogs while preserving the globe context and existing actions.

**Requirement references:** Centered dialogs; full source detail interaction.

**Scope:** Present Collection, full inspiration details, full source detail,
and all Add/Edit forms for inspirations and sources as centered dialogs.
Keep existing information and actions, including `Create inspiration` in full
source detail and source `Edit`. Preserve small anchored pin previews where
present, keep the globe visible behind dialogs, preserve camera position,
support Escape and focus return, and prevent dialog scrolling from zooming the
map.

**Out of scope:** New source or inspiration behavior, map styling, pin sizing,
city/country containers, or changes to persistence contracts.

**Constraints:** Dialogs must remain keyboard accessible, must not trap focus
incorrectly, and must preserve existing dark styling and responsive behavior.
Background globe interaction is blocked while a dialog is active.

**Acceptance criteria:**

- Collection, full inspiration details, full source detail, and all Add/Edit
  forms open as centered dialogs on desktop and mobile.
- The globe remains visible behind an open dialog and its camera position is
  unchanged when the dialog opens and closes.
- Full source detail retains its existing information and actions, including
  `Create inspiration` and `Edit`.
- Escape closes the active dialog and returns focus to the control that opened
  it.
- Dialog scrolling does not rotate or zoom the globe.
- A saved source opens with complete detail, and its Edit action opens a
  prefilled source editor without losing the source context.
- Anchored pin previews remain available where already supported.

**Verification:** At desktop and mobile widths, use Playwright to open each
dialog family, including a saved source and its editor. Test Escape, focus
return, scroll/pointer isolation, camera preservation, source actions,
responsive dialog scrolling and no unintended background interaction. Retain
screenshots and close all verification browser resources.

**Regression considerations:** Preserve W-12 read-only detail behavior,
W-15 globe-first presentation, W-21 marker alignment, W-22 source actions,
and W-25 source-led creation.

**Execution mode:** AFK.

**Milestone:** M11 — Source capture and source-led creation.

**Acceptance checkpoint (2026-11-27):** Desktop and mobile Playwright checks
verified centered Collection, inspiration detail, source detail, Add and Edit
dialogs. Escape and cancellation returned focus to the originating control;
camera position and dark globe context were preserved. The modal-stack fix
keeps the parent Collection scroll position fixed while a child dialog is open,
keeps mobile source controls reachable by scrolling the Collection, prevents
horizontal overflow, and isolates dialog scrolling from the globe. Evidence:
`docs/w26-collection-desktop.png`, `docs/w26-collection-mobile.png`,
`docs/w26-modal-stack-mobile.png`,
`docs/w26-retest-mobile-collection-scrolled.png`, and
`docs/w26-retest-mobile-edit-centered.png`. Browser cleanup confirmed all
verification tabs and resources were closed.

### W-27 — Show only visible located pins in the bar

**Status:** Complete and accepted.

**Dependencies:** W-09, W-16, W-17, W-21

**Objective:** Keep the Located inspirations bar synchronized with pins that
are actually visible in the active renderer.

**Requirement references:** Visible pins in the Located inspirations bar;
renderer-aware marker visibility.

**Scope:** Populate the bar from active-renderer marker visibility. Exclude
pins behind the globe or outside the detailed-map viewport, update entries
after rotation, panning, zooming and renderer switches, hide the bar when no
pins are visible, and keep entries in one horizontally scrollable row.

**Out of scope:** Changing marker coordinates, clustering rules, pin size or
globe occlusion semantics, except where required to consume the existing
visibility result.

**Constraints:** Visibility must come from the active renderer rather than
approximate geographic bounds alone. The bar must not expose stale click
targets for hidden markers.

**Acceptance criteria:**

- The bar contains only located pins currently visible in the active
  renderer and viewport.
- A globe pin hidden behind the Earth is absent from the bar and returns when
  it becomes visible again.
- The Changi entry disappears when Europe faces forward and returns when the
  pin is visible again.
- Panning a detailed map so a pin leaves the viewport removes its entry;
  panning it back restores the entry.
- Rotation, panning, zooming and renderer handoff update the bar without stale
  entries or flicker.
- The bar hides when no located pins are visible and otherwise remains one
  horizontally scrollable row.

**Verification:** In Playwright, use the independently verified Changi pin
and a second located pin. Exercise globe rotation, globe zoom, detailed-map
pan/zoom and renderer transitions; assert bar contents against active marker
visibility and retain desktop/mobile evidence. Close all Chrome windows and
tabs opened for verification.

**Regression considerations:** Preserve W-09 marker-index selection,
W-17 renderer continuity, W-20 zoom handoff behavior and W-21 surface
occlusion/hit-target rules.

**Execution mode:** AFK.

**Milestone:** M12 — Renderer-aware marker navigation.

**Acceptance checkpoint (2026-11-27):** Playwright verified that the Changi
entry appears when its globe pin is visible, disappears when Europe faces
forward or the pin is panned outside the detailed-map viewport, and returns
when the pin becomes visible again. The bar is driven by actual Three.js
marker visibility and MapLibre rendered `unclustered` features, refreshes on
renderer load/error and navigation events, hides when empty, and remains one
horizontal row. Evidence:
`docs/w27-changi-initial.png`, `docs/w27-europe-pan.png`,
`docs/w27-pan-third.png`, and `docs/w27-changi-returned.png`. Browser cleanup
confirmed all verification tabs and resources were closed.

### Zoom handoff regression correction — W-20/W-27 integration

**Status:** Complete and accepted.

**Observed regression:** On the Three.js-to-MapLibre threshold, the W-27
visible-pin refresh could call `queryRenderedFeatures` before the custom
`unclustered` layer existed. The handoff could also treat a transient
post-style MapLibre resource error as fatal, leaving the globe controls
disabled when the detailed renderer was unavailable.

**Correction:** `visibleLocatedRecords()` now waits for the
`unclustered` layer before querying rendered features. Detail-renderer error
handling ignores post-style transient resource errors, while true renderer
failure restores Three.js controls and reports the detailed-map fallback.
The focused regression test is `frontend/test_handoff.mjs` and is included
in `frontend npm test`.

**Verification checkpoint (2026-11-27):** On
`http://127.0.0.1:15273/`, Playwright used the Jewel Changi Airport
selection and mouse-wheel input to cross the handoff threshold twice in each
direction. The detailed map appeared, zooming back out restored the globe,
and the selected Changi record remained selected after the repeated
round-trip. A forced Liberty-style failure produced
`Local globe ready · detailed map unavailable.` while the globe remained
visible and its zoom controls remained enabled. Evidence:
`docs/w21-handoff-globe.png`, `docs/w21-handoff-detail.png`, and
`docs/w21-handoff-fallback.png`. `node frontend/test_handoff.mjs`,
`frontend npm test`, frontend checks and build passed. Browser cleanup
confirmed no open tabs remained.

### W-28 — Manage inspiration-source links and link-specific details

**Status:** Complete and accepted.

**Dependencies:** W-05, W-06, W-22, W-23, W-25

**Objective:** Make source associations easy to add and manage without
confusing shared source records with inspiration-specific observations.

**Scope:** Show linked sources in a compact, stable-order list. Keep one
`Choose source` → `Link source` flow below the list. Add a single centered
`Edit link` dialog for the optional observation text and timestamps on an
existing inspiration-source association. Keep `Edit source` as the separate
shared-record editor. Support source-only, timestamp-only, observation-only
and combined link states; accept seconds, `mm:ss` and `hh:mm:ss`; preserve
input and retry on validation or save failure; and prevent duplicate links.

**Out of scope:** Source-record editing, source deletion, new observation
fields, bulk link management, automatic source matching, or changes to the
many-to-many ownership model.

**Acceptance criteria:**

- Linked sources render as a compact list in persisted link order.
- A single source chooser and `Link source` action appends a new association
  at the bottom and does not create duplicates.
- Each association has `Edit link`, `Edit source` and
  `Remove from inspiration`, with no inline observation form or standalone
  `Add observation` action.
- `Edit link` supports source-only, timestamps-only, observation-only and
  combined states, and a second timestamp can be added without retyping the
  observation.
- Timestamps accept plain seconds, `mm:ss` and `hh:mm:ss`, are validated
  server-side, and remain link-specific after reload.
- Invalid input and failed saves keep the dialog open with the entered values
  intact and an actionable error.
- Existing source-first creation remains available and unrelated links and
  source records remain unchanged.

**Verification:** Use disposable inspirations and a shared YouTube source in
Playwright. Create all four states, reload, add a second timestamp through
`Edit link`, attempt invalid input without reopening the dialog, verify link
order and duplicate prevention, and confirm the source-first workflow still
works. Run backend/frontend checks, retain focused evidence, remove only
disposable records through the UI, and close all browser resources.

**Regression considerations:** Preserve W-05 many-to-many links, W-06
observation/timestamp persistence, W-22 source actions, W-23 responsive
source-card behavior and W-25 source-led creation.

**Execution mode:** AFK.

**Milestone:** M13 — Link-specific source context.

**Acceptance checkpoint (2026-11-27):** W-28 was implemented and verified in
the running local environment. A disposable inspiration was linked to four
sources in append order and retained that order after reload. The four
link states were verified after reload: source only, timestamp-only,
observation-only and combined observation plus timestamp. `Edit link`
accepted `4:20`, `1:02:03` and plain seconds; a second timestamp was added
without retyping the observation. Invalid `4:99` input kept the dialog open
with the entered value and an actionable message. The source chooser omitted
already linked sources, and the inline observation form and standalone
`Add observation` action were absent. Evidence:
`docs/w28-link-details-desktop.png` and `docs/w28-link-details-mobile.png`.
Disposable records were removed through the UI and confirmed absent from the
API; browser cleanup confirmed no open tabs.

### W-29 — Start YouTube playback at the requested time

**Status:** Complete and accepted.

**Dependencies:** W-06, W-28

**Objective:** Make video titles and timestamp chips open the same YouTube
video at deterministic playback positions.

**Scope:** Generate canonical YouTube playback URLs from the saved video ID.
Clicking a linked video title starts at `0:00`; clicking a timestamp chip uses
that chip's seconds and replaces any saved start offset. Preserve the existing
informational rendering for non-YouTube sources.

**Out of scope:** Embedded playback, autoplay permissions, playback history
management, source discovery, or changing the saved source URL.

**Acceptance criteria:**

- A YouTube title action opens the saved video at `0:00`, even when the
  stored URL contains a start offset.
- A timestamp chip opens the same video ID at the chip's exact time, such as
  Sentosa `4:20`.
- Generated URLs remove conflicting saved offsets and use the same video ID
  for title and timestamp actions.
- Non-YouTube and unusable URLs remain informational and do not receive a
  misleading playback link.
- If an authenticated test session is available, actual playback is checked
  for a partially watched video and the observed YouTube behavior is recorded
  separately from URL verification.

**Verification:** Use disposable YouTube source data in Playwright. Inspect
the title and timestamp target URLs, verify `0:00` and `4:20` behavior from a
saved offset URL, reload and repeat, optionally test actual playback in an
authenticated session, retain evidence, and close all Chrome windows and tabs.

**Regression considerations:** Preserve W-06 timestamp links, W-22 valid URL
and title-only rendering, W-25 source-led creation and W-28 link editing.

**Execution mode:** AFK, with actual playback classified as optional because
it depends on external YouTube authentication and playback policy.

**Milestone:** M13 — Link-specific source context.

**Acceptance checkpoint (2026-11-27):** W-29 was verified using the
disposable YouTube source saved with `start=12`. The linked title opened a
new tab at `https://www.youtube.com/watch?v=W28Video9&t=0s`; the `4:20`
timestamp opened the same video ID at
`https://www.youtube.com/watch?v=W28Video9&t=260s`. Reload preserved both
canonical targets and removed the saved offset from each action. No signed-in
YouTube session was available, so actual playback and remembered-position
behavior were not independently tested. Evidence:
`docs/w29-youtube-links.png`. Disposable data was removed through the UI and
confirmed absent from the API; browser cleanup confirmed no open tabs.

### W-30 — Enter inspiration coordinates from pasted map pairs

**Status:** Complete and accepted.

**Dependencies:** W-03, W-04, W-09, W-22, W-26

**Objective:** Make entering precise inspiration locations quick from Google
Maps while retaining the existing editable latitude and longitude fields.

**Scope:** Add a `Paste coordinates` field to every Add and Edit inspiration
form. Accept decimal `latitude, longitude` pairs, populate the separate
fields in that order without rounding, and reuse the existing coordinate
storage and range validation. Keep location optional when both separate
fields are empty, require both when either is entered, and preserve invalid
paste text and existing coordinate values while showing an inline retryable
error.

**Out of scope:** Geocoding, address lookup, map-provider integration,
automatic coordinate correction, coordinate snapping, or changes to the
backend coordinate contract.

**Acceptance criteria:**

- Add and Edit inspiration forms both expose a paste field and the existing
  separate latitude/longitude fields.
- Pasting a valid decimal pair populates latitude first and longitude second
  while preserving the entered precision in the fields.
- The separate fields remain editable and their values are persisted through
  the existing API and marker pipeline.
- Both fields may remain empty; entering only one is rejected.
- Latitude accepts only `−90` through `90`, and longitude only `−180` through
  `180`, inclusive.
- Invalid paste keeps the pasted text and any existing coordinates intact,
  shows an inline error, and allows correction without closing the dialog.
- A value entered through paste and the same values entered separately render
  the same pin after reload.

**Verification:** In Playwright, use disposable located and unlocated
inspirations. Verify the supplied Dubai pair, negative coordinates, an
incomplete pair, invalid range/text correction without closing the dialog,
separate-field entry, reload persistence and matching marker coordinates.
Retain desktop/mobile evidence, remove disposable records through the UI and
close all Chrome windows and tabs. Run frontend/backend regression checks.

**Regression considerations:** Preserve W-03/W-04 coordinate validation,
W-09 marker placement and selection, W-21 surface anchoring and W-26 dialog
focus/scroll behavior.

**Execution mode:** AFK.

**Milestone:** M14 — Precise location entry.

**Acceptance checkpoint (2026-11-27):** W-30 was implemented and verified in
the running local environment. Playwright verified the supplied high-precision
Dubai pair in the Add form, exact latitude-first/longitude-second population,
negative coordinates, incomplete and out-of-range input, preservation of pasted
text and existing coordinates after invalid input, and immediate correction
without closing the dialog. A second disposable inspiration entered the same
coordinates in the separate fields; both records showed the same marker
coordinates in Collection and the values persisted after reload. The Edit form
was also exercised, including invalid-input preservation, correction and save.
An empty-coordinate disposable inspiration saved successfully and appeared in
Collection as `Location not recorded`. Desktop and 390px mobile checks found no
horizontal overflow. Disposable
records were deleted through the UI and confirmed absent after reload; browser
cleanup reported no open tabs. Frontend checks/build and 18 backend tests
passed.

## Milestones and acceptance gates

### M0 — Environment ready

**Complete when:** W-01 passes. Ports, Docker, language tooling, browser
verification and persistent volumes are proven. No implementation work proceeds
with unresolved environment blockers.

### M1 — Globe feasibility

**Complete when:** W-02 passes and the delegated technical decision records the
globe technology, local-data/licensing approach and fallback behavior. Human
approval is needed only if W-02 reaches its escalation conditions.

### M2 — Tracer bullet usable

**Complete when:** W-03 passes. A user can save an incomplete inspiration,
reload it, reach it through the accessible collection and, when located, see it
on the validated globe.

### M3 — Source-backed inspiration

**Complete when:** W-05 and W-06 pass. A source can support multiple
inspirations, associations can be removed safely, and observations/timestamps
remain distinct and actionable.

### M4 — Enriched collection

**Complete when:** W-04, W-07 and W-08 pass. Users can maintain and organize
records without false success or data loss.

### M5 — Integrated globe-first product

**Complete when:** W-09 passes. The globe is primary, nearby records are usable,
unlocated records remain accessible, and globe failure has a working fallback.

### M6 — Release candidate

**Complete when:** W-10 passes and all mandatory traceability requirements are
verified. A failed gate returns the affected slice to correction; it does not
authorize scope reduction.

### M7 — Globe-first visual follow-up

**Complete when:** W-11 through W-15 pass. The globe is the launch surface,
place details are read-only until explicit editing, Earth rendering is
recognizable, the default visual system is dark, and desktop/mobile evidence
proves the required journeys.

### M8 — Navigation and cartography continuity

**Complete when:** W-17 through W-20 pass. Globe/detail handoffs preserve
geographic continuity, zoom progresses naturally through intermediate scales,
both renderers share a readable natural-color cartographic language while UI
chrome remains dark, and integrated Denmark/Singapore evidence proves the
complete journey with cleanup verified.

### M9 — Collection and source lifecycle

**Complete when:** W-22 passes. Inspirations and sources can be edited,
unlinked and deleted with explicit impact confirmation, shared data remains
intact where required, and browser evidence proves cancellation, persistence
and cleanup.

### M10 — Responsive source detail polish

**Complete when:** W-23 passes. Source headers, observations, timestamps and
actions remain readable at the documented desktop and mobile panel widths
without horizontal overflow, while the existing source and observation
behavior remains intact.

### M11 — Source capture and source-led creation

**Complete when:** W-24 through W-26 pass. Users can capture a source from the
globe, reopen it as a full source detail, create multiple linked inspirations
from it, and use centered responsive dialogs without losing globe context or
keyboard access.

### M12 — Renderer-aware marker navigation

**Complete when:** W-27 passes. The Located inspirations bar reflects only
currently visible pins in the active globe or detailed renderer and updates
correctly during navigation and renderer handoff.

### M13 — Link-specific source context

**Complete when:** W-28 and W-29 pass. Inspiration-source links can be
managed independently from shared source records, optional observations and
timestamps persist in all valid combinations, and YouTube actions open the
same video at deterministic requested times.

### M14 — Precise location entry

**Complete when:** W-30 passes. Users can paste precise decimal coordinate
pairs or enter latitude and longitude separately in every inspiration form,
with authoritative range validation, retryable inline errors and persistence
without loss of precision.

## Dependency overview

The authoritative dependencies are the `Dependencies` field on each work item.
The following graph repeats them without adding or omitting edges:

```text
W-01 -> W-02
W-01 -> W-03
W-02 -> W-03
W-03 -> W-04
W-03 -> W-05
W-04 -> W-05
W-05 -> W-06
W-03 -> W-07
W-04 -> W-07
W-03 -> W-08
W-04 -> W-08
W-02 -> W-09
W-03 -> W-09
W-05 -> W-09
W-06 -> W-09
W-07 -> W-09
W-03 -> W-10
W-04 -> W-10
W-05 -> W-10
W-06 -> W-10
W-07 -> W-10
W-08 -> W-10
W-09 -> W-10
W-10 -> W-11
W-11 -> W-12
W-12 -> W-13
W-13 -> W-14
W-14 -> W-15
W-13 -> W-16
W-16 -> W-17
W-17 -> W-18
W-17 -> W-19
W-17 -> W-20
W-18 -> W-20
W-19 -> W-20
W-15 -> W-21
W-17 -> W-21
W-03 -> W-22
W-05 -> W-22
W-06 -> W-22
W-12 -> W-22
W-22 -> W-23
W-15 -> W-24
W-22 -> W-24
W-03 -> W-25
W-22 -> W-25
W-24 -> W-25
W-22 -> W-26
W-25 -> W-26
W-09 -> W-27
W-16 -> W-27
W-17 -> W-27
W-21 -> W-27
W-05 -> W-28
W-06 -> W-28
W-22 -> W-28
W-23 -> W-28
W-25 -> W-28
W-06 -> W-29
W-28 -> W-29
W-03 -> W-30
W-04 -> W-30
W-09 -> W-30
W-22 -> W-30
W-26 -> W-30
```

The graph above is authoritative and exactly matches every work item's
`Dependencies` field. After W-03, W-04 may proceed independently. Once W-04
also passes, W-05, W-07 and W-08 may proceed in parallel where their stated
dependencies are complete. W-06 follows W-05. W-09 waits for W-02, W-03, W-05,
W-06 and W-07. W-10 waits for every preceding item. W-24 starts the new
source-led path; W-25 and W-26 follow it, while W-27 is independently
dependent only on renderer and marker-visibility foundations. W-28 extends
the accepted source-association and observation behavior; W-29 follows W-28
because its timestamp playback targets are produced by link-specific data.
W-30 builds on the existing inspiration forms, coordinate validation,
marker pipeline, lifecycle dialogs and globe behavior.

## Requirement traceability

| Requirement | Work items |
|---|---|
| Collect and organize inspirations | W-03, W-04, W-07, W-10 |
| Save incomplete inspirations | W-03 |
| Title and description | W-03, W-04 |
| Optional geographical location | W-03, W-04, W-09 |
| Multiple sources per inspiration | W-05 |
| One source supporting multiple inspirations | W-05 |
| Source URLs and metadata | W-05 |
| Source observations separate from personal notes | W-03, W-06 |
| Multiple observations and timestamps | W-06 |
| Link-specific source selection and optional observation states | W-28 |
| Deterministic YouTube title and timestamp playback links | W-29 |
| Actionable source/timestamp return path | W-05, W-06 |
| Create, edit and remove inspirations | W-03, W-04 |
| Categories and tags | W-07 |
| Search, browse and filter | W-07 |
| Interactive 3D globe as primary interface | W-02, W-09, W-11 |
| Rotate and zoom | W-02, W-09, W-11, W-13, W-16 |
| Coordinate markers and nearby-marker usability | W-02, W-09, W-21 |
| Details from globe selection | W-03, W-09, W-12 |
| Unlocated inspirations remain accessible/editable | W-03, W-04, W-09, W-12 |
| Dark visual system and accessible focus | W-14, W-15 |
| Desktop/mobile globe-first evidence | W-15 |
| Progressive regional basemap detail | W-16 |
| Geographic continuity across renderers | W-17, W-20 |
| Gradual multi-scale zoom and input handling | W-18, W-20 |
| Natural-color cartography with dark UI | W-19, W-20 |
| Integrated Denmark/Singapore acceptance evidence | W-20 |
| Python backend | W-01, W-10 |
| PostgreSQL persistence | W-01, W-02, W-10 |
| Separate frontend | W-01, W-03, W-10 |
| Docker Compose local deployment | W-01, W-10 |
| Persistent application data | W-01, W-08, W-10 |
| Local-first deterministic runtime | W-01, W-02, W-10 |
| No AI/agent/MCP runtime dependency | W-01, W-10 |
| No unapproved scope expansion | Product boundary, W-02, W-06, W-07, W-08, W-10 |
| Responsive source observation layout | W-23 |
| Capture sources without an inspiration | W-24 |
| Create multiple inspirations from one source | W-25 |
| Centered responsive dialogs | W-26 |
| Renderer-aware visible-pin bar | W-27 |
| Precise coordinate-pair entry and validation | W-30 |

## Unresolved decisions requiring HITL

1. Resolve the globe technology and deterministic geographic-data/licensing
   approach only if W-02 reaches its escalation conditions.
2. Resolve source-provider-specific timestamp-link behavior only if W-06
   cannot determine supported behavior from the source URL.
3. Resolve a category/tag taxonomy only if W-07 requires predefined values
   rather than user-entered metadata.
4. Resolve environment exceptions only if W-01 cannot satisfy M0 safely.

Approval of this workplan is separate from these item-specific decisions.
Unresolved decisions block only the affected work item and do not automatically
block unrelated AFK work after the workplan is approved.
