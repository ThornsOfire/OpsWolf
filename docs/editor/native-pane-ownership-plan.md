# Native pane ownership and legacy cleanup plan

Prepared December 1, 2026. **Historical implementation plan: pane-ownership stabilization shipped locally in alpha.31 and is included in alpha.34.** The evidence below records the original implementation checkpoint; current publication and acceptance status is in [migration status](migration-status.md).

Baseline: `b544f729e71dee2d7d2709e591a2273c36997054`, local branch `candidate/upstream-0.6.0-alpha.14`, clean before this documentation change. The original planning inventory was static. Execution reproduced the body-drawer qualification gap and missing Hide/empty-pane behavior in isolated fixtures; the original reported live trigger remains unknown. Recheck source changes and the installed host/build before execution. The local coordinator checkpoint tracks ownership and authorization; this document defines the proposed work, not deployment permission.

## Implementation checkpoint

The production owner now supplies a single layout policy to the tree, preview, editing, readers and native adapters. No reliable affirmative legacy host signature was found, so unknown layouts block standalone admission. Legacy code and draft recovery remain intact; isolated legacy component tests explicitly inject a test-only policy and do not claim production host qualification. Default production integration is tested separately without that injection.

TypeScript and all six fast source checks passed. Final registered-explorer routing41, default production integration24, workspace ownership17, session61, Hide100, save/watch69, visibility30, header98 and pane-boundary47 checks passed, along with affected readers, citations, native adapters and page-shell geometry. Independent review found five gaps; each was corrected and reviewed again. The exact test/source ledger is `artifacts/bug038/final-verification.json`; legacy component fixtures explicitly inject a test policy and are not live-host evidence. The read-only process/selection query was denied, so no current runtime identity or live acceptance is inferred. Broader deletion remains deferred until stabilization acceptance. The two superseded public classifier helpers and stale E-era guidance were removed; shared readers, retained drafts and legacy transactions remain covered.

## Outcome and scope

Codex owns the chat pane, right split, mixed tabs, native buffers and saves. OpsWolf adds its tree and supported in-tab tools. Unrecognized or temporarily unavailable native layout must never authorize a competing editor. A supported legacy pane must have a discoverable, non-destructive Hide action independent of the removed E button.

BUG-038 reports an unidentified action opening an apparently old editor that the owner could not close. Tree clicks currently work in native tabs. The original trigger, pane identity and current running version remain unverified. This plan addresses source-demonstrated gaps while keeping that causal uncertainty visible.

Included: opening routes, passive restoration, shared layout classification, draft preservation, legacy hide/empty-pane behavior, directly superseded code/tests and affected documentation. Excluded: new native Save/Discard or Preview/Edit controls, redesigning the pin system, native Files-view Pins, scrolling native tabs, native Close all/others/right, transparency, background engines, CI startup repair and a wholesale editor rewrite. Existing behavior in those areas remains regression scope where shared interfaces change.

## Findings and production map

All paths below are relative to `packages/explorer-ui/src/` unless stated otherwise. Line locations are baseline references and will move.

| Boundary | Baseline evidence | Planning consequence |
| --- | --- | --- |
| Modern detection | `features/preview/native-panel-owner.ts:16`: ancestry or the tree's immediate next sibling; absence returns false | False currently means both unknown and legacy. Separate these states. |
| Responsive placement | `app/explorer-element.ts:2554`: tree moves to body at width <=820px, hidden inline parent or requested drawer; preview remains mounted under the native main at `:3124` | Explorer and preview can classify the same workspace differently. Classification must not depend on the tree's current parent. |
| Tree and explicit links | `app/explorer-element.ts:3250`, `:3270`, `:3328`; `features/workspace/preview-workspace.ts:438`; tree interaction and file-action callers | Make all explicit entry points consume one decision. Unknown cannot take the legacy fallback. |
| Chips and citations | `features/workspace/chat-file-links.ts`; `features/workspace/citations.ts`; `preview-workspace.ts:155`; document-link callback in `app/explorer-element.ts:3221` | Preserve native chip handlers. Intercepted anchors/citations use the central qualified native transaction, including cancellation and draft guards. |
| Response patches and Git history | `features/workspace/change-review.ts`; `preview-workspace.ts:272` | Inline response patches and labelled read-only historical readers are useful. Their legacy standalone branches must use the same policy. |
| Native Changes and middle pages | `features/preview/native-diff-host.ts`; `native-middle-pages.ts`; explorer adapter ports | Prevent legacy leases, transfers and duplicate tabs in unknown/native states. Do not create a second independent modern classifier. |
| Pins, session and detached drafts | `preview-workspace.ts:129`, `:394`, `:656`; `features/workspace/preview-editing.ts:143` | Passive restoration can activate old state without an explicit open. Preserve data without revealing a second pane or reading every pinned file. |
| Final render and visibility | `app/main-preview-element.ts:364`, `:529`, `:721`, `:2345`; `contracts/main-preview.ts` | Protect public setters, reveal calls and final geometry/render sinks, not only tree clicks. Embedded read-only rendering remains a separate supported capability. |
| Empty pane and close controls | `preview-workspace.ts:620` calls showEditor after Close all; old X means Close all unpinned tabs; Escape ignores no-active-file state | Close all is not Hide. Stop close-last/close-all from revealing an empty pane; add a distinct safe exit if legacy remains reachable. |

The source includes a guarded Conversation-tab hide route, so the report does not prove that closing was technically impossible. It establishes a discoverability problem and a suspected wrong-pane opening. The drawer mismatch is a concrete source finding, not a reproduced explanation of the reported visible pane.

## Ownership contract to implement

Use one composition-owned decision for the workspace/window and inject it into routing, preview rendering, editing, session restoration and native adapters. Prefer extending the existing owner/controller and capability ports over creating another orchestration framework.

| State | Allowed behavior |
| --- | --- |
| Native, qualified | Select/create through the existing native action adapter; accept only the matching original selected tab and panel. A closed/empty right panel is a valid starting state. |
| Native, temporarily unavailable | Keep Codex in control; preserve drafts, pins and visibility intent. No legacy opening, writer or geometry lease. Explicit OpsWolf actions report unavailability without dispatching against unqualified context. |
| Positively qualified legacy | Only the deliberately supported legacy adapter may open its pane. It must provide safe Hide and preserve existing destructive-close guards. |
| Unknown or ambiguous | Leave native presentation and original native handlers alone. No competing pane and no unqualified native action. Await a fresh valid user action once qualification returns. |

Implementation requirements:

1. Resolve the workspace through already validated composition/mount evidence, not a document-wide search by chat ID or the drawer's current ancestry. Share the decision between explorer and preview.
2. Retain evidence that a host is modern through drawer moves, sidebar portal insertions and same-host remounts. Loss of a marker means unavailable, not a downgrade to legacy. Scope retained evidence to the owning document/window and validated host lifetime; do not leak action authority across roots, chats or windows.
3. Reset/invalidate action generations when context, bridge, active page or relevant host nodes change. Requalify current workspace/chat/path on each operation and after asynchronous prompts or waits. A retained modern classification grants no native action authority by itself.
4. Absence of the modern marker is insufficient proof of legacy, including unknown-first startup. Before enabling legacy, demonstrate an affirmative supported legacy signature/lifecycle. If the available markers cannot distinguish it safely, leave that state unavailable and document the compatibility limit. Do not weaken qualification to satisfy old fixtures.
5. Route explicit actions through a single transaction. Preserve the existing chip distinction: qualified native chips retain their original handlers when there is no dirty retained draft or save in flight; otherwise they use the guarded explicit-open route. Observers may retire only an unchanged clean retained draft after matching acceptance. Direct native controls remain native-owned, with no global tab-click interception.
6. Apply the policy at passive state restoration and the final render/geometry/writer boundary too. Retained visibility or tabs must not reactivate the standalone pane during marker churn.
7. No automatic replay of a failed open after remount unless its original identity/cancellation token is still valid and the behavior is explicitly tested. Default to a fresh user action. A previously dispatched native action cannot be recalled; late completion must not release or overwrite retained work.

## Draft and close safety

- Native editing/save ownership stays with Codex. Neither DOM textbox presence nor tab-switch persistence proves dirty/saved state.
- Preserve retained OpsWolf draft text, baseline/conflict version, session/revision, caret and pins while ownership is unavailable. Do not clear them merely because a pane is hidden, a node disconnects or native dispatch resolves.
- Save/Discard authorization for a routed switch remains pending until matching native acceptance. Refusal, timeout, changed context, failed save or newer typing retains the original draft. A verified explicit Save may write through the existing authenticated/version-checked path; this plan adds no parallel native writer.
- Keep the labelled retained-draft and historical read-only recovery views. If no qualified native attachment exists, keep the data and report recovery temporarily unavailable rather than exposing an editable fallback.
- Give a positively supported legacy pane a visible keyboard-accessible **Hide editor** action. Hide collapses its presentation, exits fullscreen, returns focus to the composer, and preserves draft/tabs/caret without saving or discarding. It is separate from closing files.
- Destructive file close/switch retains Save/Discard/Cancel, saving-in-flight, conflict and failure handling. Hiding while a save is underway must not cancel the save or lose its result. Empty/all-pinned panes still have Hide; close-last and close-all never reopen an empty pane. Keep E removed.

## Execution stages and ownership

One coordinator owns shared app/controller edits, integration, versioning and delivery. Bounded workers can inventory or adapt independent fixtures once interfaces are settled; no concurrent edits to explorer or preview composition. Independent review is warranted before activation because draft retention and native ownership are shared contracts.

1. **Confirm and reproduce.** Recheck HEAD/diff and current host/build. Capture the owner's failing state if available: standalone pane versus embedded reader versus native tab, initiating route, placement, frame qualification and visibility. Do not record private paths or buffer text in diagnostic output. Independently reproduce the drawer/discriminator gap and missing/replaced/interposed-frame transitions with the real registered elements and production owner. Preserve baseline failures; distinguish these from the still-unknown original trigger. If evidence points to a different surface, revise the scope before patching it.
2. **Implement the ownership boundary.** Settle the shared state/positive legacy qualification first. Update the owner, composition ports, final render/edit guards and passive restores; then migrate the entry points in the table. Use a bounded two-root/two-chat test to ensure shared state does not become global permission. Keep strict `qualifiedNativeFileFrame`/selected-tab qualification; an interposed ambiguous node may remain non-actionable even though it must no longer enable legacy behavior.
3. **Make retained legacy exit safe.** Add the distinct Hide action and correct close-last/close-all visibility intent. Exercise docked/fullscreen, empty/populated/all-pinned, keyboard/pointer and save-in-flight. If investigation proves there is no deliberately supported production legacy host, stop short of broad deletion and present the compatibility-retirement decision; do not use this as a shortcut around retained-draft recovery.
4. **Review and accept the stabilization candidate.** Review the complete routing/consumer diff, run relevant checks, update behavior docs/changelog, and prepare an immutable candidate only when implementation/activation is authorized. Confirm exact build and rollback under the deployment standard. Get real-host feedback early on this coherent fix, before extensive cleanup. Keep BUG-038 open if the original symptom cannot be exercised; report which independently demonstrated gaps are fixed.
5. **Retire only what is proved obsolete.** After stabilization, remove superseded classifiers, unreachable modern fallback branches, stale E comments and unused bindings within the touched scope. Each deletion needs caller/port/event/fixture evidence, its replacement and a rollback boundary. Broader retirement of standalone panes, middle-page transfer, legacy diff leases, visibility storage or fullscreen remains conditional on supported-host policy and recovery consumers. Separate reviewable commits; no blanket module or test deletion.
6. **Align and hand off.** Reconcile user/development/architecture/testing/migration docs and current internal records. Preserve historical screenshots/verification with their labels. Before publication, complete required broader checks and OPSEC; present exact source/artifact/CI dispositions for authorization. Existing BUG-037 hosted Chrome target-discovery failure remains a separate unresolved gate, not a passing test or permission to rerun until green.

Execution of this plan did not create a goal, download dependencies, change live settings, deploy, push or publish. A future activation milestone means an identified checked candidate actually running with owner confirmation; acceptance additionally requires the behavior checks below.

## Regression matrix

| Scenario | Required observation |
| --- | --- |
| Inline, <=820px drawer, forced drawer, hidden inline parent | Same ownership decision; explicit opens use native tabs or fail visibly without legacy side effects. |
| Portal sibling inserted; marker removed/replaced; before and after observer reconciliation | Zero standalone reveal, writer, duplicate tabs, preview reads caused by fallback, pane reservation or chat suppression. Existing retained content remains intact. |
| Unknown-first startup, inactive/duplicate frame, conflicting chat, unrelated root/window | No action authority from ambiguity. Modern qualification can recover without authorizing the wrong workspace. Positive legacy requires its own evidence. |
| Initially closed/empty native panel; existing/unopened file; browser/Changes mixed tabs | Correct original native tab/panel, chat and composer usable; native close/divider/keyboard handlers unchanged. |
| Tree pointer/keyboard/context menu, native chip, ordinary anchor, citation, reader link, current-source/history action | Each applicable route uses the declared owner. Unsupported formats/headings/history attachment report their limitation; no standalone fallback. |
| Passive pins, retained active tab, detached draft, reconnect and chat return | Preserve metadata and drafts; no automatic native tab creation, legacy reveal or pin-file reads merely from restore. |
| Refused/delayed/late native action; Save/Discard/Cancel; conflict; new typing during wait | Only matching accepted destination can complete an approved transition. No newer draft or unrelated context is discarded. |
| Legacy Hide/close-last/close-all, empty/all-pinned, fullscreen, save pending | Hide is discoverable/non-destructive and returns focus; destructive operations keep guards; empty pane is not re-revealed. |

Fixture migration matters: `scripts/test-native-file-tabs.mjs` currently removes the modern marker from the same explorer to return to legacy and seed real drafts. Replace that setup with genuinely qualified separate legacy lifecycles and explicit adoption if such a supported host can be demonstrated. Preserve actual Edit/input for supported legacy coverage and the two newer-typing cancellation invariants. If no supported legacy signature can be established, keep production legacy admission disabled and preserve equivalent revision races at the isolated draft/transaction seam; do not manufacture a legacy signature, restore unsafe automatic demotion, delete protection assertions or seed a fake hidden writer to pass tests. `test-native-workspace-owner.mjs` correctly rejects an interposed sibling for action qualification; add refusal-of-legacy assertions rather than broadening its authority.

## Validation selection

Commands below are planned, not executed. Run from the source root using installed dependencies. Browser fixtures run serially. Confirm each script's inputs before use, preserve prior evidence, and use source-matched renderer/plugin bundles for consumers that read `dist`.

- Source profile: `node scripts/run-checks.mjs run --root . --config scripts/checks/fast.json --out artifacts/checks/bug038-candidate-01`.
- Core ownership/routes: `node scripts/test-native-workspace-owner.mjs`, `node scripts/test-native-panel-owner.mjs`, `node scripts/test-native-file-tabs.mjs`, `node scripts/test-native-preview-integration.mjs`, `node scripts/test-chat-file-links.mjs`, `node scripts/test-editor-visibility.mjs`.
- Restoration/drafts/close: `node --test scripts/test-editor-visibility-policy.mjs`, `node scripts/test-editor-session-tabs.mjs`, `node scripts/test-close-dialog.mjs`, `node scripts/test-save-watch-reconciliation.mjs`, `node scripts/test-editor-refresh.mjs`, `node scripts/test-editor-pane.mjs`.
- Shared consumers when their owner/ports change: `node scripts/test-native-file-tools.mjs`, `node scripts/test-native-diff-modern.mjs`, `node scripts/test-native-diff-files.mjs`, `node scripts/test-native-diff-host.mjs`, `node scripts/test-native-middle-pages.mjs`.
- Geometry after lease/mount changes: `node scripts/test-page-shell-panels.mjs --source`, `node scripts/test-native-pane-boundary.mjs`, `node scripts/test-header-action-layout.mjs`, `node scripts/test-editor-resize-drag.mjs`.
- Bundle-dependent readers/citations when affected: `node scripts/test-citations-host.mjs`, `node scripts/test-preview-links.mjs`, `node scripts/test-diff-source.mjs`. Native-action adapter changes also require `node scripts/test-native-panel-actions.mjs`.

Keep meaningful legacy and shared guards until their supported behavior is actually retired. If removing stale E references, replace the synthetic E actuator in `test-native-pane-boundary.mjs` with an explicitly named Hide/restore actuator while preserving geometry and hit-target assertions; test the actual user-facing control in the pane/composition fixture. Register new regression coverage in the existing qualification runner if a separate fixture is needed. Do not replace the whole suite. Exact source/configuration and executed versus reused evidence must accompany results. A harness startup failure remains blocked/failed; investigate once and require new evidence for another attempt.

Live acceptance follows the existing post-restart procedure with disposable files, a synthetic unsent composer draft, same-named files in different paths, a browser and Changes. Test the normal opening routes, native close/reopen, panel initially closed, sidebar/tree toggles, drawer/resize and chat return. Observe one native panel, unchanged native buffers/handlers, preserved composer, no E and no legacy writer/geometry. Do not inject broken DOM live to manufacture fixture cases. The stabilization candidate requires a disposable native edit, verification of exact saved disk bytes through the actual native workflow, and close/reopen using original native controls. If that workflow cannot be established, record acceptance pending/blocked; tab retention alone is not a save pass. This does not authorize inventing new native save controls. If a legacy host is unavailable, state that its hide checks are synthetic rather than claiming live compatibility.

## Completion and documentation

The planning deliverable is this reviewed source map, staged execution and acceptance criteria. A later implementation is complete only when applicable regressions and native acceptance pass, draft/recovery behavior remains intact, obsolete paths selected for removal have no remaining supported consumers, and documentation accurately distinguishes implemented behavior from compatibility limits. Unknown original-trigger reproduction stays explicit.

Update as affected: `CHANGELOG.md`, `docs/editor/README.md`, `development.md`, `architecture.md`, `testing.md`, `known-issues.md` and `migration-status.md`. The development guide still contains E-era guidance that needs disposition. Public root READMEs change only where current behavior/limits changed; their human-facing voice and outdated screenshot labels remain. The local BUG-038/F58/M01 records and single coordinator checkpoint link this plan rather than duplicating it.
