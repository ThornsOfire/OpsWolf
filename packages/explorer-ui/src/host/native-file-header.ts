// In the compact file header the native observer mounts the inline controls only
// after this particular group's content box has positive width and height.
const wide = '[@container_file-header_(min-width:625px)]:flex';
const compact = '[@container_file-header_(min-width:625px)]:hidden';
const marker = 'data-opswolf-inline-file-controls';
const unavailable = '[hidden],[inert],[aria-hidden="true"],[data-app-shell-active-page="false"],[data-code-codex-owned]';
const item = '[data-viewer-header-item]';
const styleText = `
  [${marker}] > [class~="${wide}"] { display:flex!important;min-inline-size:1px;min-block-size:1px }
  [${marker}$="ready"] > button[class~="${compact}"] { display:none!important }
  .flex:has(> [${marker}^="wrap-"]) { flex-wrap:wrap!important;max-inline-size:100% }
`;
function visible(node: HTMLElement): boolean {
  return node.isConnected && !node.closest(unavailable) && !!node.getClientRects().length && getComputedStyle(node).visibility === 'visible';
}
function hit(node: HTMLElement, header: HTMLElement): boolean {
  if (!visible(node)) return false;
  const b = node.getBoundingClientRect(), h = header.getBoundingClientRect();
  if (!b.width || !b.height || b.left < h.left - 1 || b.right > h.right + 1 || b.top < h.top - 1 || b.bottom > h.bottom + 1) return false;
  return node.contains(node.ownerDocument.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2));
}
function label(node: HTMLElement): string {
  return (node.ariaLabel || node.title || node.textContent || '').trim();
}

interface Lease {
  id: string;
  container: HTMLElement;
  group: HTMLElement;
  trigger: HTMLButtonElement;
  parent: HTMLElement;
  style: HTMLStyleElement;
  kept: HTMLElement[];
  phase: string;
  deadline: number;
}

/** Scope this adapter to the fixed header of the caller's selected local file. */
export class NativeFileHeader {
  private lease?: Lease;
  private blocked: {group: HTMLElement; width: number; id: string} | undefined;
  private observer: ResizeObserver;
  private timeout = 0;
  private disposed = false;
  constructor(private readonly header: HTMLElement, private readonly changed: () => void) {
    this.observer = new ResizeObserver(changed);
    this.observer.observe(header);
    header.addEventListener('focusout', changed);
  }
  get promoting(): boolean {return !!this.lease;}

  refresh(): void {
    if (this.disposed) return;
    const panel = this.header.closest<HTMLElement>('[role="tabpanel"][data-app-shell-tab-panel-controller="right"]');
    const id = panel?.dataset.tabId ?? '';
    const selector = '[class~="@container/file-header"]';
    const containers = this.header.matches(selector) ? [this.header] : [...this.header.querySelectorAll<HTMLElement>(selector)];
    const container = containers.length === 1 ? containers[0] : undefined;
    const groups = container?.querySelectorAll<HTMLElement>('div[class~="'+wide+'"]');
    const group = groups?.length === 1 ? groups[0] : undefined;
    const parent = group?.parentElement;
    const triggers = parent?.querySelectorAll<HTMLButtonElement>(':scope > button[class~="'+compact+'"][aria-label="File controls"][aria-haspopup="dialog"]');
    const trigger = triggers?.length === 1 ? triggers[0] : undefined;
    if (!container || !group || !trigger || !parent?.matches(item) || !group.classList.contains('hidden') ||
        !/^(?:file|text-editor):local:.+/.test(id) || !visible(container) || !visible(parent) ||
        !['flex','inline-flex'].includes(getComputedStyle(parent).display)) {this.release();return;}
    const css = getComputedStyle(container);
    const width = container.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    if (this.lease && (this.lease.id !== id || this.lease.parent !== parent || this.lease.group !== group ||
        this.lease.trigger !== trigger || this.lease.container !== container || this.lease.kept.some(node => !container.contains(node)) ||
        parent.getAttribute(marker) !== this.lease.phase)) this.release();
    if (width >= 625 || trigger.getAttribute('aria-expanded') !== 'false' || trigger === trigger.ownerDocument.activeElement) {
      this.release();return;
    }
    if (!this.lease) {
      if (this.blocked?.group === group && this.blocked.width === width && this.blocked.id === id) return;
      if (parent.hasAttribute(marker) || !hit(trigger,container) || getComputedStyle(group).display !== 'none' ||
          container.ownerDocument.activeElement?.matches('[data-code-codex-owned="native-file-mode"]')) return;
      const kept = [...container.querySelectorAll<HTMLElement>('button,a[href],[role="button"]')].filter(node =>
        node !== trigger && !group.contains(node) && hit(node,container));
      const style = container.ownerDocument.createElement('style');
      style.dataset.codeCodexOwned = 'inline-file-header';style.textContent = styleText;
      this.lease = {id,container,group,trigger,parent,style,kept,phase:'pending',deadline:performance.now()+650};
      parent.setAttribute(marker,'pending');container.ownerDocument.head.append(style);
      this.observer.observe(group);
      this.timeout = window.setTimeout(this.changed,700);
      this.changed();
      return;
    }
    const lease = this.lease;
    const buttons = [...group.querySelectorAll<HTMLButtonElement>('button')].filter(visible);
    const search = buttons.filter(node => label(node) === 'Search in files');
    // Search and every format-specific action belong to the same native group.
    // A source-only file can expose Search alone. Codex controls later additions.
    const complete = search.length === 1 && !search[0]!.disabled && search[0]!.getAttribute('aria-disabled') !== 'true';
    if (!complete && lease.phase.endsWith('ready')) {
      lease.phase = lease.phase.startsWith('wrap-') ? 'wrap-pending' : 'pending';
      lease.deadline = performance.now() + 650;
      parent.setAttribute(marker,lease.phase);
      window.clearTimeout(this.timeout);
      this.timeout = window.setTimeout(this.changed,700);
      this.changed();
      return;
    }
    if (!complete && performance.now() < lease.deadline) return;
    if (complete && [...buttons,...lease.kept].every(node => hit(node,container))) {
      const phase = lease.phase.startsWith('wrap-') ? 'wrap-ready' : 'ready';
      if (lease.phase !== phase) {lease.phase = phase;parent.setAttribute(marker,phase);this.changed();}
      return;
    }
    // Defer geometry decisions while the native Search UI is active.
    if (lease.phase.endsWith('ready') && (group.querySelector('[aria-expanded="true"]') ||
        [...container.ownerDocument.querySelectorAll<HTMLElement>('[role="dialog"],[role="menu"]')].some(visible))) return;
    if (complete && !lease.phase.startsWith('wrap-') && parent.parentElement?.matches('.flex') &&
        container.contains(parent.parentElement)) {
      lease.phase = 'wrap-pending';parent.setAttribute(marker,lease.phase);this.changed();return;
    }
    this.blocked = {group,width,id};
    this.release();
  }
  private release(): void {
    const lease = this.lease;
    if (!lease) return;
    delete this.lease;
    window.clearTimeout(this.timeout);
    this.observer.unobserve(lease.group);
    if (lease.parent.getAttribute(marker) === lease.phase) lease.parent.removeAttribute(marker);
    lease.style.remove();
    if (!this.disposed) this.changed();
  }
  dispose(): void {
    this.disposed = true;this.release();this.observer.disconnect();
    this.header.removeEventListener('focusout', this.changed);
  }
}
