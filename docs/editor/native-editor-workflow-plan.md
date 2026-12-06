# Native editor workflow overhaul

Prepared December 1, 2026. **Historical implementation plan: the workflow shipped locally in alpha.32 and is included in alpha.34.** Current publication and acceptance status is in [migration status](migration-status.md). This is the next F58 workflow phase, following the alpha.31 pane-ownership stabilization. The owner requested a prompt at readiness to seal. No sealing, activation, publication or broad legacy deletion is authorized by this document alone.

## Intended experience

Chat keeps the main pane. Codex owns the right split and its original mixed-content tabs. OpsWolf makes working in those tabs clear and consistent:

| Surface | Intended behavior |
| --- | --- |
| Native tab row | Readable widths, horizontal scrolling, active-tab reveal, Close all, and pinned tabs in the row. Original native selection, keyboard behavior and lifecycle remain authoritative. |
| Tab context menu | Pin/Unpin with a keyboard-accessible equivalent. No separate pin toolbar or pin dropdown. Close all preserves pins. |
| File header | Retain the path and Show changes. Show an always-visible View source / View preview toggle for formats supporting both, from the first open. No initial three-dot-menu detour and no control changing its identity after discovery. |
| Source mode | The supported file's source editor and one normal-flow OpsWolf editing toolbar below the file header. Native autosave state, Save now request and native word-wrap status. No fabricated Saved or Discard control. |
| Preview mode | The normal file preview, without the editing toolbar or a second Saved file preview action. Switching modes must preserve native edits according to verified native semantics. |
| Browser, Changes, New Tab, unsupported content | Native content and controls remain intact. No file editing toolbar. Shared tab navigation enhancements apply only where qualified. |

“Use View source for our editor” means the entry point and integrated experience. It does not preselect a replacement buffer implementation. The default is to extend the native editor. There must be one authoritative buffer and one save lifecycle per file tab; never two competing writers or a hidden standalone editor.

## Baseline and evidence limits

The baseline is the alpha.31 working source, based on commit `b544f729e71dee2d7d2709e591a2273c36997054`, not that commit alone. Preserve the existing uncommitted stabilization changes. Record the current source snapshot and installed host before implementation; plan/document edits made after sealing are not part of the alpha.31 runtime.

- Alpha.31 qualification passed 76 gates. A later bounded actual-source synthetic integration run passed 24 checks, with 1,121 repository files matching the sealed source before and after that run.
- Bounded live checks confirmed a tree file opened on the native right while chat remained in main, and one native-sidebar cycle retained separate pane space. A subsequent disposable Markdown probe on Codex 26.1120.6357.0 confirmed typing reached disk and survived Source/Preview plus close/reopen. Failure/conflict and the new controls still require candidate live acceptance.
- Initial tools/tab labels/Rain appeared in captures after the sidebar cycle. The current Home control is a popover trigger without aria-current; the old Home predicate parked the tree and disabled its consumers. Current source qualifies the visible conversation and observes late identity/semantic visibility updates. Targeted production-injector fixtures pass; confirm cold attachment live.
- Earlier alpha.24 evidence demonstrated a native edit reaching disk for one source file; alpha.26 recorded typing and changed bytes. Neither establishes the full current save/close/reopen contract.
- Native file-open dispatch and matching original tab/panel acceptance exist. Generic native mode, dirty, Save, Discard, bulk-close and pin contracts are not established by those opening checks.
- The current tools row is based on qualified file geometry, not a proven Source-mode signal. A textbox alone cannot distinguish modes: Markdown preview can expose editing too.
- Existing scrolling, close-all, session and pin behavior largely belongs to the old OpsWolf tab model. It cannot simply be attached to native tabs without an ownership adapter.

The [ownership plan](native-pane-ownership-plan.md) describes the preceding stabilization. This document supersedes older proposed workflow placement where they conflict: pins move into the tab row; the path/Show changes/mode toggle stay in the file header; only editing controls belong in the Source toolbar. Unrelated backlog remains separate.

## Decisions and capability gates

### 1. Establish native editing semantics first

Use one coordinator for bounded live probes with disposable files only. Record the current host version and qualification markers. Observe first-open Preview and Source, native menu/toggle actions, editable versus read-only source, typing, mode changes, tab switching, close/reopen and saved bytes on disk. Cover at least a dual-mode Markdown file and a source-only text/code file. Preserve real drafts and composer input.

Establish whether native edits autosave, what acknowledges a save, what Discard means, and how conflicts, read-only files, external changes and close cancellation behave. No “Saved” label based on a tab surviving a switch, a quiet timer or an RPC dispatch. No full-buffer capture from virtualized rendered rows.

Preferred result: a narrowly qualified native adapter reports mode, edit capability, save state and actions through validated native controls/capabilities. Mode is explicit `source`, `preview` or `unknown`; unknown is not Source. Resolve the selected original tab/panel afresh and validate workspace, generation and instance across asynchronous work. Forward verified actions; do not invent private action names or access React stores.

If native persistence is automatic, expose honest Autosaving/Saved/Error status only when observable. Do not advertise Discard as undoing already persisted changes. If the requested Save/Discard contract cannot be supported, record the blocker and present the concrete tradeoff before implementing a replacement editor. A replacement inside the same tab requires a separate ownership decision and verified native-buffer handoff/suspension, conflict handling and recovery. It is not a fallback for failed discovery.

### 2. Make mode controls consistently available

Promote the existing verified mode action to an always-visible header control without cloning/reparenting native controls or replacing their handlers. A small owned proxy is acceptable only with a qualified action and verified mode result; keep the native path available until equivalent pointer and keyboard access is proven. Preserve other useful overflow actions rather than deleting their menu indiscriminately.

For source-only formats, show the truthful available mode and editing capability; do not offer an empty or fabricated preview. For unsupported/unknown layouts, retain native controls and omit misleading enhancements. Source view does not imply writable content.

### 3. Preserve tabs and drafts when closing or pinning

Installed-host inspection resolved the proposed pin and close design: use Codex's own original tab menu. Its **Pin to sidebar** action is the native tab pin state, and native **Close all tabs** excludes/rechecks pins. OpsWolf adds a Close all button that opens the exact original context menu and dispatches its original action once. Codex retains confirmation, save-before-close and errors. Unknown or remounted menus fail closed; there is no custom loop over close buttons. Native bulk dispatch does not establish sequential stop-after-cancellation, so that earlier proposed guarantee is withdrawn. Live native bulk-close acceptance on disposable tabs is still pending.

Native pins are authoritative for files and other native tab types. OpsWolf does not create a second pin store, reorder tabs with CSS or intercept the original context menu. Pin persistence and ordinary pinned-tab close confirmation remain native behavior.

Existing project-scoped code-codex:pinned-files:v1 bookmarks are preserved unchanged. An explicit **Saved bookmarks** command beside the tab strip opens a bounded snapshot through the central qualified route, sequentially, stopping on refusal or ownership changes. It does not auto-open on startup, convert bookmarks into native pins or delete missing entries. The owner can right-click an opened native tab to pin it. The command requires a qualified native strip, including an empty strip; unknown New Tab layouts retain native controls. No separate everyday pins toolbar/dropdown remains.

### 4. Preserve native wrapping

The observed native source editor defaults to wrapping. OpsWolf leaves its layout and preferences intact and reports Word wrap on/off from its qualified source state. No supported native Off action was found: changing only CSS would disagree with native cursor/navigation geometry. The legacy wrap preference is preserved but does not control the native editor. A native-compatible toggle remains a separate capability gap, not an unverified CSS workaround.

## Implementation boundaries

Keep `NativePanelOwner` as the single shared owner. Add small capability adapters rather than another tab store or parallel pane controller.

| Area | Existing integration points | Planned responsibility |
| --- | --- | --- |
| Selection and routing | `host/native-file-tabs.ts`, `host/native-panel-actions.ts`, `features/preview/native-panel-owner.ts` | Qualified original identities and acceptance; preserve modern routing and blocked standalone admission. |
| Mode and editing | `features/preview/native-file-editor.ts` plus a dedicated mode/save adapter if justified | Separate mode from mounted editing field; expose only verified capability/status/action ports. Existing citation selection is not a save API. |
| File tools | `features/preview/native-file-tools.ts` | Split surface lifetime from source-only toolbar lifetime. Selected file/mode controls mounting; disposal removes only owned controls/listeners. |
| Tabs | New narrowly scoped native-tab enhancement controller, composed by the app | Scroll/active reveal, accessible context actions, pin presentation and guarded bulk close on original native tabs. Do not mount the legacy tab strip. |
| Pin persistence | Native original tab menu; existing workspace bookmark ports | Native pins are authoritative. Preserve old project bookmarks and offer explicit opening without writing a parallel pin store. |
| Readers and recovery | `app/explorer-element.ts`, `app/main-preview-element.ts`, workspace preview controllers | Remove the ordinary Saved file preview action only after normal Preview covers supported use cases; retain labelled historical and retained-draft recovery access. |
| Rain | `code-rain-native-surfaces.ts` and qualified file-surface lifecycle | Decouple file qualification and shadow stylesheet installation from the visible tools row. Preserve existing masks, highlights, off-state and accessibility behavior. |

**Rain dependency:** current selectors require the owned tools row to qualify file transparency. Hiding that row in Preview mode must not remove qualification or make the panel opaque. Use an explicitly owned, reversible marker/lease tied to the qualified native file surface, independent of toolbar visibility. Review this with the Code Rain project lead before production edits. No broad background clearing or theme rewrite.

Outgoing citations currently originate from the embedded reader; inbound native citation reveal is a separate limited adapter. Establish qualified native selection/citation and link routes before retiring the reader entry point. Never substitute saved disk text for unsaved native selections or capture incomplete virtualized rows as complete source. Historical and retained-draft views need typed content and an auxiliary attachment lifetime independent of the Source toolbar so recovery remains reachable in Preview mode.

Normal Preview may not cover every installed OpsWolf renderer. Inventory plugin-backed file types and the saved-reader, historical-patch and retained-draft consumers before deleting infrastructure. Keep exceptional historical/recovery views clearly labelled and reachable through a distinct action; do not show them as the current native buffer or revive the everyday redundant button.

## Ordered execution and worker ownership

1. **Capability discovery and decision.** One coordinator conducts the disposable live probes; a bounded worker audits the exact adapters and state transitions. Capture a compact capability table with evidence, unsupported operations and selected editor ownership. No implementation of save or destructive bulk close until their gates are settled.
2. **Shared surface/mode contracts.** Coordinator owns shared app composition and owner interfaces. Implement mode qualification, capability teardown and a surface lifetime independent of the toolbar/Rain. Add actual-source fixtures for first-open, tab changes, mode changes, unknown states and remounts.
3. **Parallel bounded feature slices after interfaces settle.** At most two workers: one owns native tab enhancement and its isolated fixtures; another owns file header/source toolbar adapter and its isolated fixtures. The coordinator alone edits shared app composition and workspace transactions. Route any Rain component changes through its project lead; serialize shared ownership instead of adding competing editors.
4. **Integrate user workflows.** Wire qualified native actions, native tab pins, source-only controls, status/guards and normal preview. Exercise mixed tabs, file-tree/chat/citation entry points and plugin/retained recovery consumers together. Review the buffer/save/close contracts independently.
5. **Retire replacements, not protections.** Remove superseded ordinary pin bar/dropdown and Saved file preview control; remove orphan bindings/styles and duplicate policies only with caller and consumer evidence. Adapt affected tests alongside the code. Do not begin with a wholesale test rewrite or delete legacy/recovery code just because the modern owner refuses it.
6. **Qualify one integrated candidate.** Run focused changed-boundary checks, affected consumers and required deployment qualification. Reuse unchanged exact-source evidence explicitly. Update current docs and changelog; seal and prepare Ready only under applicable authorization. Aim for one owner activation with a preserved rollback, then complete the live acceptance matrix. A failed capability gate is a blocker, not permission to ship silently reduced behavior.

This sequencing targets one coherent candidate, not one unreviewed patch or a promise of a single attempt. The owner explicitly started a new execution goal; the preceding migration goal remains historical.

## Acceptance matrix

| Boundary | Required evidence |
| --- | --- |
| First open and mode | Header toggle is present immediately on a supported dual-mode file; no menu visit required. Source toolbar appears only in confirmed Source mode, including restored tabs and citation-driven source navigation. Preview, browser, Changes and unknown states have none. |
| Native editor | One buffer/writer; native typing, caret, selection and undo survive mode/tab changes. Save status/action semantics are confirmed with actual disk bytes and close/reopen. Failed save/conflict/cancel retains work. |
| Tab overflow | Many mixed tabs keep readable widths and can be reached by scrolling/keyboard. Selection reveals the active tab without stealing focus; controls remain reachable at narrow widths, zoom, 1080p and 4K. Native drag/reorder/selection behavior is preserved. |
| Pins | Right-click and keyboard Pin/Unpin work on the intended original tab. Existing file pins/order survive; no duplicate native tab or unsolicited bulk open. Closed pins can be restored explicitly; missing files, storage failure, two projects and same basenames remain safe. |
| Close all | Zero/all-pinned/mixed tabs; clean, dirty, saving and cancelled native closes; tabs added during operation; context/remount changes. Pins/chat survive; native confirmation and save/error handling remain authoritative. Do not claim sequential cancellation semantics absent from the host. No forced close or synthetic Saved state. |
| Geometry and lifecycle | Repeated source/preview/tab/sidebar/tree changes reserve space; no old editor or orphan toolbar. Initial attachment works without a sidebar nudge. Removed native nodes and released workspaces leave no listeners/styles/action targets behind. |
| Rain | Preview and Source retain current transparency independently of toolbar visibility. Highlights and readability remain intact; Rain off, reduced transparency, forced colors and unqualified surfaces retain their proper backing. New Tab/Changes transparency is separate backlog. |
| Special consumers | Historical changes and retained drafts remain labelled read-only and recoverable. Supported plugin previews still have a defined route; partial/large/read-only/sensitive file policy remains enforced. |
| Regression isolation | Production startup tests exercise real qualification without a legacy override. Retained legacy fixtures remain explicitly legacy and preserve meaningful draft/conflict/close tests. |

Use synthetic fixtures for deterministic ownership/mode/remount and failure races; they do not establish native save/close semantics. Live probes and post-activation checks must be separately recorded against exact host/build identities. An action dispatched successfully is not proof that native state changed.

## Focused check selection

Implementation evidence: 58 file-tools checks, 27 mode/save adapter checks, 37 tab-tools checks, 21 native close-action checks, 21 cold Home/injector checks, 22 Rain paint checks and the authenticated preview integration checks pass in isolated fixtures. Full candidate qualification and live acceptance remain separate. Ordinary native autosave/disk/close/reopen was observed on the installed host using a disposable file.

- Add a native-strip fixture: crowded mixed tabs, horizontal-only active reveal, pointer/wheel/keyboard, Ctrl+wheel, plus/close/divider hit targets, unknown/duplicate strips and remount cleanup. Preserve native logical and visual order; CSS reordering must not diverge from keyboard order.
- Add context-action/pin fixtures: right-click, ContextMenu/Shift+F10, Escape/focus return, original handlers, stale menus, explicit restore/refusal, storage failures, same basenames, root separation and path identity. Preserve POSIX case and literal Unicode/space/#/%; test Windows path equivalence deliberately.
- Add close transaction fixtures: mounted/unmounted dirty buffers, pinned survivors, cancellation/save failure, new tabs, context changes and partial completion. Live native confirmation remains mandatory.
- Adapt `scripts/test-native-file-tools.mjs` and `scripts/test-native-preview-integration.mjs`: replace old pin/dropdown/button representation assertions while preserving real-source attachment, authenticated reader, stale action, native-handler, unknown-owner and recovery invariants.
- Check changed shared consumers using `test-native-workspace-owner.mjs`, `test-native-panel-owner.mjs`, `test-native-file-tabs.mjs`, `test-preview-ownership.mjs`, `test-page-shell-panels.mjs`, `test-header-action-layout.mjs` and `test-rain-native-file-surfaces.mjs`.
- Keep `test-tab-navigation.mjs`, `test-close-dialog.mjs` and `test-editor-session-tabs.mjs` while their legacy/recovery contracts remain consumed. Do not delete them to reduce test counts.

Source review anchors: `host/native-panel-actions.ts` exposes opening only; `features/preview/native-file-editor.ts` exposes mounted-field/numbered-source citation helpers, not a save API; `features/preview/pinned-files.ts` stores project file bookmarks; `app/explorer-element.ts` wires outgoing citations, readers and historical/retained-draft views. Re-read actual symbols at execution; current native source helper only invokes an already visible one-way View source action, not a verified reverse toggle or mode contract.

## Cleanup, documentation and completion

Maintain a small retirement table during implementation: symbol/file, all consumers, replacement, removed/adapted test and retained recovery obligation. The old tab UI is behavior reference, not automatically dead code. Keep shared editor state, authenticated reads, chunk limits, conflict handling, retained-draft transactions, native Changes and installed renderer paths until their actual consumers are replaced.

Update the user guide, architecture, development/testing guides, known issues, migration status, changelog and current workspace F58/checkpoint/verification records. Review both source README and the separately published main README, preserving the human/agent sections and outdated screenshot labels. Public documentation must describe shipped behavior versus plans honestly; updating the main branch remains a separate authorized publication action.

The current goal stops at reviewed readiness to seal and prompts the owner. End-to-end completion later requires the agreed workflow working in an identified activated candidate, no competing editor, meaningful regression evidence, reviewed cleanup, matching docs and explicit disposition of unsupported capabilities. Ordinary native save was observed, but failed saves/conflicts and the original BUG-038 trigger are not automatically accepted by this plan. Monitor restore sizing (BUG-039), broad theme/transparency work, updater work, unrelated legacy retirement and hosted CI BUG-037 are outside scope.
