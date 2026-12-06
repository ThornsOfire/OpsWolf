# Current limitations and pending work

Updated December 6, 2026. **OpsWolf 0.1.0-alpha.34** is active locally. The owner accepted the current local build for publication after observing tree opening and tab behavior. Detailed live checks, hosted CI and the portable artifact remain pending. See [migration status and evidence limits](migration-status.md).

## Current migration gaps

| Area | Current status |
| --- | --- |
| Native modes and saving | Qualified dual-mode headers show the original Source/Preview action. The editable Source toolbar shows native autosave status and offers **Save now**. Confirm persistence by checking saved bytes and reopening. That round trip and failure/conflict checks remain pending on alpha.34. |
| First-open file controls | File controls were initially absent with a `.cmd` tab selected while the tree showed loading. They were visible later on a Markdown Source tab after loading had cleared. A same-file observation is still needed to distinguish attachment timing from format or context. |
| Native Source wrap | The Source toolbar reports observed native wrap state. A supported control for changing native Source wrap has yet to be verified. Native Changes keeps its own setting. |
| Native tab closing | **Close all** delegates to Codex where the original menu is recognized. Codex handles pins, confirmation and save prompts. Other layouts retain native controls. Live mixed, pinned and dirty-tab bulk-close checks remain pending. |
| Native pins and saved bookmarks | Use **Pin to sidebar** in Codex's tab context menu. **Saved bookmarks** opens older OpsWolf paths on request. New Tab → Files has no OpsWolf bookmark list. |
| Read-only auxiliary views | Alpha.34 keeps the bounded reader for historical comparisons and retained draft recovery. Everyday file Preview uses Codex's own view where supported. |
| BUG-034: Rain transparency | Owner accepts supported file opacity in alpha.30. New Tab and Changes remain opaque; other themes are deferred. |
| BUG-036: tree/sidebar ownership | Alpha.27 owner check confirms sidebar toggling no longer loses reservation. Broader browser/toolbar/layout coverage remains bounded. |
| BUG-017: retained appearance owner | Alpha.28 recovery and modern service discovery enabled Rain again in owner testing. Disable an active background before enabling another. Exact previous native preference restoration and all race combinations remain unverified. |
| BUG-038: intermittent standalone pane | Working source shares native ownership across drawer/routing/rendering and blocks unknown standalone admission. The original live trigger and full current-build acceptance remain unverified; see the [stabilization plan](native-pane-ownership-plan.md). |
| Cleanup | Retained legacy code/tests require caller and behavior review before removal. The documentation pass does not certify all obsolete paths removed. |

## Earlier reports and retained limits

The following entries retain earlier evidence. Their version-specific results do not replace the current migration status. Mixed line-ending/edit-size restrictions below belong to the OpsWolf reader/legacy editor, not a universal contract for Codex's editor.

Mixed CRLF/LF text remains read-only under the OpsWolf reader and legacy editor policy. Normalize line endings consistently and reopen to edit; the warning does not bypass that protection. Editing above 512 KiB and unverified versions retain their existing restrictions.

| Item | Observed behavior / status |
| --- | --- |
| BUG-017: host appearance discovery | Historical alpha.3 acceptance on Codex package 26.1027.3384.0: guarded export inspection and intrinsic RPC invocation. All 33 combined commands pass, including 48 focused and 9 whole-explorer recovery cases. Owner confirms startup, Enable/Disable, retained saved settings and previous-theme restoration. A later restart check remains a follow-up. Alpha.2 is preserved failed evidence; renderer blend performance and blend-option persistence remain separate. |
| BUG-001: activity expansion | The source includes a current-composer detection repair, but the originally reported native layout still needs live confirmation. Following and scroll-to-pause work separately. |
| BUG-009: native header spacing | Repaired from dev.8 and owner-accepted in the tested dev.9 layouts: tabs/Hide/Show, hosted Changes, resizing and zoom. 81 focused checks pass. Unknown future layouts and untested RTL remain compatibility limits. |
| BUG-015: product menu alignment | Repaired from dev.8 and owner-accepted: the wolf sits beside the name. 45 menu checks pass. |
| BUG-011: Rain blending | After the alpha.15 worker handoff, the owner reports no more frame drops and smooth heavy blending, including changing all sliders. Controls also pass owner checks. This is visual acceptance for that setup, not measured FPS or universal GPU/monitor coverage. |
| BUG-004: empty editor backing | The reviewed Rain placeholder repair is included in the activated dev.6 baseline. Robbie reports editor transparency works with Code Rain; broader theme coverage remains separate. |
| BUG-012: cross-theme editor transparency | Robbie reports transparency works with Code Rain but not other themes. Exact theme names/states and cause remain unconfirmed; recorded only, no fix claimed. |
| Citation presentation | Core source citations work; the composer and hover tooltip can still expose the long encoded URL. Compact chips are future work. |
| Native compatibility | Adapters qualify known public layouts and English controls. Unknown layouts retain native presentation; future host versions and physical display configurations are not universally certified. |

Rain's steady-deadline change targets smoothness, not lower GPU usage. It keeps the 30 FPS and pixel/glyph limits; reaching the intended cadence can draw more frames. Fullscreen, zoom, focus/pause, native comparison controls and document readability need checks on the actual host. [Rain integration](code-rain-integration.md) separates current results from historical fixtures.

The active-background settings button is implemented at the top of the explorer (F26). Active Rain opens directly; other supported backgrounds use their Preview Market card. Unknown or ambiguous selections offer browsing instead. Preview Market remains the install/enable route. Broader tab transfers, context usage, advanced editing and platform identity remain scoped future work in [development](development.md); they are not implicitly enabled by a roadmap entry.

The corrected Open GitHub Repository destination is included from dev.6, and the visible OpsWolf menu/settings/footer rebrand is included in owner-used dev.7. Dev.8 contains the qualified header/menu alignment follow-up; each distinct source build requires its own reviewed handoff.

Keep reports reproducible: include host/fork/plugin versions, exact steps, expected/actual behavior, display scale/zoom and a synthetic example. Avoid posting client documents, chat exports, keys or personal profile files.
