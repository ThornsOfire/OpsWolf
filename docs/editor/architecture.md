# Editor architecture and data lifecycle

This documents the current editor migration source and its retained legacy implementation. It supplements the repository's [maintenance architecture](../architecture.md), which also covers the inherited plugin suite and installer.

The ownership migration and native editor workflow are implemented through alpha.34; see [current status](migration-status.md) for acceptance limits and backlog. The working source now shares one composition-owned NativePanelOwner across routing, rendering and native adapters. A validated main surface keeps drawer placement associated with its workspace; remembered modern evidence can veto legacy admission but cannot authorize native actions. No affirmative production legacy signature is established, so unknown layouts block standalone admission. Retained legacy modules support isolated regression coverage and recovery; they are not evidence that modern Codex should host a second editor. The scrolling/close-all legacy tab UI is not the native tab strip.

## Component ownership

Paths below are relative to the repository root.

| Responsibility | Owner |
| --- | --- |
| Native-page qualification, injection and remount | `packages/explorer-ui/src/inject.ts`, `packages/explorer-ui/src/adapters/editor-workspace.ts`, `packages/explorer-ui/src/adapters/codex-26.715.ts` |
| Native sidebar's one-time collapse after first user chat selection | `packages/explorer-ui/src/native-sidebar.ts` |
| Application wiring, authenticated workspace lifecycle, dirty-switch orchestration | `packages/explorer-ui/src/app/explorer-element.ts` |
| Read-only embedded reader; legacy editor DOM, tabs and source/preview switching | `packages/explorer-ui/src/app/main-preview-element.ts` |
| Legacy pane geometry and native-header reservation | `packages/explorer-ui/src/features/preview/editor-pane.ts` |
| Legacy embedded browser geometry notifications through the native resize listener | `packages/explorer-ui/src/features/preview/native-browser-geometry.ts` |
| Legacy Chat/native middle-page presentation and explicit file-copy actions | `packages/explorer-ui/src/features/preview/native-middle-pages.ts` |
| Scoped compact native header, without editor controls | `packages/explorer-ui/src/features/preview/compact-native-header.ts` |
| Native right-file opening and acceptance | `packages/explorer-ui/src/features/preview/native-panel-owner.ts`, `packages/explorer-ui/src/host/native-panel-actions.ts`, `packages/explorer-ui/src/host/native-file-tabs.ts` |
| Automatic native-file tools and bounded reader slot | `packages/explorer-ui/src/features/preview/native-file-tools.ts` |
| Docked tree reservation and scoped header leases | `packages/explorer-ui/src/host/tree-layout.ts` |
| Tab collection and per-project pins | `packages/explorer-ui/src/features/preview/tab-store.ts`, `pinned-files.ts` |
| Preview requests, full text transfer, stale-result checks | `packages/explorer-ui/src/features/workspace/preview-requests.ts` |
| Tab scheduling, native/recorded diff tabs, opening current source | `packages/explorer-ui/src/features/workspace/preview-workspace.ts` |
| Drafts, save conflicts and UI-refresh recovery | `packages/explorer-ui/src/features/workspace/preview-editing.ts`, `features/preview/draft-store.ts` |
| Save/discard/cancel dialogs | `packages/explorer-ui/src/features/preview/close-dialog.ts` |
| Large plain-text rendering and logical wrapped line numbers | `packages/explorer-ui/src/features/preview/large-text-reader.ts`, `wrapped-line-numbers.ts` |
| Persistent native-record review and chat-card adaptation | `packages/explorer-ui/src/features/workspace/change-review.ts` |
| Modern native comparison tools; legacy hosted comparison layout | `packages/explorer-ui/src/features/preview/native-diff-host.ts` |
| Native text read/save policies and chunk validation | `crates/workspace-service/src/preview.rs`, `preview/text_transfer.rs`, `preview/text_policy.rs` |
| Native review bridge route | `crates/launcher/src/bridge/routes/changes.rs` |
| App Server turn reads and project-scoped patch projection | `crates/context-resolver/src/lib.rs`, `review.rs` |

Abbreviated sibling names in a cell resolve beside the preceding full source path. UI presentation uses capability ports; features don't import application elements or own the authenticated bridge.

## Modern native ownership

Codex owns the split, original tabs, native buffers and saves. `NativePanelOwner` qualifies the current workspace and waits for an accepted original right tab/panel; an action response alone cannot release a draft. `NativeFileTools` inserts one owned flex child inside a qualified file panel, ahead of its flexible native body. It preserves native nodes and inline styles, fails closed on unknown geometry, and disposes its own listeners/readers on identity change. Source alone shows the save and observed wrap status bar. File mode and save helpers qualify the original native action or editable field and report observed mode acceptance or save dispatch. The qualified file surface persists across modes. Its native source viewer receives one removable Rain stylesheet inside the open shadow root. The sheet changes only observed plain backings, is gated by the existing Rain canvas and tools row, and is removed on viewer replacement or lost ownership; native buffers, theme variables and edit highlights stay native. No E control or modern legacy-pane reservation remains.

`NativeTabTools` leases horizontal overflow on the qualified original strip and reveals the active or focused tab along the horizontal axis. Explicit Close all forwarding requires the original action in a uniquely associated native menu. Codex owns the menu, confirmation, pin eligibility and file closes. Saved bookmarks reuse the previous OpsWolf path list and open only on request through the qualified file route.

The application mounts auxiliary readers through `setEmbeddedPreview`, which excludes editor state and write actions. It uses authenticated preview requests with captured bridge/context/generation checks, including link and citation event boundaries. Historical patches and retained drafts are labelled read-only views; neither is presented as a native unsaved buffer. Modern Changes keeps native layout; recorded response patches expand inline.

## Retained legacy geometry

The following geometry applies only to older hosts without the modern shared frame. Pane top reservations measure marked app-shell headers. Legacy fallback is restricted to headers directly on the main surface or its parent; nested reader/content toolbars aren't app chrome. Including those toolbars creates a layout feedback loop that can push the editor downward.

For the qualified active page with a sibling shell titlebar, docked layout leases the titlebar width and its main-titlebar container to the middle pane boundary. Native end controls remain at that pane's right edge. The editor begins at the same header band's top, converting viewport offsets to layout units for zoom, so its resize strip includes the tab row. Unowned native right-panel asides retain their requested width but are capped to the remaining middle content width; hosted Changes remains under its separate adapter. Native layout writes and child replacement are reconciled, and hiding, expanding, suspension or disposal restores leased properties. Unknown header layouts retain the existing below-header fallback.

Qualified browser panels also release fixed/minimum widths on their inner native frame while docked. `NativeBrowserGeometry` tracks the visible browser content viewport's position and size, coalesces notifications to animation frames, and emits the native window resize event only when geometry changes. This invokes Codex's own embedded-surface bounds handler; it does not call a private browser-host bridge, reload pages, or move native nodes. Position-only divider changes are covered even when ResizeObserver reports no size change. Release disconnects observation and makes one final bounds comparison after style restoration. Hidden/inactive pages and the separately owned Changes host are excluded; stable geometry produces no recurring resize notifications.

## Reading and editing source

On legacy hosts, `NativeMiddlePages` qualifies the current chat against the native annotations before installing a pinned Chat/page proxy strip. Native tabs, panels, and menu anchors stay under their original parents. Scoped attribute/style rules hide the nested divider and alternate between the original conversation viewport and an unowned native right panel at full middle width. The separately owned Changes host is excluded from page hiding. Original attributes, header variables, styles and controls are released on disposal, header replacement, unknown main-controller placements, or context mismatch.

The controller recognizes only verified `text-editor:local:` and `artifact:local:` file identities, normalizes the absolute path within the current project, and delegates opening to application wiring. That port uses existing draft/save guards and the authenticated reader, then reports success only for the same generation, project, tab instance and selected file after loading. The action always preserves the original native tab: native dirty state cannot be inferred reliably from mounted DOM. Only the original explicit native close control closes it. No native draft is copied or saved by this action. See [middle pages](middle-pages.md) for controls and compatibility limits.

For the legacy editor (modern readers use the same authenticated read policy but never start editing):

1. `PreviewWorkspaceController` opens or reuses a tab for a relative project path and assigns a tab instance/revision.
2. `PreviewRequestsController` requests the native preview. Larger supported text uses complete transfer metadata and validated chunks instead of accepting a sliced inline response.
3. Each response is checked against the bridge/context generation, preview session, tab identity, and revision before applying it.
4. The native workspace service owns path permissions, file type/sensitive-file policy, file version, and byte limits. UI size constants must agree with that backend.
5. Editing starts only for a complete editable text/empty view with a version. Save sends the full draft plus the expected version. Conflicts and failed saves keep the draft available.

The inline/edit limit is 512 KiB. The complete text-read limit is 10 MiB. The large-file UI defaults to a virtual plain reader; full Markdown rendering is a separate user action. Rendering and highlighting limits must not silently turn an incomplete document into an editable file.

Textarea drafts use normalized LF line endings. Saving restores CRLF when that convention was recorded in the loaded preview metadata; mixed line endings normalize through the source-editing path.

Dirty close/switch actions capture the current workspace, bridge, editor session and target tabs. The deferred action proceeds only if those identities still match after the user's choice and any save. The same path is used by file-tree selection, tab changes, and diff-to-source opening where applicable.

## Session tab retention

`PreviewWorkspaceController` parks document tabs under the current bootstrap authority object and normalized absolute root, in memory only. Same-root chats share documents; native Changes and response-review tabs are partitioned by chat. A destination receives its parked state only after context compatibility and root listing succeed. Unknown roots do not share a cache key. Full reload/shutdown does not persist these snapshots.

Suspension cancels timers and increments tab/session revisions before detaching the viewer. Saved file bodies are released and read again through the qualified destination bridge; an edited file retains its original version baseline and draft for conflict detection. Late preview/save/reconciliation replies retain their existing identity checks. The preview capability carries source selection and scroll state without reaching into the application element from a feature controller.

A same-authority retry records current state before teardown so closed tabs and discarded edits cannot return from an older snapshot. Changed-authority reconnect and explorer disable include parked dirty drafts in their confirmation; unload warnings include them too. Explicit close/save/cancel behavior and project pin storage remain separate. The 64-tab limit refuses another opening rather than silently evicting an existing tab.

The production-composition regression is `scripts/test-editor-session-tabs.mjs`; its `--bundle` option also exercises a sealed renderer. This is isolated browser evidence, not native-app acceptance.

## Persistent native patch reviews

The read-only route is **`explorer.changes.native`**, declared in `resources/bridge-contract.json` and dispatched by the launcher router.

The renderer supplies a cursor, not an arbitrary chat ID. The launcher derives the current authenticated thread/workspace, requests a turn page, then rechecks the active context after awaiting the resolver.

The resolver requests `thread/turns/list` with `limit: 1`, descending order and `itemsView: full`. The Rust projection accepts native completed file-change items, validates identifiers and paths, handles adds/deletes/update hunks and renames, and omits records outside the root. Multiple patches for a file remain sequential patches rather than a reconstructed net file diff. The workspace service's sensitive-file policy filters projected paths again.

The persistent renderer skips in-progress turns. It refreshes after a visible response finishes, on explicit Refresh, and at most once per minute while idle. It looks back through at most 40 pages and caches up to 10 useful reviews; newer refreshes reuse immutable older records. Per-file expansion state is in memory and pruned with retained reviews.

On legacy hosts, recorded and native comparison opening publishes the requested active tab to the editor before reopening its surface. Otherwise a hidden editor still showing conversation state can auto-select its first old file and overwrite the intended diff selection. Hiding explicitly resets fullscreen and persists docked mode without changing saved width, files or draft contents. Accepted chat-tab/Escape transitions follow the same rule; cancelled transitions and temporary suspension/reparenting don't reset layout. The regression fixtures cover reopening comparisons after a fullscreen editor is hidden.

| Bound | Current value |
| --- | --- |
| Cursor length | 4,096 characters |
| Native turn page | At most one turn |
| Initial lookup | At most 40 pages |
| Useful reviews cached in UI | Up to 10 |
| Project files projected per review | Up to 128 |
| Diff content budget per review | 1 MiB |
| Existing App Server message budget | 4 MiB |

These are review budgets, not the source-file size limit. Unavailable or omitted content is explicit. Review records carry message IDs so the renderer hides only fully mapped native chat cards; unmatched/partial cards keep their original behavior. Disposal or read failure restores hidden cards. Undo/Reapply proxies the matching mounted native button.

## The native comparison host

The live files-changed bubble and hover-file buttons retain their original native handlers. The adapter observes the click, lets Codex create/select its own comparison, and focuses the custom `native-diff://<thread>` Changes tab. It doesn't guess a file by basename or reconstruct this viewer from stored patches.

The host verifies active-page and same-thread markers, native tab/controller ownership, the containing right-panel aside, and the native close control. Matching normal/fixed composer portals are accepted only in the known layouts with agreeing chat IDs; conflicting identities remain invalid.

The actual comparison stays under its original native DOM parent. Scoped style leases position it over the editor's native-diff mount target. A hidden geometry probe measures native origin/zoom; ResizeObserver follows the editor surface. Native layout writes that would displace the view are reconciled. No native source is copied and no private React store is accessed.

The verified native outer divider can live in a manual top-layer popover, which intercepts input above ordinary z-index stacking. While hosting, the adapter leases `display:none` on the qualified outer workspace divider/overlay inside the native aside and outside its diff panel. It restores that style with other leases on release; internal diff separators stay native. A six-CSS-pixel gap in the docked mount keeps the editor's own drag strip uncovered. Drag distance is converted from viewport pixels to layout units, and available pane width is measured in layout units too. Fixtures use real pointer drags at 100%, 120% and 175% zoom and check settled widths for oscillation, target alignment and restoration.

Word wrapping is also native-owned. The editor emits an explicit request only while its Changes tab is active. The host verifies preview ownership, active context and target, then invokes the unique enabled `Word wrap` button when its `aria-pressed` state differs. Observing native state updates the editor indicator in either direction without a reciprocal click. Missing, ambiguous or unrecognized controls report unavailable and disable the custom action. Source-file wrap preferences are independent; no forced CSS overrides are applied to native diff rows.

The native tab is hidden while its editor counterpart owns presentation. Other editor tabs and E hide the comparison without destroying its native state. Closing the editor Changes tab forwards to the original native close button. A native full-view comparison returns to split layout to keep chat available. Disposal/context changes restore leased styles and owned markers. Unknown layouts keep their native presentation.

## Opening a diff's current source

`git-diff` views may carry an explicit `openSourcePath` in addition to their display path. Individual eligible native records and Git-history files supply it; combined and deleted native records do not.

The Open file event identifies the current diff tab. Application wiring verifies the sender and active tab, applies existing dirty-switch protection, then asks the workspace controller to open/reuse the ordinary source tab. It uses normal native preview permissions and save behavior. The patch content is never used as an editable file body. Missing source creates the ordinary load error while keeping the recorded diff.

## Source citations

`features/preview/citation-model.ts` owns logical line ranges, CR/LF normalization, bounded quote anchors, root checks and the versioned `codex://code-codex/cite?data=...` payload. `contracts/citations.ts` shares the data shape without importing application elements. Each link carries at most 32 ranges and 64,000 encoded characters; a composed insertion is limited to 96,000 characters. Quotes are limited to 4,096 characters per range. Longer selections explicitly fall back to line-only references. Typed line indexes are shared within a grouped resolution, including the newline-heavy 10 MiB case.

`EditorCitations` maps textarea, literal-source or mounted virtual-row selection to full logical lines. Its right-click popover uses normal buttons and keyboard focus. Rendered document selections offer an explicit source transition rather than pretending rendered positions are source lines. Highlights use the CSS Highlight API for inline source and bounded marks for virtual rows. Unique quotes can relocate; changed/missing or ambiguous quotes never receive a guessed highlight. Refresh, hiding and disposal dismiss popovers and release highlights.

`features/workspace/citations.ts` owns the session-only group and user-initiated link handling. It verifies the event's preview owner/path, active context and project root, then delegates navigation to `PreviewWorkspaceController`. Application wiring reuses dirty-switch protection before opening another source. Group activation publishes the requested first source before revealing a hidden editor. Modern navigation delegates file opening to Codex through NativePanelOwner after workspace/chat and lexical path qualification. Native buffers use Codex's file-access policy; this route does not pass through the OpsWolf workspace reader. The optional saved-file reader and legacy editor still load contents through the authenticated bridge with its sensitive-file and redirected-path restrictions. Equivalent native-host restrictions have not been independently verified. Citation payloads never replace loaded file bodies.

`host/native-surfaces/composer-citations.ts` requires agreeing active-chat annotations and exactly one visible same-chat composer. Textareas use their native setter/input event; contenteditable uses the browser editing command at the end of the existing draft. No submit action or private React store is used. Unknown/ambiguous layouts fail with Copy citation available. This adapter needs real-host verification after relevant native markup changes.

The current insertion is plain Markdown, not a native rich-link chip. Live testing on 2026-10-29 confirmed source selections/groups reach chat and assistant-generated references reopen the cited editor ranges. The composer exposes the encoded payload before sending; sent labels render, while hover tooltips can expose the full URL. A synthetic native rich-paste probe also retained literal Markdown on the inspected host. This isn't proof that every richer integration is impossible, and fixture coverage doesn't establish compact-chip serialization. Keep future work separate from the working route/anchor layer; see [citation status](citations.md).

Queue/highlight state is memory-only. References inserted into a message include absolute paths and bounded quotes, and then follow ordinary chat retention. This feature doesn't add disk snapshots, retention jobs or a new backend route. Moved project roots aren't automatically rewritten; cross-project links are rejected.

## Storage and ownership

`EditorLinks` handles clicks/Enter in rendered Markdown through the existing sanitized `data-markdown-href` metadata; it doesn't restore browser-navigation `href` attributes on preview anchors or change the pinned Markdown package. Pure link policy resolves local paths against the source document and project root, classifies external handoffs and blocks command/script/internal schemes. The application revalidates local requests against the current text tab/context, then uses normal workspace loading and dirty-switch protection. Pending cross-document heading jumps are scoped to that context/path and expire after 30 seconds.

External actions show the actual destination in a modal before using the host's ordinary `_blank` link handler with `noopener noreferrer`. No new native route, shell command or process runner is added. The native host/OS controls browser/app handling; not every URI scheme is supported. Preview sanitization can remove metadata for unsupported protocols, which remain explicitly unavailable. Tooltips and classification perform no network requests.

`LinkPermissions` stores only explicit choices in a versioned local-renderer key: exact HTTP(S) origins and separately named application schemes, capped at 100 entries. No global allow-all flag is used. Shift-click forces review; the modal can revoke one saved permission or reset all choices. Storage failures fail back to asking again. The exported list/revoke/clear operations are available for a future full settings area. Stale file/chat/context or detached-source confirmations cannot launch or grant permission.

| State | Location/lifetime |
| --- | --- |
| Pane width and docked/fullscreen preference | Local renderer storage, `code-codex:editor-pane:v1` |
| OpsWolf word-wrap preference | Local renderer storage, `code-codex:word-wrap:v1` |
| Remembered preview-link choices | Local renderer storage, `code-codex:link-permissions:v1`; explicit origin/protocol choices, until revoked/reset |
| Saved OpsWolf bookmarks and legacy pin ordering | Local renderer storage, `code-codex:pinned-files:v1`; relative paths keyed by normalized root |
| Open unpinned legacy tabs and retained OpsWolf draft | In memory in the running editor session |
| Detached dirty draft handoff | In memory, 10-second TTL with matching chat/bootstrap identity |
| Native review cache and expansion state | In memory; bounded reviews and readers disposed with the feature |
| Pending citation group and active highlights | In memory; queue cleared on chat/project change or disposal; active ranges clear with tabs/context |
| Sent citation paths and bounded quotes | Part of the user's ordinary chat message; no separate extension archive |
| Original patch history | Codex's existing native history, outside a new extension snapshot archive |
| Sidebar startup decision | Document-local Symbol; waits indefinitely for first trusted chat-row click/keyboard activation, then up to 30 seconds for matching activation and native toggle readiness; manual toggles cancel it; repeated injection doesn't duplicate it |
| Build outputs, local test captures and developer probes | Ignored `dist/`, `target/`, `artifacts/`; not public source features |

The fork's normal installation/settings/plugin/log storage follows the inherited application paths. A personal launcher may relocate supported data, but no personal Desktop path is required by this editor source.

The removed snapshot tracker's old retention settings are not current feature policy. See the [cleanup audit](tracker-cleanup.md).

## Compatibility and scope

On the Codex 26.1117 layout, startup and inline explorer placement recognize the default main inside a marked page surface. Its direct holder must belong to the marked workspace beside a single preceding rail. Earlier clip-based layouts keep their existing checks. The layout fixtures check both interpretations. When Home is a navigation popover rather than a current destination, the injector also requires a visible composer owned by the unique main and agreeing frame annotations. Native identity and semantic visibility changes can remount that workspace without sidebar interaction.

The main titlebar can span the inline explorer even when the conversation body starts beside it. The renderer measures that overlap from the conversation edge and insets the title contents. With Code Rain active, the frame, page fill and decorative workspace backing let the underlying animation show through. Run `node scripts/test-page-shell-panels.mjs` after building the renderer to check both behaviors in a synthetic chat.

Wrapped gutters measure row height and line-height in CSS units. Viewport bounding rectangles include ancestor CSS zoom and must not be divided by an unscaled line-height; that creates extra/missing gutter rows. Fixtures compare actual source/gutter line positions at 80%, 120%, 150% and 225% zoom in both editable and read-only source, plus 1080p/4K viewport cases with fractional zoom and device scaling. These synthetic checks don't imply every monitor/font/driver combination has been tested.

Editor disconnect releases native layout reservations, hidden-chat attributes and header controls synchronously. Expensive reader/media cleanup may remain deferred, but a replacement must never capture another editor's leased styles as original native state. A same-element reconnect reapplies its layout; intentional `reparent()` moves preserve the existing editor session.

This is a Windows desktop integration dependent on native markup. Several adapter labels target the inspected English shell. UI changes require checking new/empty chats, normal source tabs, native comparisons, fullscreen, cached inactive pages and current chat identity.

Upstream update/plugin endpoints remain inherited. This documentation pass doesn't change distribution, install policy, or network behavior, and it isn't a new security audit. Existing license and third-party notices remain applicable.
