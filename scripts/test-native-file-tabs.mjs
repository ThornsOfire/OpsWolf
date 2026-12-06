import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {build, stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture, delay} from './browser-fixture.mjs';
import {installedBackgroundFixture} from './background-package-fixture.mjs';
import {legacyLayoutFixturePlugin} from './legacy-layout-fixture.mjs';

const root=resolve(import.meta.dirname,'..'),src=resolve(root,'packages/explorer-ui/src');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const source=['packages/explorer-ui/src/app/explorer-element.ts','packages/explorer-ui/src/app/main-preview-element.ts','packages/explorer-ui/src/features/workspace/preview-workspace.ts','packages/explorer-ui/src/features/workspace/tree-interaction.ts','packages/explorer-ui/src/host/native-file-tabs.ts','packages/explorer-ui/src/host/native-panel-actions.ts','packages/explorer-ui/src/features/preview/native-panel-owner.ts','packages/explorer-ui/src/features/workspace/chat-file-links.ts','scripts/legacy-layout-fixture.mjs','scripts/test-native-file-tabs.mjs']
 .map(path=>({path,sha256:hash(readFileSync(resolve(root,path)))}));
const application=(await build({bundle:true,write:false,format:'iife',target:'chrome120',
 stdin:{loader:'ts',resolveDir:src,contents:`import './index';import * as nativeTabs from './host/native-file-tabs';window.nativeTabs=nativeTabs;`},
 plugins:[legacyLayoutFixturePlugin(root,[{threadId:'thread_fixture_001',rootPath:'C:/Fixture'}])],
 loader:{'.png':'dataurl','.webp':'dataurl'},
 define:{__CODE_CODEX_VERSION__:'"fixture"',__CODE_CODEX_PLUGIN_CATALOG__:'[]',__CODE_CODEX_STARTUP_EXAMPLES__:'[]',
 __CODE_CODEX_PIXEL_SCULPT_IMAGE__:'""',__CODE_CODEX_STARTUP_TRANSITION_CSS__:'""',__CODE_CODEX_PPT_WORKER_SOURCE__:'""',
 __CODE_CODEX_PPT_WASM_BASE64__:'""',__CODE_CODEX_PPT_VIEWER_STYLES__:'""'},
})).outputFiles[0].contents;
const html=`<!doctype html><html data-theme="dark"><meta charset="utf-8"><link rel="modulepreload" href="/app-initial-fixture.js"><style>
*{box-sizing:border-box}body{margin:0;display:flex;height:100vh;font:13px sans-serif}nav{width:50px}aside{width:200px}[data-app-shell-workspace-row]{display:flex;flex:1;min-width:0}._Workspace_new{display:contents}._MainContentClip_new{display:flex;flex:1;min-width:0}main{position:relative;flex:1;display:flex;flex-direction:column}header{height:52px}._WorkspaceContent_new{flex:1;display:flex;min-height:0}[data-app-shell-workspace-layout]{flex:1;display:flex;flex-direction:column}article{flex:1}textarea{width:90%;height:80px}#file-page{width:210px;flex:none}#file-page header{height:auto}#file-page button{display:block}
</style><body data-app-shell-shared-local-frame><nav data-app-navigation-rail="true"><button data-sidebar-destination="builtin:home" aria-current="page">Home</button></nav><button hidden data-app-shell-sidebar-trigger></button>
<div data-app-shell-workspace-row="true"><aside class="app-shell-left-panel"><button data-app-action-sidebar-thread-active="true" data-app-action-sidebar-thread-host-id="local" data-app-action-sidebar-thread-kind="local" data-app-action-sidebar-thread-id="local:thread_fixture_001">Fixture</button></aside><div data-app-shell-active-page="true"><div class="_Workspace_new" data-app-shell-page-surface="true"><header data-app-shell-titlebar><span data-app-shell-titlebar-content>Chat fixture</span><div role="menubar"><button id="application-menu-trigger-file-menu">File</button><button id="application-menu-trigger-help-menu">Help</button></div></header><div class="_MainContentClip_new"><main data-app-shell-main-surface="default"><div class="_WorkspaceContent_new"><div data-app-shell-workspace-layout="split"><article data-response-annotation-conversation="thread_fixture_001" id="message"></article><div data-thread-scroll-footer data-codex-composer-root><div data-above-composer-conversation-id="thread_fixture_001"><textarea id="composer">Keep unsent composer</textarea></div></div></div></div></main></div></div></div></div>
<div data-app-shell-active-page="true" id="file-page"><header data-app-shell-titlebar><div id="tabs" data-app-shell-tab-strip-controller="right"></div></header><div role="tabpanel" data-app-shell-tab-panel-controller="right" data-tab-id="file:local:/C:/Fixture/notes.txt"><div role="textbox" contenteditable="true" id="native-buffer">Keep native unsaved buffer</div></div></div>
<script>
window.errors=[];addEventListener('error',e=>errors.push(e.message));addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
window.actionAttempts=0;window.calls=[];window.saved=[];window.nativeClicks=[];window.chipClicks=0;window.chipKeys=0;window.failSave=false;
window.context={threadId:'thread_fixture_001',rootPath:'C:/Fixture'};window.files={'notes.txt':'notes baseline','draft.txt':'draft baseline','unopened.txt':'unopened baseline'};
localStorage.clear();localStorage.setItem('code-codex:pinned-files:v1',JSON.stringify({'c:/fixture':['notes.txt']}));
window.__CODE_CODEX_BOOTSTRAP__={token:'fixture',codexVersion:'26.1120.5083.0',supported:true};
window.preview=path=>({kind:'text',text:files[path],sizeBytes:files[path].length,truncated:false,editable:true,version:'a'.repeat(64),lineEnding:'lf'});
window.__codeCodex={request:async({method,params})=>{calls.push({method,params});
 if(method==='explorer.settings.get'||method==='explorer.settings.set')return {collapsed:false,panelWidth:260};
 if(method==='explorer.context')return {...context,projectName:'Fixture',rootName:'Fixture',compatible:true};
 if(method==='explorer.list')return {entries:[...Object.keys(files).concat('figure.png','source.ts','unsupported.abc').map(name=>({name,relativePath:name,kind:'file'})),
  {name:'inaccessible.txt',relativePath:'inaccessible.txt',kind:'file',inaccessible:true},
  {name:'deleted.txt',relativePath:'deleted.txt',kind:'file',change:'deleted'}]};
 if(method==='explorer.preview')return preview(params.relativePath);
 if(method==='explorer.preview.save'){saved.push(params);if(failSave)throw {code:'CONFLICT',message:'Synthetic conflict'};files[params.relativePath]=atob(params.contentBase64);return preview(params.relativePath);}return {};}};
window.rejectSelection=false;window.selectionDelay=0;
window.addTab=(id)=>{const tab=document.createElement('div');tab.dataset.appShellTabController='right';tab.dataset.tabId=id;const button=document.createElement('button');button.textContent=id;button.setAttribute('aria-selected','false');button.onclick=()=>{nativeClicks.push(id);if(rejectSelection)return;const select=()=>{for(const b of document.querySelectorAll('#tabs button[aria-selected]'))b.setAttribute('aria-selected',String(b===button));document.querySelector('#file-page [role=tabpanel]').dataset.tabId=id;};if(selectionDelay)setTimeout(select,selectionDelay);else select();};const close=document.createElement('button');close.dataset.appShellTabCloseButton='true';close.textContent='Close';close.onclick=()=>{throw Error('Unexpected native close')};tab.append(button,close);document.querySelector('#tabs').append(tab);return tab;};
window.original=addTab('file:local:/C:/Fixture/notes.txt');window.sameName=addTab('file:local:/C:/Fixture/other/notes.txt');
window.nativeChipOpen=()=>{};
window.addLink=(path,chip=false)=>{const a=document.createElement(chip?'span':'a');if(chip){a.dataset.fileReference='true';a.dataset.promptLinkHref='C:/Fixture/'+path;a.dataset.inlineMentionInteractive='';a.setAttribute('role','button');a.tabIndex=0;}else a.href='C:/Fixture/'+path;a.textContent=path;a.onclick=e=>{e.preventDefault();chipClicks++;if(chip)nativeChipOpen(path);};a.onkeydown=a.onkeyup=e=>{if(e.key==='Enter'){chipKeys++;e.preventDefault();if(chip&&e.type==='keydown')nativeChipOpen(path);}};document.querySelector('#message').append(a);return a;};
</script><script>${installedBackgroundFixture(root)}</script><script src="/application.js"></script></body></html>`;
const server=createServer((req,res)=>{res.setHeader('Content-Type',req.url.endsWith('.js')?'text/javascript':'text/html');res.end(req.url==='/application.js'?application:req.url==='/app-initial-fixture.js'?`export const adapter={appActions:{runInPrimaryWindow:async()=>({mode:'dark'})},clientCoordination:{invalidateQueryCache:async()=>({})}};export const service={appServerManagers:{},workspaceFiles:{},appActions:{runInPrimaryWindow:async request=>{window.actionAttempts++;if(window.nativeActionOpen)return window.nativeActionOpen(request.action);throw Error('Synthetic native action refusal');}}};`:html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const labelIndex=process.argv.indexOf('--label'),label=labelIndex<0?'':process.argv[labelIndex+1];
assert.match(label,/^[a-zA-Z0-9_-]*$/);
const out=resolve(root,'artifacts/f58-native-selection',label);mkdirSync(out,{recursive:true});
let browser;const checks=[];let passed=false;
try {
 browser=await launchFixture(`http://127.0.0.1:${server.address().port}`);const ev=e=>browser.evaluate(e);
 const until=async expr=>{for(let i=0;i<150;i++){if(await ev(expr))return;await delay(40);}throw Error('Not ready: '+expr);};
 const check=async(name,expr)=>{const passed=await ev(`Boolean(${expr})`);if(!passed)console.error(await ev(`({errors,nativeClicks,chipClicks,before:window.before,reads:calls.filter(c=>c.method==='explorer.preview'),state:viewer()?.state.activePath,editor:viewer()?.state.editor,visible:viewer()?.getAttribute('data-editor-visible'),pane:viewer()?.hasAttribute('data-editor-pane-open'),native:[...document.querySelectorAll('#file-page [role=tabpanel],#tabs button[aria-selected]')].map(e=>({html:e.outerHTML,rects:e.getClientRects().length,visibility:getComputedStyle(e).visibility,blocked:e.closest('[inert],[hidden],[aria-hidden=true],[data-code-codex-owned]')?.tagName}))})`));assert.equal(passed,true,name);checks.push(name);console.log('PASS '+name);};
 const press=async(expr,count=1)=>{
  const point=await ev(`(()=>{const r=(${expr}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
  for(let clickCount=1;clickCount<=count;clickCount++)
   for(const type of ['mousePressed','mouseReleased'])await browser.command('Input.dispatchMouseEvent',{type,button:'left',clickCount,...point});
 };
 await until(`!![...document.querySelectorAll('[data-state=ready]')].find(e=>e.shadowRoot?.querySelector('[role=treeitem]'))`);
 // Legacy setup uses the fixture-only owner policy and real Edit/input. An
 // absent native marker alone must never enable a production legacy writer.
 await ev(`window.explorer=[...document.querySelectorAll('[data-state=ready]')].find(e=>e.shadowRoot?.querySelector('[role=treeitem]'));
 window.viewer=()=>[...document.querySelectorAll('main [data-code-codex-owned]')].find(e=>Array.isArray(e.state?.tabs));
 window.q=s=>viewer()?.shadowRoot.querySelector(s);
 window.mode=t=>[...viewer().shadowRoot.querySelectorAll('.preview-mode-button')].find(b=>b.textContent===t);
 window.treeRow=path=>explorer.shadowRoot.querySelector('[role=treeitem][data-path="'+path+'"]');
 window.tree=path=>{const row=treeRow(path);if(!row)throw Error('No row '+path);row.click();};
 window.fixtureLegacy=enabled=>document.documentElement.toggleAttribute('data-opswolf-test-legacy-layout',enabled);
 window.productionPolicyActive=()=>!document.documentElement.hasAttribute('data-opswolf-test-legacy-layout');
 window.setupLegacy=()=>{fixtureLegacy(true);document.body.removeAttribute('data-app-shell-shared-local-frame');};
 window.legacyTree=path=>{setupLegacy();tree(path);};
 window.adoptNative=()=>{fixtureLegacy(false);if(!document.body.hasAttribute('data-app-shell-shared-local-frame'))document.body.setAttribute('data-app-shell-shared-local-frame','');viewer().setState(viewer().state);};
 window.resumeFixtureWriter=()=>{fixtureLegacy(true);viewer().setState(viewer().state);};
 window.retainedDraft=()=>viewer()?.state.editor?.draft;
 window.modernRetained=()=>productionPolicyActive()&&document.body.hasAttribute('data-app-shell-shared-local-frame')&&!viewer().hasAttribute('data-editor-visible')&&!viewer().hasAttribute('data-editor-pane-open')&&!q('.code-editor');
 window.choice=c=>document.querySelector('[data-code-codex-close-dialog]')?.shadowRoot.querySelector('[data-choice='+c+']');
 window.setDraft=text=>{const e=q('.code-editor');if(productionPolicyActive()||!e?.getClientRects().length||getComputedStyle(e).visibility!=='visible'||!viewer().hasAttribute('data-editor-visible'))throw Error('Typing requires a visible fixture legacy editor');e.value=text;e.dispatchEvent(new Event('input',{bubbles:true}));};`);
 await until(`!!viewer()`);
 await check('Passive project pins remain metadata without loading fallback files or selecting native tabs',`nativeClicks.length===0&&viewer().state.tabs.length===0&&JSON.parse(localStorage.getItem('code-codex:pinned-files:v1'))['c:/fixture'].includes('notes.txt')&&!calls.some(c=>c.method==='explorer.preview')&&modernRetained()`);
 await ev(`window.readsBefore=calls.filter(c=>c.method==='explorer.preview').length;tree('notes.txt')`);
 await check('Explicit tree open clicks only the original full-path native tab',`nativeClicks.length===1&&nativeClicks[0]===original.dataset.tabId&&calls.filter(c=>c.method==='explorer.preview').length===readsBefore&&original.parentElement.id==='tabs'`);
 await ev(`window.anchor=addLink('notes.txt');anchor.click()`);await delay(30);
 await check('Ordinary chat anchor selects the existing native tab',`nativeClicks.length===2&&chipClicks===0`);
 await ev(`window.chip=addLink('unopened.txt',true);chip.click();chip.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));chip.dispatchEvent(new KeyboardEvent('keyup',{key:'Enter',bubbles:true,cancelable:true}))`);await delay(30);
 await check('Modern unopened file chip retains native click and keyboard ownership',`chipClicks===1&&chipKeys===2&&nativeClicks.length===2&&!calls.some(c=>c.method==='explorer.preview'&&c.params.relativePath==='unopened.txt')`);
 await ev(`window.readsBefore=calls.filter(c=>c.method==='explorer.preview').length;tree('unopened.txt')`);await until(`actionAttempts===1`);await delay(50);
 await check('Modern native action failure never falls back to another OpsWolf pane',`calls.filter(c=>c.method==='explorer.preview').length===readsBefore&&!viewer().state.tabs.some(t=>t.path==='unopened.txt')&&nativeClicks.length===2`);
 await ev(`legacyTree('draft.txt')`);await until(`viewer()?.state.activePath==='draft.txt'&&!!mode('Edit')`);
 await check('Legacy explicit tree destination retains the authenticated OpsWolf fallback',`calls.some(c=>c.method==='explorer.preview'&&c.params.relativePath==='draft.txt')&&nativeClicks.length===2`);
 await ev(`mode('Edit').click();setDraft('keep dirty draft');adoptNative();tree('notes.txt')`);await until(`!!choice('cancel')`);
 await check('Tree selection waits for the dirty-switch dialog',`nativeClicks.length===2&&retainedDraft()==='keep dirty draft'`);
 await ev(`choice('cancel').click()`);await delay(30);
 await check('Cancelled tree switch retains draft and native selection',`nativeClicks.length===2&&retainedDraft()==='keep dirty draft'`);
 await ev(`window.blockedReadCount=calls.filter(c=>c.method==='explorer.preview').length;tree('inaccessible.txt');tree('deleted.txt')`);await delay(80);
 await check('Inaccessible and deleted tree rows cannot prompt or dispatch with a dirty draft',`!choice('cancel')&&nativeClicks.length===2&&actionAttempts===1&&saved.length===0&&calls.filter(c=>c.method==='explorer.preview').length===blockedReadCount&&retainedDraft()==='keep dirty draft'`);
 // Qualification returns before each button runs. A frame check made only
 // after the prompt would miss the intervening ownership change.
 await ev(`tree('notes.txt')`);await until(`!!choice('discard')`);
 await ev(`document.body.removeAttribute('data-app-shell-shared-local-frame');document.body.setAttribute('data-app-shell-shared-local-frame','');choice('discard').click()`);await until(`!choice('discard')`);await delay(80);
 await check('Discard after same-context frame marker churn does not dispatch or release the draft',`nativeClicks.length===2&&actionAttempts===1&&saved.length===0&&retainedDraft()==='keep dirty draft'&&modernRetained()`);
 await ev(`tree('notes.txt')`);await until(`!!choice('save')`);
 await ev(`const main=viewer().parentElement,parent=main.parentElement,next=main.nextSibling;main.remove();parent.insertBefore(main,next);choice('save').click()`);await until(`!choice('save')`);await delay(80);
 await check('Save after same-context native main remount cannot write or dispatch the stale switch',`nativeClicks.length===2&&actionAttempts===1&&saved.length===0&&files['draft.txt']==='draft baseline'&&retainedDraft()==='keep dirty draft'&&modernRetained()`);
 await ev(`window.dirtyChip=addLink('notes.txt',true);dirtyChip.click()`);await until(`!!choice('cancel')`);
 await check('Dirty modern chip waits for the OpsWolf guard instead of its native handler',`chipClicks===1&&nativeClicks.length===2&&retainedDraft()==='keep dirty draft'`);
 await ev(`choice('cancel').click()`);await until(`!choice('cancel')`);await delay(30);
 await ev(`failSave=true;anchor.click()`);await until(`!!choice('save')`);await ev(`choice('save').click()`);await until(`!viewer().state.editor.saving`);await delay(30);
 await check('Save conflict blocks native anchor selection and retains the draft',`nativeClicks.length===2&&retainedDraft()==='keep dirty draft'&&files['draft.txt']==='draft baseline'`);
 await ev(`failSave=false;anchor.click()`);await until(`!!choice('save')`);await ev(`choice('save').click()`);await until(`nativeClicks.length===3`);
 await check('Verified save precedes native selection without changing native buffer or composer',`files['draft.txt']==='keep dirty draft'&&saved.length===2&&document.querySelector('#native-buffer').textContent==='Keep native unsaved buffer'&&document.querySelector('#composer').value==='Keep unsent composer'`);
 await check('Successful native handoff releases the fallback writer and pane',`!viewer().state.editor&&!viewer().hasAttribute('data-editor-pane-open')&&modernRetained()`);
 await ev(`window.duplicate=addTab(original.dataset.tabId)`);
 await check('Duplicate full-path tabs fail closed',`!nativeTabs.existingNativeFileTab(explorer,context,'notes.txt')`);
 await ev(`duplicate.remove();original.hidden=true`);
 await check('Hidden tab and path escapes are unavailable',`!nativeTabs.existingNativeFileTab(explorer,context,'notes.txt')&&!nativeTabs.existingNativeFileTab(explorer,context,'../notes.txt')`);
 await ev(`original.hidden=false;window.old=original;original.remove();window.replacement=addTab('text-editor:local:C:/Fixture/notes.txt')`);
 await check('Replacement resolves a fresh native button',`nativeTabs.selectExistingNativeFileTab(explorer,context,'notes.txt')&&nativeClicks.length===4&&!old.isConnected`);
 await check('Other roots and stale chat identity cannot select native tabs',`!nativeTabs.selectExistingNativeFileTab(explorer,{...context,rootPath:'C:/Other'},'notes.txt')&&!nativeTabs.selectExistingNativeFileTab(explorer,{...context,threadId:'other_thread_001'},'notes.txt')`);
 await ev(`setupLegacy();window.before=chipClicks;chip.click()`);await until(`viewer().state.tabs.some(t=>t.path==='unopened.txt'&&t.kind==='text')`);
 await check('Legacy file chips retain the OpsWolf route',`chipClicks===before&&calls.some(c=>c.method==='explorer.preview'&&c.params.relativePath==='unopened.txt')&&errors.length===0`);
 // Exercise the registered explorer/controller path, rather than calling the
 // native helper directly: first create a legacy fallback writer before adopting native ownership.
 await ev(`replacement.hidden=true;legacyTree('notes.txt')`);
 await until(`viewer().state.activePath==='notes.txt'&&!!mode('Edit')`);
 await ev(`mode('Edit').click();adoptNative();replacement.hidden=false;sameName.querySelector('button').click();rejectSelection=true;window.clicksBefore=nativeClicks.length;tree('notes.txt')`);
 await delay(1800);
 await check('Unaccepted native selection retains the same-file clean draft state while the legacy pane stays hidden',`nativeClicks.length===clicksBefore+1&&viewer().state.editor?.path==='notes.txt'&&modernRetained()&&retainedDraft()==='notes baseline'`);
 await ev(`rejectSelection=false;selectionDelay=200;tree('notes.txt')`);await delay(50);
 await check('Legacy draft state is retained without a visible writer while native selection is pending',`viewer().state.editor?.path==='notes.txt'&&modernRetained()`);
 await until(`!viewer().state.editor&&!viewer().hasAttribute('data-editor-visible')`);
 await check('Validated delayed selection releases the clean same-file writer, retaining its pin and tab',`replacement.querySelector('[aria-selected=true]')&&viewer().state.tabs.some(t=>t.path==='notes.txt')&&JSON.parse(localStorage.getItem('code-codex:pinned-files:v1'))['c:/fixture'].includes('notes.txt')&&!q('.code-editor')`);
 await ev(`replacement.hidden=true;legacyTree('notes.txt')`);await until(`!!mode('Edit')&&viewer().hasAttribute('data-editor-visible')`);
 await ev(`mode('Edit').click();setDraft('same-file dirty draft');adoptNative();replacement.hidden=false;window.clicksBefore=nativeClicks.length;tree('notes.txt')`);await until(`!!choice('cancel')`);
 await ev(`choice('cancel').click()`);await delay(30);
 await check('Same-file dirty cancellation retains draft state without native selection or a second pane',`nativeClicks.length===clicksBefore&&retainedDraft()==='same-file dirty draft'&&modernRetained()`);
 await ev(`selectionDelay=0;sameName.querySelector('button').click();rejectSelection=true;tree('notes.txt')`);await until(`!!choice('discard')`);await ev(`choice('discard').click()`);await delay(1800);
 await check('Discard approval does not release retained draft state when native selection fails',`retainedDraft()==='same-file dirty draft'&&viewer().state.editor?.path==='notes.txt'&&modernRetained()`);
 await ev(`rejectSelection=false;selectionDelay=0;tree('notes.txt')`);await until(`!!choice('discard')`);await ev(`choice('discard').click()`);
 await until(`!viewer().state.editor&&!viewer().hasAttribute('data-editor-visible')`);
 await check('Accepted same-file discard releases only the fallback writer',`files['notes.txt']==='notes baseline'&&document.querySelector('#native-buffer').textContent==='Keep native unsaved buffer'&&document.querySelector('#composer').value==='Keep unsent composer'&&errors.length===0`);
 await ev(`replacement.hidden=true;legacyTree('notes.txt')`);await until(`!!mode('Edit')&&viewer().hasAttribute('data-editor-visible')`);
 await ev(`mode('Edit').click();adoptNative();replacement.hidden=false;sameName.querySelector('button').click();selectionDelay=200;tree('notes.txt')`);await delay(50);
 await ev(`resumeFixtureWriter()`);await until(`!!q('.code-editor')&&viewer().hasAttribute('data-editor-visible')`);await ev(`setDraft('typed during native selection')`);await delay(250);
 await check('New typing invalidates pending native selection even when its matching panel arrives',`retainedDraft()==='typed during native selection'&&viewer().hasAttribute('data-editor-visible')&&document.querySelector('#file-page [role=tabpanel]').dataset.tabId===replacement.dataset.tabId`);
 await ev(`adoptNative();selectionDelay=0;rejectSelection=true;sameName.querySelector('button').setAttribute('aria-selected','true');replacement.querySelector('button').setAttribute('aria-selected','false');document.querySelector('#file-page [role=tabpanel]').dataset.tabId=sameName.dataset.tabId;tree('notes.txt')`);await until(`!!choice('save')`);await ev(`choice('save').click()`);await delay(1800);
 await check('Verified save retains clean draft state with no second pane if native selection is refused',`files['notes.txt']==='typed during native selection'&&viewer().state.editor?.path==='notes.txt'&&modernRetained()&&retainedDraft()===files['notes.txt']`);
 await ev(`rejectSelection=false;tree('notes.txt')`);await until(`!viewer().state.editor&&!viewer().hasAttribute('data-editor-visible')`);
 await check('Retry after refused selection releases the saved fallback without another save',`saved.length===3&&document.querySelector('#native-buffer').textContent==='Keep native unsaved buffer'&&document.querySelector('#composer').value==='Keep unsent composer'&&errors.length===0`);
 await ev(`window.notesChip=addLink('notes.txt',true);window.openClean=()=>{replacement.hidden=true;legacyTree('notes.txt');};openClean()`);await until(`!!mode('Edit')&&viewer().hasAttribute('data-editor-visible')`);
 await ev(`mode('Edit').click();adoptNative();replacement.hidden=false;sameName.querySelector('button').click();window.chipsBefore=chipClicks;window.clicksBefore=nativeClicks.length;notesChip.click()`);await delay(1800);
 await check('Refused native-owned chip keeps its handler and retained clean draft without a second pane',`chipClicks===chipsBefore+1&&nativeClicks.length===clicksBefore&&viewer().state.editor?.path==='notes.txt'&&modernRetained()`);
 await ev(`nativeChipOpen=()=>sameName.querySelector('button').click();notesChip.click()`);await delay(1800);
 await check('Unrelated native chip selection preserves retained draft state',`viewer().state.editor?.path==='notes.txt'&&modernRetained()`);
 await ev(`nativeChipOpen=()=>replacement.querySelector('button').click();selectionDelay=200;notesChip.click()`);await delay(50);
 await check('Native chip keeps retained draft state until its accepted delayed selection',`viewer().state.editor?.path==='notes.txt'&&modernRetained()`);
 await until(`!viewer().state.editor&&!viewer().hasAttribute('data-editor-visible')`);
 await check('Accepted native-owned click retires the clean fallback writer',`chipClicks===chipsBefore+3&&nativeClicks.length===clicksBefore+2`);
 await ev(`selectionDelay=0;openClean()`);await until(`!!mode('Edit')&&viewer().hasAttribute('data-editor-visible')`);
 await ev(`mode('Edit').click();adoptNative();replacement.hidden=false;sameName.querySelector('button').click();window.keysBefore=chipKeys;window.clicksBefore=nativeClicks.length;notesChip.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));notesChip.dispatchEvent(new KeyboardEvent('keyup',{key:'Enter',bubbles:true,cancelable:true}))`);
 await until(`!viewer().state.editor&&!viewer().hasAttribute('data-editor-visible')`);
 await check('Native-owned keyboard activation preserves both handlers and observes one accepted open',`chipKeys===keysBefore+2&&nativeClicks.length===clicksBefore+1`);
 await ev(`openClean()`);await until(`!!mode('Edit')&&viewer().hasAttribute('data-editor-visible')`);
 await ev(`mode('Edit').click();adoptNative();replacement.hidden=false;sameName.querySelector('button').click();selectionDelay=200;notesChip.click()`);await delay(50);await ev(`resumeFixtureWriter()`);await until(`!!q('.code-editor')&&viewer().hasAttribute('data-editor-visible')`);await ev(`setDraft('new draft during native chip')`);await delay(250);
 await check('Native-owned chip acceptance preserves newer typing with the native frame still present',`retainedDraft()==='new draft during native chip'&&viewer().hasAttribute('data-editor-visible')&&document.querySelector('#file-page [role=tabpanel]').dataset.tabId===replacement.dataset.tabId&&files['notes.txt']==='typed during native selection'&&errors.length===0`);
 // Links inside the old document and chat citations must use the same retained
 // draft transaction as tree opens; an outer discard guard used to clear first.
 await ev(`adoptNative();selectionDelay=0;window.failedOpenCount=actionAttempts;viewer().dispatchEvent(new CustomEvent('cle-main-preview-open-link',{detail:{sourcePath:'notes.txt',href:'./unopened.txt'}}))`);await until(`!!choice('discard')`);await ev(`choice('discard').click()`);await until(`actionAttempts>failedOpenCount`);await delay(50);
 await check('Document-link discard retains the draft when native opening fails',`retainedDraft()==='new draft during native chip'&&viewer().state.editor?.path==='notes.txt'&&modernRetained()`);
 await ev(`window.failedOpenCount=actionAttempts;const link=document.createElement('a');link.href='codex://code-codex/cite?data='+encodeURIComponent(JSON.stringify({v:1,ranges:[{path:'C:/Fixture/unopened.txt',startLine:1,endLine:1}]}));document.querySelector('#message').append(link);link.click();link.remove()`);await until(`!!choice('discard')`);await ev(`choice('discard').click()`);await until(`actionAttempts>failedOpenCount`);await delay(50);
 await check('Chat-citation discard retains the draft when native opening fails',`retainedDraft()==='new draft during native chip'&&viewer().state.editor?.path==='notes.txt'&&modernRetained()&&errors.length===0`);
 await ev(`selectionDelay=0;window.nativeActionOpen=action=>{if(action.type!=='windows.tabs.open'||action.placement!=='right'||action.threadId!==context.threadId)throw Error('Wrong native action');const tab=addTab('text-editor:local:'+action.target.path);tab.querySelector('button').click();return {status:'opened',placement:'right'};};window.newOpenReads=calls.filter(c=>c.method==='explorer.preview').length;tree('unopened.txt')`);await until(`!!choice('save')`);
 await check('New native tab creation waits for the existing dirty draft guard',`!nativeTabs.existingNativeFileTab(explorer,context,'unopened.txt')&&retainedDraft()==='new draft during native chip'`);
 await ev(`choice('save').click()`);await until(`!!nativeTabs.selectedNativeFileTab(explorer,context,'unopened.txt')?.panel&&!viewer().state.editor&&!viewer().hasAttribute('data-editor-visible')`);
 await check('Unopened tree file creates an accepted native tab and releases the old pane',`files['notes.txt']==='new draft during native chip'&&calls.filter(c=>c.method==='explorer.preview').length===newOpenReads&&document.querySelector('#composer').value==='Keep unsent composer'`);
 // A newer citation cancels the previous transaction even while its host RPC
 // is unresolved. The old RPC may settle later, but cannot retire a new draft.
 await ev(`window.cite=path=>{const a=document.createElement('a');a.href='codex://code-codex/cite?data='+encodeURIComponent(JSON.stringify({v:1,ranges:[{path:'C:/Fixture/'+path,startLine:1,endLine:1}]}));document.querySelector('#message').append(a);a.click();a.remove();};window.nativeActionOpen=action=>{if(action.target.path.endsWith('/deferred.txt'))return new Promise(r=>window.releaseDeferred=r);const tab=addTab('text-editor:local:'+action.target.path);tab.querySelector('button').click();return {status:'opened'};};cite('deferred.txt')`);await until(`!!window.releaseDeferred`);
 await ev(`cite('newest.txt')`);await until(`!!nativeTabs.selectedNativeFileTab(explorer,context,'newest.txt')?.panel`);
 await check('Replacing a pending citation releases its transaction and opens the newest native target',`!nativeTabs.existingNativeFileTab(explorer,context,'deferred.txt')&&modernRetained()&&document.querySelector('#composer').value==='Keep unsent composer'`);
 await ev(`releaseDeferred({status:'opened'});`);await delay(100);
 await check('Late completion of cancelled native citation cannot release or reopen fallback state',`!!nativeTabs.selectedNativeFileTab(explorer,context,'newest.txt')?.panel&&!viewer().state.editor&&errors.length===0`);
 await ev(`window.treeShell=treeRow('notes.txt').closest('[role=tree]');window.treePointerEvents=[];
 for(const event of ['click','dblclick'])treeShell.addEventListener(event,e=>{if(e.isTrusted)treePointerEvents.push({event,detail:e.detail,path:e.target.closest('[role=treeitem]')?.dataset.path});},true);
 window.before={clicks:nativeClicks.length,actions:actionAttempts,reads:calls.filter(c=>c.method==='explorer.preview').length};`);
 await press(`treeRow('notes.txt')`,2);await delay(200);
 const doubleClick=await ev(`({events:treePointerEvents,selected:nativeTabs.selectedNativeFileTab(explorer,context)?.path,clicks:nativeClicks.length-before.clicks,actions:actionAttempts-before.actions,oldClose:!!explorer.shadowRoot.querySelector('.disable')})`);
 console.log('Physical tree double-click:',JSON.stringify(doubleClick));
 await check('Physical double-click selects an existing native file and keeps chat in main',`treePointerEvents.some(e=>e.detail===2&&e.path==='notes.txt')&&!!nativeTabs.selectedNativeFileTab(explorer,context,'notes.txt')?.panel&&nativeClicks.length>before.clicks&&actionAttempts===before.actions&&document.querySelector('#composer').value==='Keep unsent composer'&&modernRetained()`);
 await ev(`window.nativeActionOpen=action=>{
   if(action.type!=='windows.tabs.open'||action.placement!=='right'||action.threadId!==context.threadId||Object.keys(action.target).sort().join(',')!=='path,type')throw Error('Unexpected tree file action');
   const preview=action.target.path.endsWith('/figure.png');
   if(!preview&&!action.target.path.endsWith('/source.ts'))throw Error('Synthetic unsupported format');
   const tab=addTab((preview?'file':'text-editor')+':local:'+action.target.path);tab.querySelector('button').click();
   const panel=document.querySelector('#file-page [role=tabpanel]');panel.dataset.fixtureNativePresentation=preview?'preview':'source';
   return {status:'opened'};
 };window.contextPreview=path=>{
   treeRow(path).dispatchEvent(new MouseEvent('contextmenu',{button:2,bubbles:true,cancelable:true,clientX:150,clientY:220}));
   explorer.shadowRoot.querySelector('[data-action="preview"]').click();
 };`);
 await press(`treeRow('figure.png')`,2);
 await until(`!!nativeTabs.selectedNativeFileTab(explorer,context,'figure.png')?.panel`);
 await check('Physical double-click creates a native preview-only tab using the host presentation',`nativeTabs.selectedNativeFileTab(explorer,context,'figure.png').panel.dataset.fixtureNativePresentation==='preview'&&actionAttempts>before.actions&&calls.filter(c=>c.method==='explorer.preview').length===before.reads&&modernRetained()`);
 await ev(`contextPreview('source.ts')`);await until(`!!nativeTabs.selectedNativeFileTab(explorer,context,'source.ts')?.panel`);
 await check('Tree context-menu Preview creates a native source tab when the host supplies Source',`nativeTabs.selectedNativeFileTab(explorer,context,'source.ts').panel.dataset.fixtureNativePresentation==='source'&&calls.filter(c=>c.method==='explorer.preview').length===before.reads&&modernRetained()`);
 await ev(`window.unsupportedBefore=actionAttempts;contextPreview('unsupported.abc')`);await until(`actionAttempts===unsupportedBefore+1`);await delay(100);
 await check('Host refusal leaves the existing tab and chat in place without a fallback writer',`!nativeTabs.existingNativeFileTab(explorer,context,'unsupported.abc')&&!!nativeTabs.selectedNativeFileTab(explorer,context,'source.ts')?.panel&&calls.filter(c=>c.method==='explorer.preview').length===before.reads&&document.querySelector('#composer').value==='Keep unsent composer'&&modernRetained()`);
 await check('Tree header has a collapse arrow and no separate dismissal button',`!!explorer.shadowRoot.querySelector('.collapse')&&!explorer.shadowRoot.querySelector('.disable')`);
 await press(`explorer.shadowRoot.querySelector('.collapse')`);
 await check('Collapse arrow keeps the tree mounted and exposes its reopen strip',`explorer.isConnected&&explorer.dataset.collapsed==='true'&&explorer.shadowRoot.querySelector('.collapsed-tab').getClientRects().length`);
 await press(`explorer.shadowRoot.querySelector('.collapsed-tab')`);
 await check('Reopen strip restores the existing tree',`explorer.isConnected&&explorer.dataset.collapsed==='false'&&treeRow('source.ts')`);
 await ev(`window.treeMenu=()=>{document.querySelector('#code-codex-application-menu-trigger').click();return document.querySelector('#code-codex-application-menu-popup [role=menuitem]');};treeMenu().click()`);
 await check('OpsWolf dropdown still hides the tree without dismissing it',`explorer.isConnected&&explorer.dataset.collapsed==='true'`);
 await ev(`treeMenu().click()`);
 await check('OpsWolf dropdown still reopens the tree and leaves the native file selected',`explorer.isConnected&&explorer.dataset.collapsed==='false'&&!!nativeTabs.selectedNativeFileTab(explorer,context,'source.ts')?.panel&&document.querySelector('#composer').value==='Keep unsent composer'`);
 passed=true;console.log(JSON.stringify({passed,checks},null,2));
} finally {
 writeFileSync(resolve(out,'report.json'),JSON.stringify({passed,checks,source,applicationSha256:hash(application),
  sourceUnchanged:source.every(item=>hash(readFileSync(resolve(root,item.path)))===item.sha256),limits:['Registered production explorer/controllers with synthetic bridge IO and public native DOM; no desktop/live-host acceptance.','An explicit test-bundle owner policy enables real visible legacy Edit/input in the exact fixture context. Native operations begin with the original policy restored. The two typing races use the local policy to drive real input while their original native frame stays valid.','Native discovery/action wait is bounded separately from the 1.5 second matching-panel receipt; refused/cancelled opens retain the original draft.']},null,2)+'\n');
 if(browser)await browser.close();await new Promise(r=>server.close(r));await stop();
}
