import {activePageElements, annotationConsensusThreadId, MAIN_SURFACE_SELECTOR} from '../adapters/codex-26.715';
import {qualifiedEditorWorkspace} from '../adapters/editor-workspace';
import type {ExplorerContext} from '../contracts/bridge';
import {citationRelativePath} from '../features/preview/citation-model';

type NativeFileContext = Pick<ExplorerContext, 'rootPath' | 'threadId'>;
const tabSelector = '[data-app-shell-tab-controller="right"][data-tab-id]';
const panelSelector = '[role="tabpanel"][data-app-shell-tab-panel-controller="right"][data-tab-id]';
const localFileId = /^(file|text-editor|artifact):local:(.+)$/;
const sharedFrame = '[data-app-shell-shared-local-frame]';
const unavailable = '[data-app-shell-active-page="false"],[hidden],[inert],[aria-hidden="true"]';

function frameInWorkspace(workspace: Element, main: Element): HTMLElement | undefined {
  const frames = [...(workspace.matches(sharedFrame) ? [workspace] : []),
    ...activePageElements(workspace, sharedFrame)].filter(candidate => !candidate.closest(unavailable));
  const frame = frames.length === 1 ? frames[0] : undefined;
  return frame instanceof HTMLElement && frame.contains(main) ? frame : undefined;
}

/** The docked tree is a sibling of the native workspace, not its descendant.
 * A body drawer can instead use the exact main supplied by composition.
 * Never discover a fallback frame by searching the document by chat ID. */
export function qualifiedNativeFileFrame(host: HTMLElement, context: NativeFileContext | undefined, main?: HTMLElement): HTMLElement | undefined {
  if (!host.isConnected || !context?.rootPath || host.closest('[data-app-shell-active-page="false"]')) return;
  const document = host.ownerDocument;
  if (main) {
    if (main.ownerDocument !== document || !main.isConnected || main.closest(unavailable) ||
      !main.getClientRects().length || getComputedStyle(main).visibility !== 'visible') return;
    const mains = activePageElements(document, MAIN_SURFACE_SELECTOR);
    if (mains.length !== 1 || mains[0] !== main) return;
  }
  let frame = host.closest<HTMLElement>(sharedFrame) ?? undefined;
  if (!frame) {
    if (main && host.parentElement === document.body && host.matches('[data-code-codex-owned="true"][data-placement="drawer"]')) {
      const placement = qualifiedEditorWorkspace(main, document);
      if (placement) frame = frameInWorkspace(placement.workspace, main);
    } else {
      if (!host.matches('[data-code-codex-owned="true"][data-placement="inline"][data-mount-strategy="known:workspace-row"]')) return;
      const workspace = host.nextElementSibling;
      if (!(workspace instanceof HTMLElement)) return;
      const mains = activePageElements(workspace, MAIN_SURFACE_SELECTOR);
      const siblingMain = mains.length === 1 ? mains[0] : undefined;
      if (!siblingMain || (main && main !== siblingMain)) return;
      const placement = qualifiedEditorWorkspace(siblingMain, document);
      if (!placement || placement.row !== host.parentElement || placement.workspace !== workspace) return;
      frame = frameInWorkspace(workspace, siblingMain);
    }
  }
  if (!frame || (main && !frame.contains(main)) || frame.closest(unavailable) || activePageElements(frame, sharedFrame).length ||
      annotationConsensusThreadId(frame, true) !== context.threadId) return;
  return frame;
}

function rendered(element: HTMLElement): boolean {
  return !element.closest('[inert],[hidden],[aria-hidden="true"],[data-app-shell-active-page="false"],[data-code-codex-owned]') &&
    element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
}

/** Resolve each time: native tab nodes may be replaced independently of the file. */
export function existingNativeFileTab(host: HTMLElement, context: NativeFileContext | undefined, relativePath: string, main?: HTMLElement): HTMLButtonElement | undefined {
  const frame = qualifiedNativeFileFrame(host, context, main);
  if (!frame || !context) return;
  return fileButton(frame, context, relativePath);
}

function fileButton(frame: HTMLElement, context: NativeFileContext, relativePath: string): HTMLButtonElement | undefined {
  if (!relativePath || /^(?:[\\/]|[a-z]:)/i.test(relativePath)) return;
  const path = citationRelativePath(context.rootPath.replace(/[\\/]+$/, '') + '/' + relativePath, context.rootPath);
  if (!path) return;
  const windows = /^\/?[a-z]:[\\/]/i.test(context.rootPath);
  const samePath = (candidate: string) => windows ? candidate.toLowerCase() === path.toLowerCase() : candidate === path;
  const matches = activePageElements<HTMLElement>(frame, tabSelector)
    .filter(tab => {
      if (!tab.closest('header[data-app-shell-titlebar]') || !rendered(tab)) return false;
      const match = localFileId.exec(tab.dataset.tabId!);
      const candidate = match && citationRelativePath(match[2]!, context.rootPath);
      return !!candidate && samePath(candidate);
    });
  if (matches.length !== 1) return;
  const buttons = [...matches[0]!.querySelectorAll<HTMLButtonElement>('button:not([data-app-shell-tab-close-button])')]
    .filter(button => !button.disabled && rendered(button));
  return buttons.length === 1 ? buttons[0] : undefined;
}

/** A click can switch the tab before Codex mounts its panel. Never pair a
 * newly selected button with the previous file's buffer. */
export function selectedNativeFileTab(host: HTMLElement, context: NativeFileContext | undefined, requestedPath?: string, main?: HTMLElement) {
  const frame = qualifiedNativeFileFrame(host, context, main);
  if (!frame || !context) return;
  const selected = activePageElements<HTMLElement>(frame, tabSelector).filter(tab => rendered(tab) &&
    (tab.matches('[aria-selected="true"]') || tab.querySelector('button[aria-selected="true"]')));
  if (selected.length !== 1) return;
  const tab = selected[0]!;
  const id = tab.dataset.tabId!;
  const match = localFileId.exec(id);
  if (!match) return;
  const path = citationRelativePath(match[2]!, context.rootPath);
  if (!path) return;
  const button = fileButton(frame, context, requestedPath ?? path);
  if (!button || button.closest(tabSelector) !== tab) return;
  const panels = activePageElements<HTMLElement>(frame, panelSelector).filter(rendered);
  const panel = panels.length === 1 && panels[0]!.dataset.tabId === id ? panels[0] : undefined;
  return {kind: match[1]!, path, button, panel};
}

/** Select only an existing native tab, without creating, closing or moving it. */
export function selectExistingNativeFileTab(host: HTMLElement, context: NativeFileContext | undefined, relativePath: string, main?: HTMLElement): boolean {
  const button = existingNativeFileTab(host, context, relativePath, main);
  if (!button) return false;
  button.click();
  return true;
}
