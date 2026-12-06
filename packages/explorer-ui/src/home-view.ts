import { activePageElements, annotationConsensusThreadId, COMPOSER_THREAD_SELECTOR, MAIN_SURFACE_SELECTOR } from "./adapters/codex-26.715";
import { qualifiedEditorWorkspace } from "./adapters/editor-workspace";
import { isNativeLoginView } from "./native-login";

function visibleWorkspaceElement(element: HTMLElement): boolean {
  return !element.closest('[hidden],[inert],[aria-hidden="true"]') &&
    !!element.getClientRects().length && getComputedStyle(element).visibility === "visible";
}

/** Native destination IDs and selection state are independent of UI language.
 * Older Codex shells have no feature rail; keep their existing behavior. */
export function isHomeWorkspaceView(root: ParentNode = document): boolean {
  if (isNativeLoginView(root)) return false;
  const homes = activePageElements(root,
    '[data-app-navigation-rail] [data-sidebar-destination="builtin:home"]');
  if (!homes.length) return (activePageElements(root, 'aside.app-shell-left-panel').length > 0 &&
    activePageElements(root, '[data-app-shell-sidebar-trigger]').length > 0) ||
    !!root.querySelector('[data-code-codex-mount]');
  if (homes.length !== 1 || !activePageElements(root, "[data-app-shell-sidebar-trigger]").length) return false;
  if (homes[0]?.getAttribute("aria-current") === "page") return true;
  // Newer Home buttons open a navigation popover instead of marking the
  // current destination. Qualify the actual conversation workspace, not the
  // popover's expanded state or a globally matching conversation annotation.
  if (homes[0]?.hasAttribute("aria-current") || activePageElements(root,
    '[data-app-navigation-rail] [data-sidebar-destination][aria-current="page"]').length) return false;
  const mains = activePageElements<HTMLElement>(root, MAIN_SURFACE_SELECTOR)
    .filter(visibleWorkspaceElement);
  const main = mains.length === 1 ? mains[0] : undefined;
  const frame = main?.closest<HTMLElement>('[data-app-shell-shared-local-frame]');
  if (!main || !frame || !qualifiedEditorWorkspace(main, root) ||
      activePageElements(frame, MAIN_SURFACE_SELECTOR).length !== 1) return false;

  const composers = activePageElements<HTMLElement>(main, COMPOSER_THREAD_SELECTOR)
    .filter(visibleWorkspaceElement);
  const threadId = annotationConsensusThreadId(frame, true);
  return !!threadId && composers.length === 1 &&
    composers[0]!.getAttribute("data-above-composer-conversation-id") === threadId;
}
