import type {ExplorerContext} from '../../contracts/bridge';
import {MAIN_SURFACE_SELECTOR} from '../../adapters/codex-26.715';
import {qualifiedNativeFileFrame, selectExistingNativeFileTab, selectedNativeFileTab} from '../../host/native-file-tabs';
import {discoverNativePanelActions} from '../../host/native-panel-actions';

type Context = Pick<ExplorerContext, 'rootPath' | 'threadId'>;
type Actions = Awaited<ReturnType<typeof discoverNativePanelActions>>;
type ScopedMain = () => HTMLElement | null | undefined;
export type PaneLayout = 'native-qualified' | 'native-unavailable' | 'legacy-qualified' | 'unknown';
const sharedFrame = '[data-app-shell-shared-local-frame]';

/** Codex owns creation and selection. Callers retain their draft until a matching
 * native panel is observed, and supply a guard for changes to the workspace. */
export class NativePanelOwner {
  private modernDocument: Document | undefined;

  constructor(private readonly host: HTMLElement,
    private readonly discover: () => Promise<Actions> = discoverNativePanelActions,
    private readonly scopedMain?: ScopedMain) {}

  /** Marker evidence can veto fallback, never qualify a native action. */
  private localMarkerPresent(): boolean {
    if (this.host.closest(sharedFrame)) return true;
    if (!this.host.matches('[data-code-codex-owned="true"][data-mount-strategy="known:workspace-row"]')) return false;
    const workspace = this.host.nextElementSibling;
    return !!workspace && (workspace.matches(sharedFrame) || !!workspace.querySelector(sharedFrame));
  }

  private currentMain(): HTMLElement | undefined {
    return this.scopedMain?.() ?? undefined;
  }

  /** Retain modern-host evidence locally. It can only veto legacy layout. */
  layout(context?: Context): PaneLayout {
    const document = this.host.ownerDocument;
    if (this.modernDocument !== document) this.modernDocument = undefined;
    if (this.frame(context)) return 'native-qualified';
    const main = this.currentMain();
    if (this.host.isConnected && (this.scopedMain
      ? main?.ownerDocument === document && main.isConnected && main.matches(MAIN_SURFACE_SELECTOR) && main.closest(sharedFrame)
      : this.localMarkerPresent())) this.modernDocument = document;
    if (this.modernDocument === document) return 'native-unavailable';
    // The historical mount shapes do not distinguish legacy editing support
    // from a modern layout that is still mounting or has changed its markers.
    return 'unknown';
  }

  blocksLegacyLayout(context?: Context): boolean {
    return this.layout(context) !== 'legacy-qualified';
  }

  private resolveFrame(context: Context | undefined, main: HTMLElement | undefined): HTMLElement | undefined {
    return this.scopedMain && !main ? undefined : qualifiedNativeFileFrame(this.host, context, main);
  }

  frame(context?: Context): HTMLElement | undefined {
    const frame = this.resolveFrame(context, this.currentMain());
    if (frame) this.modernDocument = frame.ownerDocument;
    return frame;
  }

  owns(context: Context | undefined): boolean {
    return !!this.frame(context);
  }

  selectedFile(context: Context | undefined, path?: string): ReturnType<typeof selectedNativeFileTab> {
    const main = this.currentMain();
    if (this.scopedMain && !main) return;
    return selectedNativeFileTab(this.host, context, path, main);
  }

  /** Capture ownership before a caller waits or requests draft permission. */
  beginOperation(context: Context, current: () => boolean) {
    if (!current()) return;
    const main = this.currentMain();
    const frame = this.resolveFrame(context, main);
    if (!frame) return;
    this.modernDocument = frame.ownerDocument;
    const root = context.rootPath, thread = context.threadId;
    // A frame removed and reinserted between polls is still a remount. Watch
    // only this frame/main's ancestor edges, leaving normal tab mounts alone.
    const edges = new Map<Node, Node>();
    let invalidated = false;
    const invalidate = (records: MutationRecord[]) => {
      if (records.some(record => record.type === 'attributes' ||
        [...record.removedNodes].some(node => node === edges.get(record.target)))) invalidated = true;
    };
    const observer = new MutationObserver(invalidate);
    for (let node: HTMLElement | null = main ?? frame; node; node = node.parentElement) {
      if (node.parentElement) edges.set(node.parentElement, node);
      observer.observe(node, {childList: true, attributes: true,
        attributeFilter: ['data-app-shell-shared-local-frame', 'data-app-shell-active-page']});
    }
    const valid = () => {
      invalidate(observer.takeRecords());
      return !invalidated && current() && context.rootPath === root && context.threadId === thread &&
        this.currentMain() === main && this.resolveFrame(context, main) === frame;
    };
    return {main, valid, dispose: () => observer.disconnect()};
  }

  async openFile(context: Context, path: string, current: () => boolean, line?: number): Promise<boolean> {
    const attempt = this.beginOperation(context, current);
    if (!attempt) return false;
    const {main, valid} = attempt;
    try {
      if (!valid()) return false;
      if (line !== undefined || !selectExistingNativeFileTab(this.host, context, path, main)) {
        const deadline = performance.now() + 5000;
        const capability = await this.untilCurrent(this.discover(), valid, deadline);
        if (!capability || !valid()) return false;
        if (!await this.untilCurrent(capability.value.openFile(context, path, line), valid, deadline)) return false;
      }
      return await this.observeFile(context, path, main, valid);
    } finally {
      attempt.dispose();
    }
  }

  /** Bound our transaction, not the host RPC. A request already dispatched to
   * Codex cannot be undone; late completion must never release an OpsWolf draft. */
  private async untilCurrent<T>(operation: Promise<T>, current: () => boolean, deadline: number): Promise<{value: T} | undefined> {
    let settled = false, failed = false, value: T, error: unknown;
    void operation.then(result => {value = result; settled = true;}, reason => {error = reason; failed = settled = true;});
    await Promise.resolve();
    while (current()) {
      if (settled) {
        if (failed) throw error;
        return {value: value!};
      }
      if (performance.now() >= deadline) return;
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    return;
  }

  async waitForFile(context: Context, path: string, current: () => boolean): Promise<boolean> {
    const attempt = this.beginOperation(context, current);
    if (!attempt) return false;
    try {
      return await this.observeFile(context, path, attempt.main, attempt.valid);
    } finally {
      attempt.dispose();
    }
  }

  private async observeFile(context: Context, path: string, main: HTMLElement | undefined, current: () => boolean): Promise<boolean> {
    const deadline = performance.now() + 1500;
    // Native chip handlers keep their event. Observe after its dispatch ends.
    await Promise.resolve();
    while (current()) {
      if (selectedNativeFileTab(this.host, context, path, main)?.panel) return true;
      if (performance.now() >= deadline) return false;
      await new Promise(resolve => setTimeout(resolve, 40));
    }
    return false;
  }
}
