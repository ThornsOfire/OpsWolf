import type {ExplorerContext} from '../../contracts/bridge';
import type {NativePanelOwner} from './native-panel-owner';
import {canRequestNativeCloseAll, requestNativeCloseAll} from '../../host/native-tab-actions';

type Context = Pick<ExplorerContext, 'rootPath' | 'threadId'>;
export interface NativeTabToolsPorts {
  readonly host: HTMLElement;
  readonly context: Context | undefined;
  readonly layoutOwner: Pick<NativePanelOwner, 'frame'>;
  readonly savedBookmarks?: () => readonly string[];
  readonly openBookmark?: (path: string, current: () => boolean) => Promise<boolean>;
  readonly announce?: (message: string) => void;
}

const STRIP = '[data-app-shell-tab-strip-controller="right"]';
const TAB = '[data-app-shell-tab-controller="right"][data-tab-id]';
const CONTENT = 'div[role="presentation"].flex.w-max.shrink-0';
const HIDDEN = '[hidden],[inert],[aria-hidden="true"],[data-app-shell-active-page="false"],[data-code-codex-owned]';
const LEASE = 'data-opswolf-native-tab-strip';
const STYLES = `
  [${LEASE}="true"] { min-inline-size:0!important;overflow-x:auto!important;overflow-y:hidden!important;scrollbar-width:none }
  [${LEASE}="true"] > ${TAB}, [${LEASE}="true"] > ${CONTENT} > ${TAB} { min-inline-size:132px!important;flex-shrink:0!important }
`;

interface Target {
  readonly frame: HTMLElement;
  readonly strip: HTMLElement;
  readonly tabs: HTMLElement[];
}

function rendered(node: HTMLElement): boolean {
  return !node.closest(HIDDEN) && !!node.getClientRects().length && getComputedStyle(node).visibility === 'visible';
}

function selected(tabs: HTMLElement[]): HTMLElement | undefined {
  const matches = tabs.filter(tab => tab.matches('[aria-selected="true"]') || tab.querySelector('button[aria-selected="true"]'));
  return matches.length === 1 ? matches[0] : undefined;
}

/** Adds horizontal overflow to the original strip. Selection, pins, menus and close stay native. */
export class NativeTabTools {
  private observer: MutationObserver | undefined;
  private resize: ResizeObserver | undefined;
  private frameRequest = 0;
  private target: Target | undefined;
  private listeners: AbortController | undefined;
  private style: HTMLStyleElement | undefined;
  private lastSelected: HTMLElement | undefined;
  private commands: HTMLElement | undefined;
  private closeAll: HTMLButtonElement | undefined;
  private restore: HTMLButtonElement | undefined;
  private commandRevision = 0;
  private commandBusy = false;

  constructor(private readonly ports: NativeTabToolsPorts) {}

  start(): void {
    if (this.observer) return;
    const document = this.ports.host.ownerDocument;
    this.observer = new MutationObserver(records => {
      if (records.some(record => {
        if (record.attributeName !== 'style' && record.attributeName !== 'class') return true;
        const node = record.target;
        return node instanceof Element && (node.matches(STRIP) || !!node.querySelector(STRIP));
      })) this.schedule();
    });
    this.observer.observe(document.body, {subtree:true,childList:true,attributes:true,
      attributeFilter:['aria-selected','data-tab-id','data-app-shell-tab-controller','data-app-shell-tab-strip-controller',
        'data-app-shell-titlebar','data-app-shell-shared-local-frame','data-app-shell-active-page','data-app-shell-main-surface','aria-expanded',
        'data-above-composer-conversation-id','data-response-annotation-conversation','hidden','inert','aria-hidden','style','class',LEASE]});
    this.refresh();
  }

  private resolve(): Target | undefined {
    const context = this.ports.context;
    const frame = context && this.ports.layoutOwner.frame(context);
    if (!this.observer || !frame) return;
    const candidates = [...frame.querySelectorAll<HTMLElement>(STRIP)].filter(strip =>
      rendered(strip) && !!strip.closest('header[data-app-shell-titlebar]'));
    if (candidates.length !== 1) return;
    const strip = candidates[0]!;
    const parent = strip.parentElement;
    if (!parent || !['flex','inline-flex'].includes(getComputedStyle(parent).display)) return;
    const wrappers = [...strip.querySelectorAll<HTMLElement>(`:scope > ${CONTENT}`)].filter(rendered);
    if (wrappers.length > 1) return;
    const content = wrappers[0] ?? strip;
    if (content !== strip) {
      const style = getComputedStyle(content);
      if (style.display !== 'flex' || style.flexShrink !== '0' || style.position === 'absolute' || style.position === 'fixed') return;
    }
    const tabs = [...strip.querySelectorAll<HTMLElement>(TAB)].filter(rendered);
    if (tabs.some(tab => tab.parentElement !== content)) return;
    return {frame,strip,tabs};
  }

  private schedule = (): void => {
    if (!this.frameRequest && this.observer) this.frameRequest = requestAnimationFrame(() => {
      this.frameRequest = 0;
      this.refresh();
    });
  };

  refresh(): void {
    const next = this.resolve();
    const current = this.target;
    if (next?.strip !== current?.strip || next?.frame !== current?.frame || current?.strip.getAttribute(LEASE) !== 'true') {
      this.release();
      if (!next || next.strip.hasAttribute(LEASE)) return;
      this.attach(next);
    }
    if (!next) return;
    this.target = next;
    this.updateCommands(next);
    const active = selected(next.tabs);
    if (active !== this.lastSelected) this.reveal(next.strip,active);
    this.lastSelected = active;
  }

  private updateCommands(target: Target): void {
    const canClose = canRequestNativeCloseAll(target.frame);
    const canRestore = !!this.ports.openBookmark && !!this.ports.savedBookmarks?.().length;
    if (!canClose && !canRestore && !this.commandBusy) {
      this.commands?.remove(); this.commands = this.closeAll = this.restore = undefined; return;
    }
    if (!this.commands) {
      const host = target.strip.ownerDocument.createElement('span');
      host.dataset.codeCodexOwned = 'native-tab-commands';
      host.style.cssText = 'display:inline-flex;flex:0 0 auto;align-items:center;min-width:0';
      const shadow = host.attachShadow({mode:'open'});
      shadow.innerHTML = '<style>:host{font:12px system-ui;color:var(--color-text-primary,inherit)}button{font:inherit;color:inherit;background:transparent;border:0;border-radius:6px;padding:5px 7px;cursor:pointer;white-space:nowrap}button:hover{background:var(--color-bg-primary-ghost-hover,#8882)}button:focus-visible{outline:2px solid currentColor;outline-offset:-2px}button[hidden]{display:none}button:disabled{opacity:.5;cursor:default}</style><button class="close" type="button" title="Ask Codex to close unpinned tabs">Close all</button><button class="restore" type="button" title="Open bookmarks from the previous OpsWolf pin list; native pins are managed by right-clicking a tab">Saved bookmarks</button>';
      this.commands = host;
      this.closeAll = shadow.querySelector<HTMLButtonElement>('.close')!;
      this.restore = shadow.querySelector<HTMLButtonElement>('.restore')!;
      this.closeAll.onclick = () => {void this.runCommand('close',host);};
      this.restore.onclick = () => {void this.runCommand('restore',host);};
      target.strip.after(host);
    }
    this.closeAll!.hidden = !canClose && !this.commandBusy;
    this.restore!.hidden = !canRestore;
    this.closeAll!.disabled = this.commandBusy || !canClose;
    this.restore!.disabled = this.commandBusy;
  }

  private async runCommand(kind: 'close' | 'restore', host: HTMLElement): Promise<void> {
    const target = this.resolve(), context = this.ports.context;
    if (this.commandBusy || !target || !context || this.commands !== host || host.parentElement !== target.strip.parentElement) return;
    const revision = ++this.commandRevision;
    const root = context.rootPath, thread = context.threadId;
    const owned = new Set<Node>();
    for (const start of [target.strip,target.frame,host]) {
      for (let node: Node | null = start; node && node !== host.ownerDocument.body; node = node.parentNode) owned.add(node);
    }
    let detached = false;
    const inspect = (records: MutationRecord[]) => {
      if (records.some(record => [...record.removedNodes].some(node => owned.has(node)))) detached = true;
    };
    const lifetime = new MutationObserver(inspect);
    lifetime.observe(host.ownerDocument.body,{childList:true,subtree:true});
    const current = () => {
      inspect(lifetime.takeRecords());
      return !detached && this.commandRevision === revision && this.commands === host && host.isConnected &&
      this.ports.context === context && context.rootPath === root && context.threadId === thread &&
      this.resolve()?.strip === target.strip && this.resolve()?.frame === target.frame;
    };
    this.commandBusy = true; this.updateCommands(target);
    try {
      if (kind === 'close') {
        const requested = await requestNativeCloseAll(target.frame, current);
        if (current()) this.ports.announce?.(requested
          ? 'Close requested. Codex handles the confirmation, pinned tabs and any save prompts.'
          : 'Use the native tab context menu to close tabs in this layout.');
      } else {
        const paths = [...new Set(this.ports.savedBookmarks?.() ?? [])].slice(0,32);
        let opened = 0;
        for (const path of paths) {
          if (!current()) return;
          if (!this.ports.openBookmark || !await this.ports.openBookmark(path,current)) break;
          if (!current()) return;
          opened++;
        }
        if (current()) this.ports.announce?.(`${opened} of ${paths.length} saved bookmarks opened. Right-click a native tab to pin it; your saved bookmark list is preserved.`);
      }
    } catch {if (current()) this.ports.announce?.('The tab action did not finish. Existing tabs and bookmarks have been kept.');}
    finally {
      lifetime.disconnect();
      if (revision === this.commandRevision) {this.commandBusy = false; this.refresh();}
    }
  }

  private attach(target: Target): void {
    const {strip} = target, document = strip.ownerDocument;
    const listeners = this.listeners = new AbortController();
    const options = {signal:listeners.signal};
    const style = this.style = document.createElement('style');
    style.dataset.codeCodexOwned = 'native-tab-overflow';
    style.textContent = STYLES;
    document.head.append(style);
    strip.setAttribute(LEASE,'true');
    strip.addEventListener('focusin', event => {
      const current = this.resolve();
      const tab = event.target instanceof Element ? event.target.closest<HTMLElement>(TAB) : undefined;
      if (current?.strip === strip && tab && current.tabs.includes(tab)) this.reveal(strip,tab);
    },options);
    strip.addEventListener('wheel', event => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.deltaX || !event.deltaY || !event.cancelable ||
          this.resolve()?.strip !== strip) return;
      const previous = strip.scrollLeft;
      const unit = event.deltaMode === 1 ? 24 : event.deltaMode === 2 ? strip.clientWidth : 1;
      strip.scrollLeft += event.deltaY * unit;
      if (strip.scrollLeft !== previous) event.preventDefault();
    },{...options,passive:false});
    this.resize = new ResizeObserver(() => {
      const current = this.resolve();
      if (current?.strip !== strip) return;
      this.reveal(strip,selected(current.tabs));
    });
    this.resize.observe(strip);
  }

  private reveal(strip: HTMLElement, tab: HTMLElement | undefined): void {
    if (!tab) return;
    const view = strip.getBoundingClientRect(), bounds = tab.getBoundingClientRect();
    if (bounds.width > view.width || bounds.left < view.left) strip.scrollLeft += bounds.left - view.left;
    else if (bounds.right > view.right) strip.scrollLeft += bounds.right - view.right;
  }

  private release(): void {
    this.commandRevision++; this.commandBusy = false;
    this.commands?.remove(); this.commands = this.closeAll = this.restore = undefined;
    this.listeners?.abort(); this.listeners = undefined;
    this.resize?.disconnect(); this.resize = undefined;
    if (this.target?.strip.getAttribute(LEASE) === 'true') this.target.strip.removeAttribute(LEASE);
    this.style?.remove(); this.style = undefined;
    this.target = undefined; this.lastSelected = undefined;
  }

  dispose(): void {
    this.observer?.disconnect(); this.observer = undefined;
    cancelAnimationFrame(this.frameRequest); this.frameRequest = 0;
    this.release();
  }
}
