export interface NativeFileMode {
  mode: 'source' | 'preview' | 'unknown';
  editable: boolean;
  canToggle: boolean;
  saving: boolean;
  error: string | undefined;
  sourceField?: HTMLElement;
  nativeToggle?: HTMLButtonElement;
}

const unavailable = '[hidden],[inert],[aria-hidden="true"],[data-app-shell-active-page="false"],[data-code-codex-owned]';
const headerSelector = '[class~="@container/file-header"]';
const markdown = /\.(?:md|markdown|mdown|mdx|mkd)$/i;
const busyPanels = new WeakSet<HTMLElement>();
const popups = '[role="dialog"],[role="menu"]';

function visible(element: HTMLElement): boolean {
  return element.isConnected && !element.closest(unavailable) &&
    !!element.getClientRects().length && getComputedStyle(element).visibility === 'visible';
}

function unique<T>(items: T[]): T | undefined {
  return items.length === 1 ? items[0] : undefined;
}

function localPath(panel: HTMLElement): string | undefined {
  if (!panel.matches('[role="tabpanel"][data-app-shell-tab-panel-controller="right"]') || !visible(panel)) return;
  return /^(?:file|text-editor):local:(.+)$/.exec(panel.dataset.tabId ?? '')?.[1];
}

function pathKey(path: string): string {
  return /^\/?[a-z]:[\\/]/i.test(path) ? path.replace(/^\//, '').replaceAll('\\', '/').toLowerCase() : path;
}

function nativeHeader(panel: HTMLElement): HTMLElement | undefined {
  return unique([...panel.querySelectorAll<HTMLElement>(headerSelector)].filter(visible));
}

function label(button: HTMLElement): string {
  return (button.ariaLabel || button.title || button.textContent || '').trim();
}

function controls(root: HTMLElement, names: string[]): HTMLButtonElement[] {
  return [...root.querySelectorAll('button')].filter(button => visible(button) &&
    !button.closest('[contenteditable="true"],[data-pierre-editor-surface]') && names.includes(label(button)));
}

function triggerFor(header: HTMLElement): HTMLButtonElement | undefined {
  return unique(controls(header, ['File controls']).filter(button => button.getAttribute('aria-haspopup') === 'dialog'));
}

function linkedDialog(trigger?: HTMLButtonElement): HTMLElement | undefined {
  const id = trigger?.getAttribute('aria-controls');
  if (!id || trigger?.getAttribute('aria-expanded') !== 'true') return;
  const dialog = unique([...trigger.ownerDocument.querySelectorAll<HTMLElement>('#' + CSS.escape(id))]);
  if (dialog?.matches('[role="dialog"][aria-label="File controls"]') && visible(dialog)) return dialog;
}

function usable(button: HTMLButtonElement): boolean {
  return !button.disabled && button.getAttribute('aria-disabled') !== 'true';
}

/** Caller supplies the currently selected native panel. No local mode or buffer mirrors. */
export function inspectNativeFileMode(panel: HTMLElement): NativeFileMode {
  const state: NativeFileMode = {mode:'unknown', editable:false, canToggle:false, saving:false, error:undefined};
  const path = localPath(panel);
  const header = path && nativeHeader(panel);
  if (!path || !header) return state;
  const names = ['View source', 'View preview'];
  const trigger = triggerFor(header);
  const dialog = linkedDialog(trigger);
  const inline = controls(header, names);
  const actions = [...inline, ...(dialog ? controls(dialog, names) : [])];
  const action = unique(actions);
  if (actions.length > 1 || controls(header, ['Side by side','Hide changes']).length ||
      (dialog && controls(dialog, ['Side by side']).length)) return state;

  const sourceSurfaces = [...panel.querySelectorAll<HTMLElement>('[data-pierre-editor-surface]')].filter(visible);
  const viewers = sourceSurfaces.flatMap(surface => [...surface.querySelectorAll<HTMLElement>('diffs-container')].filter(visible));
  const fields = viewers.flatMap(viewer => [...(viewer.shadowRoot?.querySelectorAll<HTMLElement>(
    '[data-content][role="textbox"][contenteditable="true"]:not([aria-readonly="true"]):not([aria-disabled="true"])') ?? [])].filter(visible));
  const field = unique(fields);
  const source = sourceSurfaces.length === 1 && viewers.length === 1 && field &&
    pathKey(field.ariaLabel ?? '') === pathKey(path) ? field : undefined;
  const previewSelector = markdown.test(path)
    ? '.cm-scroller > .cm-content[role="textbox"][aria-multiline="true"][aria-placeholder="Write in Markdown…"]'
    : /\.csv$/i.test(path) ? '[data-testid="popcorn-editor-surface"][data-popcorn-pinch-surface]' : undefined;
  const preview = previewSelector && !!unique([...panel.querySelectorAll<HTMLElement>(previewSelector)].filter(visible));
  if (sourceSurfaces.length > 1 || (sourceSurfaces.length && preview)) return state;
  const fromAction = action && (label(action) === 'View source' ? 'preview' : 'source');
  // A LaTeX split can include a genuine source field alongside another viewer.
  if (/\.(?:tex|xtx)$/i.test(path) && !fromAction) return state;
  if (source && fromAction === 'preview' || preview && fromAction === 'source') return state;
  state.mode = fromAction ?? (source ? 'source' : preview ? 'preview' : 'unknown');
  if (source && state.mode === 'source') {
    state.sourceField = source;
    state.editable = true;
    // Native save notifications live in a floating status group outside the source field.
    const status = [...panel.querySelectorAll<HTMLElement>(
      'div.absolute.right-4.bottom-4.z-10.flex.items-center.gap-1 .flex.gap-px > div.flex.items-center.gap-1.px-2.text-xs.leading-none')]
      .filter(node => visible(node) && !node.closest('[contenteditable="true"]'));
    state.saving = status.some(node => node.classList.contains('text-codex-description') && node.textContent?.trim() === 'Saving…');
    if (status.some(node => node.classList.contains('text-danger') && node.textContent?.trim() === 'Save failed')) state.error = 'Save failed';
  }
  if (inline.length === 1 && action) state.nativeToggle = action;
  state.canToggle = state.mode !== 'unknown' && (action ? usable(action) :
    !!trigger && usable(trigger) && (markdown.test(path) || /\.csv$/i.test(path)));
  return state;
}

async function waitFor<T>(read: () => T | undefined, current: () => boolean, timeout: number): Promise<T | undefined> {
  const end = performance.now() + timeout;
  do {
    if (!current()) return;
    const value = read();
    if (value !== undefined) return value;
    await new Promise(resolve => setTimeout(resolve, 24));
  } while (performance.now() < end);
}

/** One user gesture, one original native mode action. Only report an observed switch. */
export async function toggleNativeFileMode(panel: HTMLElement, current: () => boolean): Promise<boolean> {
  const id = panel.dataset.tabId;
  if (!current() || !localPath(panel) || busyPanels.has(panel)) return false;
  const before = inspectNativeFileMode(panel);
  if (!before.canToggle) return false;
  const frame = panel.closest('[data-app-shell-shared-local-frame]');
  const tab = frame && unique([...frame.querySelectorAll<HTMLElement>('[data-app-shell-tab-controller="right"][data-tab-id]')]
    .filter(node => node.dataset.tabId === id && visible(node) && node.closest('[data-app-shell-shared-local-frame]') === frame));
  const selected = tab && [tab, ...tab.querySelectorAll<HTMLButtonElement>('button[aria-selected]')]
    .filter(node => node.getAttribute('aria-selected') === 'true' && visible(node));
  if (!selected?.length) return false;

  // A tab can leave and return between polls. Remember removals and identity changes for
  // this one gesture, allowing the editor body and its contents to remount during a switch.
  const owners = new Set<Node>();
  for (const start of [panel, ...selected]) {
    for (let node: Node | null = start; node; node = node.parentNode) owners.add(node);
  }
  const header = nativeHeader(panel);
  const origin = before.nativeToggle ?? (header && triggerFor(header));
  if (!origin) return false;
  const controlsBeforeSwitch = new Set<Node>();
  for (let node: Node | null = origin; node && node !== panel; node = node.parentNode) controlsBeforeSwitch.add(node);
  let dispatched = false;
  let retired = false;
  const inspect = (records: MutationRecord[]) => {
    if (records.some(record => record.type === 'childList'
      ? [...record.removedNodes].some(node => owners.has(node) || !dispatched && controlsBeforeSwitch.has(node))
      : owners.has(record.target) && record.target instanceof Element &&
        record.target.getAttribute(record.attributeName!) !== record.oldValue)) retired = true;
  };
  const lifetime = new MutationObserver(inspect);
  lifetime.observe(panel.ownerDocument.documentElement,{subtree:true,childList:true,attributes:true,attributeOldValue:true,
    attributeFilter:['data-app-shell-shared-local-frame','data-app-shell-active-page','data-app-shell-tab-controller',
      'data-app-shell-tab-panel-controller','data-tab-id','aria-selected']});
  const valid = () => {
    inspect(lifetime.takeRecords());
    return !retired && current() && panel.dataset.tabId === id && !!localPath(panel);
  };
  const next = before.mode === 'source' ? 'preview' : 'source';
  const expected = next === 'source' ? 'View source' : 'View preview';
  let opened: HTMLElement | undefined;
  let trigger: HTMLButtonElement | undefined;
  busyPanels.add(panel);
  try {
    let action = before.nativeToggle;
    if (!action) {
      const header = nativeHeader(panel);
      trigger = header && triggerFor(header);
      if (!trigger || !usable(trigger)) return false;
      let dialog = linkedDialog(trigger);
      if (!dialog) {
        if (trigger.getAttribute('aria-expanded') !== 'false' ||
          [...panel.ownerDocument.querySelectorAll<HTMLElement>(popups)].some(visible)) return false;
        trigger.click();
        opened = await waitFor(() => linkedDialog(trigger), valid, 600);
        dialog = opened;
      }
      if (!dialog || !valid() || !header?.contains(trigger) || linkedDialog(trigger) !== dialog) return false;
      action = unique(controls(dialog, ['View source','View preview']));
    }
    if (!action || !valid() || !visible(action) || !usable(action) || label(action) !== expected) return false;
    dispatched = true;
    action.click();
    return !!await waitFor(() => inspectNativeFileMode(panel).mode === next ? true : undefined, valid, 1800);
  } finally {
    if (opened && valid() && trigger && nativeHeader(panel)?.contains(trigger) && linkedDialog(trigger) === opened) trigger.click();
    lifetime.disconnect();
    busyPanels.delete(panel);
  }
}

/** Accepted key dispatch only. Native autosave and host persistence remain authoritative. */
export function requestNativeFileSave(panel: HTMLElement, current: () => boolean): boolean {
  if (!current() || [...panel.ownerDocument.querySelectorAll<HTMLElement>(popups)].some(visible)) return false;
  const id = panel.dataset.tabId;
  const state = inspectNativeFileMode(panel);
  const field = state.sourceField;
  if (!field || state.saving || !current()) return false;
  field.focus({preventScroll:true});
  const root = field.getRootNode();
  const focused = inspectNativeFileMode(panel);
  if (!(root instanceof ShadowRoot) || root.activeElement !== field || !current() ||
      panel.dataset.tabId !== id || focused.sourceField !== field || focused.saving) return false;
  const mac = /Mac/i.test(navigator.platform);
  const event = new KeyboardEvent('keydown', {key:'s', code:'KeyS', ctrlKey:!mac, metaKey:mac,
    bubbles:true, composed:true, cancelable:true});
  return !field.dispatchEvent(event);
}
