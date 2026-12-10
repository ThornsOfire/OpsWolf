# Developing the editor fork

The [main README](../../README.md#getting-it-running) has the fresh-clone commands. Use `candidate/planned-development`: `main` carries the homepage documentation; `feature/right-editor-pane` is the historical baseline.

Current development status and the modern-versus-legacy boundary are summarized in [the migration status](migration-status.md). The local OpsFlow skill routes the existing development/delivery procedures; it does not replace them or install an automated pipeline in this repository. Publication preparation includes [sensitive-data OPSEC review](publication-opsec.md).

## Source, builds, installation

There are three separate things to keep straight:

| Area | Purpose |
| --- | --- |
| Git checkout | Source, tests, documentation, license and distribution definitions |
| `packages/explorer-ui/dist/`, `target/` | Generated UI and native outputs; ignored by Git |
| An installation/launcher | The particular native executable and UI bundle actually used at runtime |

Code Rain's separate package preparation and integration gates are documented in [Code Rain integration](code-rain-integration.md). Its focused check is `node scripts/test-code-rain-package.mjs`; passing it does not certify a native installation or activation.

Changing the checkout doesn't replace a running renderer. A UI-only change needs a rebuilt UI bundle and a launcher that loads it. A backend change needs a matching rebuilt native companion too. The upstream application version and fork version are separate; neither alone identifies the exact integrated renderer. The current source integration is described in [upstream integration](upstream-integration.md). Record the source commit and installed asset hashes when diagnosing a mismatch.

Personal launcher paths, relocated app state, test captures, rollback builds and client workspaces aren't prerequisites for cloning this repository. Avoid putting any of those into public documentation or hard-coded defaults.

For handoffs, follow scoped source → relevant checks → exact commit/snapshot → immutable runnable bundle and inventory → coordinator review → owner activation → live acceptance/rollback. `source-ready` components are not standalone applications. Record version/build ID, SHA-256/byte counts, dependencies, evidence, included/excluded work, settings policy and a preserved previous working build. A commit, source push and installer release are different deliverables. Project `AGENTS.md` carries these requirements even outside the maintainer's workspace; optional shared workspace tools are not clone prerequisites. Never include profiles, keys or chat/client data in a handoff or source commit.

To rebuild only the UI:

```powershell
npm --prefix packages/explorer-ui ci
npm --prefix packages/explorer-ui run typecheck
npm --prefix packages/explorer-ui run build
```

For the full native/UI build, use `scripts/build.ps1 -Configuration Release` from the repository root. It performs locked dependency installation and the workspace release build. The inherited packaging scripts can produce installation assets, but existing upstream assets should not be relabeled as releases of this fork.

See the [three-tier testing plan](testing.md) for the portable fast-source runner, read-only post-restart reporting, evidence/skip semantics and later CI/clean-install gates. Existing focused checks below remain authoritative for their boundaries.

GitHub Actions run on Node 24 and are pinned to reviewed release commits, with version comments for maintenance. The Action runtime is separate from the Node version selected for build/test commands. When updating these pins, review runner requirements, credential storage, cache defaults and artifact archive behavior; verify all three hosted workflows before treating the update as CI-qualified.

## Choose checks for what changed

Before building, run `node scripts/check-version.mjs`. Fork metadata lives in `cursadex-version.json`; upstream package/plugin identity remains separate. The current-UI fixture also checks both footer labels, narrow widths and the unchanged upstream update-check action. Follow [version handoff rules](versioning.md).

These commands run from the repository root after UI dependencies are installed. Tests exercise different boundaries; the goal is useful coverage, not running every appearance/plugin test for a documentation edit.

| Change | Focused check |
| --- | --- |
| Shared headless-browser startup, port-file readiness and cleanup | `node --test scripts/test-browser-fixture.mjs`; `node scripts/test-clear-changes.mjs` and `node scripts/test-editor-refresh.mjs` for the affected CI consumers; `node scripts/test-login-startup.mjs` for the real Chrome/menu consumer |
| Upstream update review, native install denial, connection-bound policy, keyboard and narrow layout | `node scripts/test-update-policy.mjs`; native `cargo test --offline --locked -p code-codex --bin code-codex update_ -- --test-threads=1`; see [manual updates](manual-updates.md) |
| Shared semantic palettes, host theme changes, custom hooks, contrast and forced-color editing | `node scripts/test-appearance.mjs`; see [appearance contract](appearance.md); also editor, tooltips and background-surface fixtures |
| Owned settings, legacy preference migration, reset boundaries, modal focus and persistence failures | `node scripts/test-preferences.mjs`; see [settings and scope](settings.md); also editor-pane, minimap, typing, sidebar and menu fixtures |
| Personal identity profiles, local logo upload/fallback, explicit save and next-document application | `node scripts/test-identity-profiles.mjs`; see [identity scope and Windows/Discord boundaries](identity.md) |
| Composer WPM timing, trusted input policy, IME boundaries, preferences and cleanup | `node scripts/test-typing-meter.mjs`; see [measurement and verification limits](typing-meter.md) |
| Chat reading anchor, native scroll displacement, reflow, zoom and lifecycle | `node scripts/test-chat-reading.mjs`; see [candidate behavior](chat-reading.md) |
| Accepted Enter/button send resumes following, multiline/IME/blocked sends, history, rerenders and stale chats | `node scripts/test-send-follow.mjs`; also reading and activity suites |
| Oversized Changes-history JSONL frames, subsequent workspace reads, fragmented framing and terminal transport | `cargo test --offline --locked -p context-resolver --test oversized_history`; full `cargo test --offline --locked -p context-resolver`; native focused context/review tests when integrating |
| First local chat workspace binding, bounded retry, stale route or save, and manual recovery | `node scripts/test-workspace-first-load.mjs` with the matching built explorer bundle |
| Same-chat project/cwd moves, empty destination, deferred dirty drafts and stale metadata replies | `node scripts/test-root-revalidation.mjs`; `node scripts/test-workspace-root-host.mjs`; `cargo test -p context-resolver --locked --offline`; `cargo test -p code-codex --bin code-codex context_ --locked --offline -- --test-threads=1` |
| Shared bubble hover/focus, dismissal, bounds, colors and retained editor Hide lifecycle | `node scripts/test-tooltips.mjs`; `node scripts/test-editor-pane.mjs` |
| Retained pane Hide, geometry, fullscreen, compact headers, wrap, logical line gutter | `node scripts/test-editor-pane.mjs` |
| Native browser/file boundaries, titlebar controls, tab switching, divider drags, embedded-surface position/size notifications and cleanup at zoom | `node scripts/test-native-pane-boundary.mjs` |
| Single middle pages, pinned Chat, native handlers, overflow, local-file transfer lifecycle and context guards | `node scripts/test-native-middle-pages.mjs` |
| Header action reservations with compact-header/middle-page/pane controllers, native tab transitions, zoom, pointer hits and cleanup | `node scripts/test-header-action-layout.mjs` |
| First chat selection, restored-chat startup, pointer/keyboard activation, delayed readiness and manual reopen | `node scripts/test-native-sidebar.mjs` |
| Cold modern Home admission, attribute-only injector remount, Source mode and save dispatch, and file tools lifecycle | `node scripts/test-native-home-layout.mjs`; `node scripts/test-native-file-mode.mjs`; `node scripts/test-native-file-tools.mjs` |
| Native mixed-tab scrolling, bookmark recovery and native-menu forwarding | `node scripts/test-native-tab-tools.mjs`; `node scripts/test-native-tab-actions.mjs` |
| Native file Rain backing across modes and accessibility preferences | `node scripts/test-rain-native-file-surfaces.mjs` |
| Retained legacy tab wheel/drag/dropdown/pins and close behavior | `node scripts/test-tab-navigation.mjs` |
| Delayed own-save notifications, real external conflicts, retry baseline protection and stale verification | `node scripts/test-save-watch-reconciliation.mjs` |
| Active-file Refresh, dirty Preview/Edit choices, failed/conflicting saves, stale pages/replies, retry and keyboard/narrow-toolbar behavior | `node scripts/test-editor-refresh.mjs`; also close-dialog and save-watch reconciliation |
| Save/discard/cancel, failed/stale saves and switching | `node scripts/test-close-dialog.mjs` |
| Complete inline Markdown/editor delivery and rejecting partial responses | `node scripts/test-complete-text.mjs` |
| Large text and explicit large Markdown rendering | `node scripts/test-large-text.mjs` |
| Explorer-to-chat absolute path drag | `node scripts/test-drag-file-path.mjs` |
| Selection/right-click citations, grouping, quote relocation, large-file anchors and safe composer insertion | `node scripts/test-citations.mjs` |
| Running native activity disclosures, shared reading/following, manual collapse, completion and cached chats | `node scripts/test-chat-activity.mjs`; `node scripts/test-chat-reading.mjs` |
| Accepted-send resumes following without intercepting drafts/IME or later user scrolling | `node scripts/test-send-follow.mjs` |
| Dot/embedded messaging backings, inactive/unknown surfaces, accessibility and input restoration | `node scripts/test-rain-embedded-messaging-surfaces.mjs`; see [Dot background scope](dot-background.md) |
| Inactive Rain pause, explicit-save opt-out, manual pause and blend lifetime | `node scripts/test-code-rain-focus.mjs`; `node scripts/test-code-rain-runtime.mjs` |
| Rain native hover menu, editor/Changes layers, forced colors and restoration | `node scripts/test-code-rain-layered-surfaces.mjs`; `node scripts/test-background-surfaces.mjs` |
| Optional Nova restore control and fresh/legacy preferences | `node scripts/test-nova-restore.mjs`; `node scripts/test-preferences.mjs` |
| Citation/local-link/native-file transfer integration with the actual explorer, reader and save/cancel/conflict handling | `node scripts/test-citations-host.mjs` |
| Ordinary chat-file references: native button/anchor routing, keyboard, project scope and cleanup | `node scripts/test-chat-file-links.mjs` |
| Preview link classification, tooltips, external/app confirmation, saved permissions and stale-dialog cancellation | `node scripts/test-preview-links.mjs` |
| Native record history, per-file disclosures, coverage, card restoration | `node scripts/test-change-review.mjs` |
| Hosting actual native comparison DOM in editor layout | `node scripts/test-native-diff-host.mjs` |
| Current-source actions in native Changes headers and stale file/chat identity | `node scripts/test-native-diff-files.mjs`; see [destination boundaries](native-diff-actions.md) |
| Native Changes disclosures/unread, Clear list/Show all, scoped lifetime and bounded history catch-up | `node scripts/test-native-diff-sections.mjs`; `node scripts/test-clear-changes.mjs`; see [coverage and lifetime](native-diff-sections.md) |
| Diff → current source → edit/save/reopen and missing source | `node scripts/test-diff-source.mjs` |
| Module layering, capability ports and import cycles | `node scripts/check-architecture.mjs` |
| Changelog structure and committed change-range coverage | `node scripts/check-changelog.mjs`; after committing, `node scripts/check-changelog.mjs --base HEAD~1 --head HEAD` |
| Changelog checker regressions, including real Git ranges | `node --test scripts/test-changelog.mjs` |
| Native source policy, complete transfer and file mutations | `cargo test -p workspace-service --locked -- --test-threads=1` |
| Native renderer/transport boundary | `cargo test -p cdp-client --locked -- --test-threads=1` |
| Native history protocol, patch projection and path filtering | `cargo test -p context-resolver --locked -- --test-threads=1` |

Native media version tokens bind file identity, size and modification metadata; they are not full-content hashes. A same-size in-place write with unchanged observable metadata is not guaranteed to produce a new token. Stale-resource fixtures must establish a distinct modification time explicitly and verify that setup, rather than assume a rapid write advances the filesystem clock.

Browser checks launch their own headless Chrome with a temporary profile and loopback fixture server. Chrome is expected at its default Windows installation path. The fixture closes its own browser; it must not close the user's Codex, another agent, or a personal browser profile. Some tests write ignored reports/screenshots into `artifacts/`. DevTools target discovery has a three-second total budget, including request/body timeouts and polling. It retries only its own timed-out requests and specific loopback connection races; HTTP failures, malformed responses and invalid targets remain failures. Startup diagnostics separate discovery attempts from document readiness so a fixture setup failure cannot be mistaken for a product assertion result.

`test-complete-text.mjs` optionally accepts `CODE_CODEX_COMPLETE_TEXT_FIXTURE` for a local document. Its normal fixture is synthetic; use that by default so the check is reproducible and doesn't depend on private files.

The [custom editor workflow](https://github.com/ThornsOfire/OpsWolf/blob/candidate/planned-development/.github/workflows/editor-build.yml) defines the three native test packages and native reader/launcher build. Its configured branch/path filters determine when it runs; do not infer candidate-branch CI success from a historical workflow link. Its artifacts are temporary and aren't permanent fork releases. Documentation-only changes do not trigger that build; UI changes under packages/explorer-ui do.

## Checking the real host

For startup triage, see [reading startup status](../startup-status.md).

An isolated fixture verifies our contracts, not every future native markup change. When the native adapter changes, check the relevant real-host behavior after using a matching build:

1. Let other active tasks finish before restarting the desktop app.
2. Open synthetic text and Markdown files through the custom explorer. Verify pane layout and normal editing/save behavior.
3. Inspect a native comparison through its live bubble and hover-file list. Verify original native selection, mode controls, tab switching, divider resizing and close. E remains absent; retained legacy Hide/fullscreen have separate isolated coverage.
4. Check the chat composer and unsent text are still usable, then verify a cached/other chat doesn't inherit the wrong comparison.
5. Test relevant display sizes/zoom. Restore temporary probes, style overrides and control sessions when finished.

Keep screenshots and native-source inspection artifacts out of the public repository. Don't copy proprietary host source into this fork. Native DOM structure can be inspected to define an adapter; native source code and private React stores aren't our extension API.

## Maintaining documentation

The public documentation is split by purpose:

- [Project rules](../../AGENTS.md): repo-specific workflow and implementation constraints for coding agents.
- [Contributor guide](../../CONTRIBUTING.md): maintaining notes, exemptions and release preparation.
- [Changelog](../../CHANGELOG.md): curated notable changes, with Unreleased at the top.
- [Main README](../../README.md): what this fork does, quick setup, credit and major limits.
- [User guide](README.md): controls, pins, saving, change review and troubleshooting.
- [Preview links](links.md): destination tooltips, confirmations, scoped remembered choices, reset controls and supported boundaries.
- [Editor architecture](architecture.md): owners, protocol flow, budgets, data lifetime and compatibility.
- This guide: build/install distinction and focused verification.
- [Tracker cleanup audit](tracker-cleanup.md): the removed first implementation and current evidence.
- [General architecture](../architecture.md): inherited plugin/application maintenance rules.
- [Startup conflict recovery](../startup-conflict-recovery.md) and [Windows login startup](../login-startup.md): inherited lifecycle details.

Update the documented defaults when behavior changes. For example, the old custom titlebar button, the first 512 KiB-only reader, and the first snapshot tracker's retention settings describe earlier designs, not current behavior.

Update the appropriate Unreleased changelog entry alongside each meaningful user-facing change. The read-only Changelog workflow checks structure and uses runtime-path changes as a heuristic for missing notes; it doesn't generate notes or judge their accuracy. See the contributor guide for explicit internal-maintenance exemptions. It runs independently of the native build, needs no npm dependencies, and doesn't install hooks or enable branch protection.

## What's still future work

| Idea | Current status |
| --- | --- |
| Context meter | [Protocol researched](context-meter-research.md); no safe active-session data source established, so no metric is fabricated |
| Compact citation composer chips and readable hover tooltips | Core citation routing is implemented and live-tested; presentation remains unfinished. See [citation status](citations.md). |
| Broader formats, spreadsheets and Markdown table cells (F39) | [Canonical format-support scope](format-support.md): research only. Existing preview definitions do not establish installed/live support or structured edit/save; formats and priorities remain open. |
| Configurable name/logo/appearance branding | Owned menu/settings profile candidate; Windows/launcher/Discord identity remains open. See [identity scope](identity.md). |
| Fork-specific update selection/distribution | Upstream endpoints remain inherited |
| Language servers, completion and debugger integration | Outside the current basic editor |

OpsWolf is the public product name, formerly Cursadex. The fork should work with ordinary project roots; a maintainer's personal branding, folder names and local application-data organization aren't requirements for contributors. Keep technical identifiers such as `cursadex-version.json`, `cursadex:*` keys and `--cursadex-*` hooks compatible, and retain exact repository URLs and historical build evidence.
