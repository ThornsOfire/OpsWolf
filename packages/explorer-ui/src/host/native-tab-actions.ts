const frameSelector = '[data-app-shell-shared-local-frame]';
const stripSelector = '[data-app-shell-tab-strip-controller="right"]';
const tabSelector = '[data-app-shell-tab-controller="right"][data-tab-id]';
const unavailable = '[hidden],[inert],[aria-hidden="true"],[data-code-codex-owned],[data-app-shell-active-page="false"]';
const pending = new WeakSet<HTMLElement>();

function visible(node: HTMLElement): boolean {
  return node.isConnected && !node.closest(unavailable) && !!node.getClientRects().length &&
    getComputedStyle(node).visibility === 'visible';
}

function only<T>(values: T[]): T | undefined {
  return values.length === 1 ? values[0] : undefined;
}

function selectedTrigger(frame: HTMLElement) {
  if (!frame.matches(frameSelector) || !visible(frame)) return;
  const strip = only([...frame.querySelectorAll<HTMLElement>(stripSelector)].filter(node =>
    node.closest(frameSelector) === frame && !!node.closest('header[data-app-shell-titlebar]') && visible(node)));
  if (!strip) return;
  const selected = only([...strip.querySelectorAll<HTMLButtonElement>('button[role="tab"][aria-selected="true"]')].filter(visible));
  const tab = selected?.closest<HTMLElement>(tabSelector);
  if (!selected || !tab || !visible(tab) || tab.closest(stripSelector) !== strip) return;
  const trigger = only([...tab.querySelectorAll<HTMLElement>('div[data-tab-id][aria-expanded]')].filter(node =>
    node.dataset.tabId === tab.dataset.tabId && node.contains(selected) && visible(node)));
  if (trigger) return {strip, tab, selected, trigger};
}

function popups(document: Document): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[role="menu"],[role="dialog"]')].filter(visible);
}

export function canRequestNativeCloseAll(frame: HTMLElement): boolean {
  const target = selectedTrigger(frame);
  return !!target && !pending.has(frame) && target.trigger.getAttribute('aria-expanded') === 'false' &&
    !popups(frame.ownerDocument).length;
}

/** Shortcut text (e.g. CloseW) is rendered inside the item in this native menu. */
function matchesItem(item: HTMLElement, name: string): boolean {
  const shortcut = item.getAttribute('aria-keyshortcuts');
  const label = (item.ariaLabel || item.textContent || '').trim();
  return label === name || (!!shortcut && label === name + shortcut);
}

function closeAction(menu: HTMLElement): HTMLElement | undefined {
  const items = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')].filter(node =>
    visible(node) && node.closest('[role="menu"]') === menu);
  if (!only(items.filter(node => matchesItem(node,'Close'))) ||
      !only(items.filter(node => matchesItem(node,'Pin to sidebar') || matchesItem(node,'Unpin from sidebar')))) return;
  return only(items.filter(node => matchesItem(node,'Close all tabs')));
}

/** Requests the native confirmation. Its result and any subsequent saves belong to Codex. */
export async function requestNativeCloseAll(frame: HTMLElement, current: () => boolean): Promise<boolean> {
  if (!current() || !canRequestNativeCloseAll(frame)) return false;
  const target = selectedTrigger(frame);
  if (!target) return false;
  const {strip,tab,selected,trigger} = target;
  const id = tab.dataset.tabId;
  const document = frame.ownerDocument;
  const existing = new Set(document.querySelectorAll('[role="menu"]'));
  let retired = false;
  const nodes = [frame,strip,tab,trigger,selected];
  const changed = (records: MutationRecord[]) => {
    if (records.some(record => record.type === 'childList'
      ? [...record.removedNodes].some(removed => nodes.some(node => removed.contains(node)))
      : nodes.includes(record.target as HTMLElement))) retired = true;
  };
  const observer = new MutationObserver(changed);
  observer.observe(document.body, {subtree:true, childList:true, attributes:true,
    attributeFilter:['data-tab-id','aria-selected','data-app-shell-tab-controller','data-app-shell-tab-strip-controller','data-app-shell-shared-local-frame']});
  const valid = () => {
    changed(observer.takeRecords());
    if (retired || !current() || tab.dataset.tabId !== id) return false;
    const latest = selectedTrigger(frame);
    return latest?.trigger === trigger && latest.selected === selected && latest.tab === tab && latest.strip === strip;
  };
  const newMenu = () => {
    if (!valid() || trigger.getAttribute('aria-expanded') !== 'true' ||
        (trigger.hasAttribute('data-state') && trigger.dataset.state !== 'open')) return;
    const expanded = [...document.querySelectorAll<HTMLElement>(
      '[data-app-shell-tab-controller] div[data-tab-id][aria-expanded="true"]')].filter(visible);
    if (only(expanded) !== trigger) return;
    const menu = only(popups(document));
    if (menu?.getAttribute('role') === 'menu' && !existing.has(menu)) return menu;
  };
  let ownedMenu: HTMLElement | undefined;
  let requested = false;
  pending.add(frame);
  try {
    if (!valid()) return false;
    const box = trigger.getBoundingClientRect();
    const event = new MouseEvent('contextmenu',{bubbles:true, cancelable:true, composed:true, button:2,
      clientX:box.left + box.width / 2, clientY:box.top + box.height / 2});
    trigger.dispatchEvent(event);
    const end = performance.now() + 720;
    do {
      if (!valid()) return false;
      const visiblePopups = popups(document);
      if (visiblePopups.length > 1 || visiblePopups.some(popup => popup.getAttribute('role') === 'dialog')) return false;
      const menu = newMenu();
      const action = menu && closeAction(menu);
      if (menu && action) {
        ownedMenu = menu;
        if (action.getAttribute('aria-disabled') === 'true' || action.hasAttribute('disabled') ||
            action.hasAttribute('data-disabled') || newMenu() !== menu || closeAction(menu) !== action) return false;
        requested = true;
        action.click();
        return true;
      }
      await new Promise(resolve => setTimeout(resolve,24));
    } while (performance.now() < end);
    return false;
  } finally {
    if (!requested && ownedMenu && ownedMenu === newMenu() && ownedMenu.contains(document.activeElement)) {
      trigger.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true,composed:true}));
    }
    observer.disconnect();
    pending.delete(frame);
  }
}
