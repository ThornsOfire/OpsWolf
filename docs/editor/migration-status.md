# Native-panel migration status

Updated December 6, 2026. **OpsWolf 0.1.0-alpha.34** is active locally on Codex 26.1201.5006.0. The owner accepted the current local build for publication after observing tree opening and tab behavior. The detailed live matrix remains incomplete. The hosted CI run and portable artifact are in preparation.

## What changed

Recent Codex layouts added native file tabs and editing. The former OpsWolf editor could compete for the same space, leaving duplicate panes, overlapping controls and incorrect tree reservations. The migration changes ownership rather than continuing to position two editors beside chat.

| Area | Current responsibility |
| --- | --- |
| Main pane | Chat stays visible; file opens target the right panel |
| Right split, tabs, native buffers and saves | Codex owns them and their original handlers |
| Left explorer | OpsWolf reserves its own space and releases it when collapsed. The tree's X is removed. Use the collapse arrow or the OpsWolf menu's Hide/Show File Tree command. |
| Qualified native file panels | Original View source/View preview actions in qualified dual-mode file headers. An editable Source toolbar requests native saves, reports observable autosave and errors, and displays native wrap state. The file surface supports Rain and read-only recovery/comparison views. |
| Qualified native right tab strip | Horizontal scrolling and active-tab reveal, qualified access to native Close all, and explicit opening of saved OpsWolf bookmarks. Codex handles pinning, close confirmation and save prompts. |
| Native Changes | Native layout retained; supported review enhancements stay in place |
| Old editor/session state | Retained for guarded draft recovery; standalone admission requires affirmative legacy host qualification |
| Unknown layouts | Preserve native presentation rather than guessing ownership |

Explicit supported tree, chat, document and citation opens use the native right-panel route. Acceptance of the matching native panel, rather than a dispatch response alone, controls retirement of an old OpsWolf draft. The E button is removed. See [architecture](architecture.md) and the [user guide](README.md).

Alpha.33 exposed the original Search and Source/Preview actions in qualified file headers. The redundant menu trigger is suppressed only once the original controls are usable. Open popups and unsupported or cramped layouts retain native access. The wrap label reports native state. A supported wrap toggle is still pending.

Alpha.34 discovers the right-panel action modules in the installed host's `webview.asar`. The launcher uses legacy `app.asar` when the split archive is absent. File clicks, double-clicks and context-menu Preview keep Codex's native format selection.

## What has been checked

Alpha.34 passed all 81 qualification gates, including 51 fresh runs and 30 verified retained passes, with no waivers. The native suite reported 501 passed, zero failed and 24 inherited ignores. The local receipts are filed under `Reviews/2026-12-06-alpha34`.

After restart, the owner reported that tree opens and tabs work. In the earlier observation, a `.cmd` file was selected, tree loading was still shown, and the file controls were absent. In the later observation, a Markdown file in Source showed **View preview**, **Save now** and **Word wrap on** after loading had cleared. Whether attachment timing, file format or another context change explains the difference remains unproven. No same-file transition or alpha.34 saved-byte round trip was verified.

Earlier migration evidence follows.

The deferred alpha.30 regression run passed 73 gates. Two unchanged UI/native build gates reused the earlier matching build evidence, for 75 passing dispositions. The native suite reported 499 passed, zero failed and 24 inherited ignores. A Rain fixture's own inline-style mutation caused a strict ownership assertion to fail; its setup now uses topology-scoped CSS, preserving every assertion. All 17 checks in that fixture pass. No product change was needed for that correction.

These local checks cover routing, ownership, retained drafts, layouts, readers, native review adapters, Appearance and Rain, among other existing regressions. They do not prove every host behavior or all inactive-owner recovery races. Older experimental packages retain their original test-waiver records; later passing tests do not rewrite sealed history. Hosted CI and clean-install qualification are separate.

Owner observations confirm that native sidebar toggling no longer loses tree reservation, Rain can enable again after the inactive-owner repair, several background changes no longer get stuck, and supported file opacity looks right in alpha.30. These observations are bounded to the tested setup. Native edit persistence across a tab switch was observed; that is not verified save-to-disk/reopen behavior.

Alpha.31 passed 76 qualification gates. A bounded live check confirmed that a tree file opens on the native right while chat remains in main, and one native sidebar cycle preserves separate space. Source fixtures for the new workflow exercise Home remount, native mode/save dispatch, overflowing mixed tabs, native-menu qualification and Rain. The installed host probe observed native autosave reaching disk on one disposable file and surviving mode changes plus close/reopen. That earlier probe leaves failure/conflict paths, current-build save/reopen and native bulk close/cancel behavior as separate checks.

## What remains

The December 1 [pane ownership and cleanup plan](native-pane-ownership-plan.md) addresses reproduced drawer qualification and legacy visibility gaps with the shared owner and safe Hide. The original intermittent trigger remains unverified.

- Complete live first-open, narrow and wide file modes, native save/reopen, mixed file/browser tabs, close confirmation and save/cancel, native pin handling and explicit bookmark opening on the installed build. See the [workflow acceptance matrix](native-editor-workflow-plan.md#acceptance-matrix).
- Verify a supported native Source wrap-off action before offering a toggle. The current Source toolbar reports observed wrap state and preserves native geometry.
- Verify installed previewers in supported read-only paths. Keep historical patches and retained drafts distinct from the live Codex buffer.
- Check Rain across modes at first open. New Tab, Changes and other-theme transparency remain separate.
- Retain valid legacy draft and save protections while auditing old code and fixtures.

Codex updates can change the controls and layout these adapters qualify.

## Delivery and maintenance

Use the [testing guide](testing.md), [publication OPSEC review](publication-opsec.md) and [portable guide](portable.md). The local OpsFlow skill routes agents through existing procedures; it is not a runtime feature, installed CI system or dependency for contributors. Sensitive-data review precedes publication. A new source push, hosted run and portable artifact each need their own identity and result.

Historical standalone-editor controls and screenshots remain useful for older builds. They must be labelled as legacy, not advertised as current native behavior. The current [limitations](known-issues.md) and this status page take precedence over historical migration plans.
