import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {build, stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture} from './browser-fixture.mjs';

const root = resolve(import.meta.dirname, '..');
const source = 'packages/explorer-ui/src/host/native-file-mode.ts';
const labelIndex = process.argv.indexOf('--label');
const label = labelIndex < 0 ? 'current' : process.argv[labelIndex + 1];
assert.match(label, /^[a-zA-Z0-9_-]+$/);
const out = resolve(root, 'artifacts/native-editor-overhaul/file-mode', label);
const sha = path => createHash('sha256').update(readFileSync(resolve(root,path))).digest('hex');
const sources = Object.fromEntries([source, 'scripts/test-native-file-mode.mjs'].map(path => [path,sha(path)]));
const bundle = (await build({entryPoints:[resolve(root, source)], bundle:true, format:'iife',
  globalName:'fileMode', target:'chrome120', write:false})).outputFiles[0].contents;

async function exercise() {
  const {inspectNativeFileMode:inspect,toggleNativeFileMode:toggle,requestNativeFileSave:save} = window.fileMode;
  const checks = [];
  const check = (name, condition) => {checks.push({name,pass:!!condition});};
  const element = (tag, parent, attrs = {}) => {
    const node = document.createElement(tag);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    parent.append(node);
    return node;
  };
  const button = (root, text, fn) => {
    const node = element('button',root); node.textContent = text; node.onclick = fn; return node;
  };
  const path = 'C:/Fixture/sub/notes.md';
  const frame = element('div',document.body,{'data-app-shell-shared-local-frame':''});
  const titlebar = element('header',frame,{'data-app-shell-titlebar':''});
  const ownerTab = element('div',titlebar,{'data-app-shell-tab-controller':'right','data-tab-id':'text-editor:local:'+path});
  const activator = element('button',ownerTab,{role:'tab','aria-selected':'true'});activator.textContent = 'notes.md';
  const panel = element('div',frame,{role:'tabpanel','data-app-shell-tab-panel-controller':'right','data-tab-id':'text-editor:local:'+path});
  const head = element('div',panel,{class:'@container/file-header'});
  const body = element('section',panel);
  let field, narrow = true, current = true, mode = 'source', refuse = false;
  let dialog, trigger, keyCount = 0, actionCount = 0, triggerCount = 0;
  const valid = () => current;
  function source() {
    const surface = element('div',body,{'data-pierre-editor-surface':''});
    const viewer = element('diffs-container',surface);
    const shadow = viewer.attachShadow({mode:'open'});
    field = element('div',shadow,{'data-content':'',role:'textbox',contenteditable:'true','aria-multiline':'true','aria-label':'/C:/Fixture/sub/notes.md'});
    field.textContent = 'Save failed';
    surface.onkeydown = event => {
      if (event.composedPath()[0] === field && event.key === 's' && (event.ctrlKey || event.metaKey)) {
        keyCount++; event.preventDefault();
      }
    };
  }
  function renderBody() {
    body.replaceChildren(); field = undefined;
    if (mode === 'source') source();
    else {
      const scroller = element('div',body,{class:'cm-scroller'});
      element('div',scroller,{class:'cm-content cm-lineWrapping',role:'textbox',
        contenteditable:'true','aria-multiline':'true','aria-placeholder':'Write in Markdown…'}).textContent = 'Preview';
    }
  }
  function renderAction(where) {
    return button(where, mode === 'source' ? 'View preview' : 'View source', () => {
      actionCount++;
      if (refuse) return;
      mode = mode === 'source' ? 'preview' : 'source'; renderBody();
      if (where === head) renderHeader();
      else {where.replaceChildren();renderAction(where);}
    });
  }
  function renderHeader() {
    head.replaceChildren();
    button(head,'Show changes',()=>{throw Error('Unrelated header action');});
    if (!narrow) {renderAction(head);return;}
    trigger = button(head,'File controls',() => {
      triggerCount++;
      if (dialog) {dialog.remove();dialog = undefined;trigger.setAttribute('aria-expanded','false');return;}
      trigger.setAttribute('aria-expanded','true');
      trigger.setAttribute('aria-controls','file:controls');
      dialog = element('div',document.body,{id:'file:controls',role:'dialog','aria-label':'File controls'});
      renderAction(dialog);
    });
    trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
  }
  renderHeader();renderBody();
  let state = inspect(panel);
  check('Mounted native source qualifies without opening a menu',state.mode === 'source' && state.canToggle && state.editable && state.sourceField === field && !state.nativeToggle && !triggerCount);
  check('User source text cannot report Save failed',!state.error && !state.saving);
  const status = element('div',panel,{class:'absolute right-4 bottom-4 z-10 flex items-center gap-1'});
  const group = element('div',status,{class:'flex gap-px'});
  const message = element('div',group,{class:'flex items-center gap-1 px-2 text-xs leading-none text-danger'});
  message.textContent = 'Save failed';
  check('Native status group reports exact save failure',inspect(panel).error === 'Save failed');
  message.classList.replace('text-danger','text-codex-description');message.textContent = 'Saving…';
  check('Native status group reports saving',inspect(panel).saving);
  check('Saving state refuses a duplicate save dispatch',!save(panel,valid) && keyCount === 0);
  status.remove();
  check('Save uses consumed source-field key once',save(panel,valid) && keyCount === 1);
  field.parentNode.host.parentElement.onkeydown = null;
  check('Unconsumed save key never acknowledges',!save(panel,valid) && keyCount === 1);
  const citation = element('button',body);citation.textContent = 'View preview';
  check('Narrow Source opens original linked portal and waits for Markdown Preview',await toggle(panel,valid) && mode === 'preview' && actionCount === 1 && triggerCount === 2 && !dialog);
  state = inspect(panel);
  check('Cold rich textbox is positive Preview without source Save',state.mode === 'preview' && state.canToggle && !state.editable && !save(panel,valid));
  const unrelated = element('div',document.body,{role:'dialog'});unrelated.textContent = 'Unrelated popup';
  check('Unrelated open popup remains untouched',!await toggle(panel,valid) && triggerCount === 2);
  unrelated.remove();trigger.click();
  check('Owner-opened portal remains open after switch',await toggle(panel,valid) && mode === 'source' && !!dialog && triggerCount === 3);
  trigger.click();narrow = false;renderHeader();
  check('Wide native mode control is returned directly',inspect(panel).nativeToggle?.textContent === 'View preview');
  check('Wide original action accepts without overflow',await toggle(panel,valid) && mode === 'preview' && triggerCount === 4);
  const duplicate = renderAction(head);
  check('Ambiguous native actions disable switching',!inspect(panel).canToggle && !await toggle(panel,valid));
  duplicate.remove();narrow = true;renderHeader();
  refuse = true;
  check('Refused native action does not claim acceptance',!await toggle(panel,valid) && !dialog && mode === 'preview');
  refuse = false;trigger.click();dialog.id = 'different';
  const beforeCount = actionCount;
  check('Unlinked popup cannot dispatch a mode action',!await toggle(panel,valid) && actionCount === beforeCount);
  trigger.click();
  const open = trigger.onclick;
  trigger.onclick = function(event) {open.call(this,event);current = false;};
  check('Ownership change after opening prevents action',!await toggle(panel,valid) && actionCount === beforeCount);
  current = true;open();renderHeader();mode = 'source';renderBody();
  for (const [reason, invalidate] of [
    ['same original panel remount',() => {panel.remove();frame.append(panel);}],
    ['selection away and back',() => {activator.setAttribute('aria-selected','false');activator.setAttribute('aria-selected','true');}],
  ]) {
    const before = actionCount;
    const openPopup = trigger.onclick;
    let show;
    trigger.onclick = () => {show = openPopup;};
    const pending = toggle(panel,valid);
    invalidate();
    await new Promise(resolve=>setTimeout(resolve,45));
    show.call(trigger);
    const accepted = await pending;
    check('Delayed popup cannot dispatch after '+reason,!accepted && actionCount === before && mode === 'source' && !!dialog);
    dialog?.remove();dialog = undefined;renderHeader();mode = 'source';renderBody();
  }
  field.ariaLabel = '/C:/Fixture/other/notes.md';
  check('Same-name file mismatch cannot receive Save',!inspect(panel).editable && !save(panel,valid));
  field.ariaLabel = '/C:/Fixture/sub/notes.md';
  panel.dataset.tabId = 'text-editor:local:C:/Fixture/sub/plan.tex';field.ariaLabel = 'C:/Fixture/sub/plan.tex';
  check('Potential narrow split without concrete action stays unknown',inspect(panel).mode === 'unknown');
  panel.dataset.tabId = 'text-editor:local:C:/Fixture/sub/code.ts';field.ariaLabel = 'C:/Fixture/sub/code.ts';
  check('Source-only format retains native writer without fake Preview',inspect(panel).editable && !inspect(panel).canToggle);
  const modal = element('div',document.body,{role:'dialog'});modal.textContent = 'Open dialog';
  check('Save preserves unrelated dialog focus',!save(panel,valid));modal.remove();
  panel.dataset.tabId = 'file:local:C:/Fixture/sub/data.csv';body.replaceChildren();
  const workbook = element('div',body,{'data-testid':'popcorn-editor-surface','data-popcorn-pinch-surface':''});
  workbook.textContent = 'Workbook';
  check('CSV native workbook is positive cold Preview',inspect(panel).mode === 'preview' && inspect(panel).canToggle && !inspect(panel).editable);
  panel.dataset.tabId = 'file:local:C:/Fixture/sub/data.txt';
  check('Workbook marker alone cannot qualify another file type',inspect(panel).mode === 'unknown');
  panel.dataset.tabId = 'browser:https://fixture.invalid';
  check('Browser content cannot qualify as native file',inspect(panel).mode === 'unknown' && !save(panel,valid));
  panel.dataset.tabId = 'file:local:'+path;panel.inert = true;
  check('Inert panel stays unavailable',inspect(panel).mode === 'unknown' && !await toggle(panel,valid));
  return checks;
}

const server = createServer((req,res) => {
  if (req.url === '/adapter.js') {res.writeHead(200,{'Content-Type':'text/javascript'});res.end(bundle);return;}
  res.writeHead(200,{'Content-Type':'text/html'});
  res.end('<!doctype html><meta charset="utf-8"><style>diffs-container{display:block}</style><script src="/adapter.js"></script><body>');
});
let browser;
try {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  browser = await launchFixture('http://127.0.0.1:'+server.address().port);
  const checks = await browser.evaluate('('+exercise.toString()+')()');
  const report = {sources,checks,passed:checks.every(check => check.pass)};
  mkdirSync(out,{recursive:true});
  writeFileSync(resolve(out,'result.json'),JSON.stringify(report,null,2)+'\n');
  for (const check of checks) console.log((check.pass?'PASS ':'FAIL ')+check.name);
  assert.ok(report.passed);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
  await stop();
}
