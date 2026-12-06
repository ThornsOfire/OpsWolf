import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {build,stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture,delay} from './browser-fixture.mjs';
import {installedBackgroundFixture} from './background-package-fixture.mjs';

const root=resolve(import.meta.dirname,'..'),labelIndex=process.argv.indexOf('--label');
const label=labelIndex<0?'':process.argv[labelIndex+1];
assert.match(label,/^[a-zA-Z0-9_-]*$/);
const out=resolve(root,'artifacts/f58-native-tools/integration',label);
mkdirSync(out,{recursive:true});
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const source=['app/explorer-element.ts','app/main-preview-element.ts','features/workspace/preview-workspace.ts',
 'features/preview/native-file-tools.ts','features/preview/compact-native-header.ts','features/preview/native-panel-owner.ts',
 'host/native-file-tabs.ts','inject.ts'].map(path=>'packages/explorer-ui/src/'+path).concat('scripts/test-native-preview-integration.mjs')
 .map(path=>({path,sha256:hash(readFileSync(resolve(root,path)))}));
const application=(await build({bundle:true,write:false,format:'iife',target:'chrome120',
 stdin:{loader:'ts',resolveDir:resolve(root,'packages/explorer-ui/src'),contents:`import {NativeFileTools} from './features/preview/native-file-tools';
 // Observe the real controller solely to exercise its explicit auxiliary API.
 // No routing, qualification, reader, transport or persistence behavior changes.
 const start=NativeFileTools.prototype.start;
 NativeFileTools.prototype.start=function(){window.fixtureNativeTools=this;return start.call(this);};
 void import('./index');`},
 loader:{'.png':'dataurl','.webp':'dataurl'},
 define:{__CODE_CODEX_VERSION__:'"fixture"',__CODE_CODEX_PLUGIN_CATALOG__:'[]',__CODE_CODEX_STARTUP_EXAMPLES__:'[]',
 __CODE_CODEX_PIXEL_SCULPT_IMAGE__:'""',__CODE_CODEX_STARTUP_TRANSITION_CSS__:'""',__CODE_CODEX_PPT_WORKER_SOURCE__:'""',
 __CODE_CODEX_PPT_WASM_BASE64__:'""',__CODE_CODEX_PPT_VIEWER_STYLES__:'""'},
})).outputFiles[0].contents;
const html=`<!doctype html><html data-theme="dark"><meta charset="utf-8"><link rel="modulepreload" href="/app-initial-fixture.js"><style>
*{box-sizing:border-box}body{margin:0;display:flex;height:100vh;font:13px sans-serif}nav{width:50px;flex:none}aside{width:160px;flex:none}[data-app-shell-workspace-row]{display:flex;flex:1;min-width:0}._Workspace_new{display:contents}._MainContentClip_new{display:flex;flex:1;min-width:0}main{position:relative;flex:1;display:flex;flex-direction:column}header{height:40px}._WorkspaceContent_new{flex:1;display:flex;min-height:0}[data-app-shell-workspace-layout]{flex:1;display:flex;flex-direction:column}article{flex:1}#chat-page{flex:1;min-width:0}textarea{width:90%;height:80px}#file-page{width:420px;flex:none;height:100vh;display:flex;flex-direction:column}#file-page>header{flex:none}#panel{flex:1;min-height:0}.column{display:flex;height:100%;min-height:0;flex-direction:column}.native-header{position:relative;display:flex;flex:0 0 auto;height:42px}.native-body{position:relative;flex:1;min-height:0;min-width:0}.buffer-wrap{position:absolute;inset:0}#native-buffer{height:100%;overflow:auto}
</style><body data-app-shell-shared-local-frame><nav data-app-navigation-rail="true"><button data-sidebar-destination="builtin:home" aria-current="page">Home</button></nav><button hidden data-app-shell-sidebar-trigger></button>
<div data-app-shell-workspace-row="true"><aside class="app-shell-left-panel"><button data-app-action-sidebar-thread-active="true" data-app-action-sidebar-thread-host-id="local" data-app-action-sidebar-thread-kind="local" data-app-action-sidebar-thread-id="local:thread_fixture_001">Fixture</button></aside><div data-app-shell-active-page="true" id="chat-page"><div class="_Workspace_new" data-app-shell-page-surface="true"><header data-app-shell-titlebar><span data-app-shell-titlebar-content>Chat</span></header><div class="_MainContentClip_new"><main data-app-shell-main-surface="default"><div class="_WorkspaceContent_new"><div data-app-shell-workspace-layout="split"><article data-response-annotation-conversation="thread_fixture_001" id="message"></article><div data-thread-scroll-footer data-codex-composer-root><div data-above-composer-conversation-id="thread_fixture_001"><textarea id="composer">Keep unsent chat</textarea></div></div></div></div></main></div></div></div></div>
<div data-app-shell-active-page="true" id="file-page"><header data-app-shell-titlebar><div id="tab" data-app-shell-tab-controller="right" data-tab-id="text-editor:local:C:/Fixture/notes.txt"><button aria-selected="true">notes.txt</button><button data-app-shell-tab-close-button>Close</button></div></header><div id="panel" role="tabpanel" data-app-shell-tab-panel-controller="right" data-tab-id="text-editor:local:C:/Fixture/notes.txt"><div class="column h-full"><div id="column" class="column h-full"><div class="native-header"><button id="native-save">Native control</button></div><div class="native-body"><div class="buffer-wrap"><div id="native-buffer" role="textbox" contenteditable="true">Native unsaved text</div></div></div></div></div></div></div>
<script>
window.errors=[];addEventListener('error',e=>errors.push(e.message));addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
window.calls=[];window.nativeClicks=0;window.nativeTabClicks=0;window.actionAttempts=0;window.waitReads=false;window.finishRead=undefined;window.files={'notes.txt':'Saved disk text','other.txt':'Second saved file'};
window.context={rootPath:'C:/Fixture',threadId:'thread_fixture_001'};
localStorage.clear();localStorage.setItem('code-codex:pinned-files:v1',JSON.stringify({'c:/fixture':['notes.txt','other.txt']}));
window.__CODE_CODEX_BOOTSTRAP__={token:'fixture',codexVersion:'26.1120.5083.0',supported:true};
if(location.pathname==='/drawer'||location.pathname==='/unknown'){
 const row=document.querySelector('[data-app-shell-workspace-row]');
 const frame=document.createElement('div');frame.id='scoped-frame';frame.style.display='contents';
 frame.append(document.querySelector('#chat-page'),document.querySelector('#file-page'));row.append(frame);
 document.body.removeAttribute('data-app-shell-shared-local-frame');
 if(location.pathname==='/drawer')frame.setAttribute('data-app-shell-shared-local-frame','');
 window.__CODE_CODEX_BOOTSTRAP__.forceDrawer=true;
}
window.__codeCodex={request:async({method,params})=>{calls.push({method,params});
 if(method==='explorer.settings.get'||method==='explorer.settings.set')return {collapsed:false,panelWidth:260};
 if(method==='explorer.context')return {...context,projectName:'Fixture',rootName:'Fixture',compatible:true};
 if(method==='explorer.list')return {entries:Object.keys(files).map(name=>({name,relativePath:name,kind:'file'}))};
 if(method==='explorer.preview'){if(waitReads)await new Promise(r=>finishRead=r);return {kind:'text',text:files[params.relativePath],sizeBytes:files[params.relativePath].length,truncated:false,editable:true,version:'a'.repeat(64),lineEnding:'lf'};}
 if(method==='explorer.preview.save')throw Error('Unexpected OpsWolf save');return {};}};
window.select=path=>{const id='text-editor:local:C:/Fixture/'+path;document.querySelector('#tab').dataset.tabId=id;document.querySelector('#panel').dataset.tabId=id;};
document.querySelector('#native-save').onclick=()=>nativeClicks++;
window.nativeBuffer=document.querySelector('#native-buffer');window.nativeParent=nativeBuffer.parentElement;
window.originalTab=document.querySelector('#tab');window.originalPanel=document.querySelector('#panel');
originalTab.querySelector('button[aria-selected]').onclick=()=>nativeTabClicks++;
</script><script>${installedBackgroundFixture(root)}</script><script src="/application.js"></script></body></html>`;
const service=`export const service={appServerManagers:{},workspaceFiles:{},appActions:{runInPrimaryWindow:async request=>{window.actionAttempts++;if(request.action.type!=='windows.tabs.open'||request.action.placement!=='right')throw Error('Wrong action');window.select(request.action.target.path.split('/').at(-1));return {};}}};`;
const server=createServer((req,res)=>{res.setHeader('Content-Type',req.url.endsWith('.js')?'text/javascript':'text/html');res.end(req.url==='/application.js'?application:req.url==='/app-initial-fixture.js'?service:html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;const report={passed:false,source,applicationSha256:hash(application),checks:[],limits:['Actual registered explorer, native tools, reader and bridge request composition with no ownership override. Synthetic native DOM and authenticated request transport; test-only instance capture invokes the explicit auxiliary API without changing policy.','No native app save/autosave, installed plugin rendering or physical desktop acceptance.']};
try{
 browser=await launchFixture(`http://127.0.0.1:${server.address().port}`);const ev=e=>browser.evaluate(e);
 const until=async e=>{for(let i=0;i<150;i++){if(await ev(e))return;await delay(40);}throw Error('Not ready: '+e);};
 const check=async(name,e)=>{const ok=await ev(`Boolean(${e})`);report.checks.push({name,passed:ok});console.log((ok?'PASS ':'FAIL ')+name);assert.equal(ok,true,name);};
 await until(`!!document.querySelector('[data-code-codex-owned="native-file-surface"]')`);
 await ev(`window.tools=()=>document.querySelector('[data-code-codex-owned="native-file-surface"]');window.q=s=>tools()?.shadowRoot.querySelector(s);window.reader=()=>q('.preview')?.firstElementChild;window.showAux=()=>fixtureNativeTools.showPreview(document.querySelector('#panel').dataset.tabId.split('C:/Fixture/')[1]);window.closeAux=()=>q('.close-preview').click();window.explorer=[...document.querySelectorAll('[data-state=ready]')].find(e=>e.shadowRoot?.querySelector('[role=treeitem]'));window.chatWidth=document.querySelector('#chat-page').getBoundingClientRect().width;`);
 await check('Native surface attaches without the retired pin bar, everyday preview or E',`!q('.pins')&&!q('.pin')&&!q('.toggle')&&q('.bar').hidden&&JSON.parse(localStorage.getItem('code-codex:pinned-files:v1'))['c:/fixture'].length===2&&!document.querySelector('[data-code-codex-editor-control]')&&calls.filter(c=>c.method==='explorer.preview').length===0`);
 await check('Legacy tree edit toggle is hidden and disabled on the modern host',`explorer.shadowRoot.querySelector('.edit-mode-toggle').hidden&&explorer.shadowRoot.querySelector('.edit-mode-toggle').disabled`);
 await ev(`showAux()`);await until(`reader()?.state.tabs[0]?.kind==='text'`);
 await check('Saved preview reads through authenticated bridge without replacing native unsaved text',`reader().state.tabs[0].text==='Saved disk text'&&!reader().state.editor&&nativeBuffer.textContent==='Native unsaved text'&&nativeBuffer.parentElement===nativeParent&&calls.some(c=>c.method==='explorer.preview'&&c.params.relativePath==='notes.txt')`);
 await check('Reader occupies normal flow inside file tab and preserves chat width',`document.querySelector('#column').children[1]===tools()&&document.querySelector('#chat-page').getBoundingClientRect().width===chatWidth&&nativeBuffer.getBoundingClientRect().height>200&&!reader().hasAttribute('data-editor-pane-open')`);
 await check('Reader has no Edit, Save, E or competing tab controls',`![...reader().shadowRoot.querySelectorAll('button')].some(b=>['Edit','Save','E'].includes(b.textContent.trim()))&&reader().shadowRoot.querySelectorAll('[role=tab]').length===0&&!reader().shadowRoot.querySelector('textarea,[contenteditable=true]')`);
 await ev(`window.readsBefore=calls.length;window.oldAnnotation=document.querySelector('[data-response-annotation-conversation]');oldAnnotation.setAttribute('data-response-annotation-conversation','different_thread');reader().dispatchEvent(new CustomEvent('cle-main-preview-open-link',{detail:{sourcePath:'notes.txt',href:'./other.txt'}}));reader().dispatchEvent(new CustomEvent('cle-main-preview-citation',{bubbles:true,detail:{action:'queue',citation:{path:'notes.txt',startLine:1,endLine:1,quote:'Saved disk text'}}}));oldAnnotation.setAttribute('data-response-annotation-conversation',context.threadId);`);await delay(80);
 await check('Stale reader link and citation are rejected before scheduled cleanup',`document.querySelector('#panel').dataset.tabId.endsWith('/notes.txt')&&!document.querySelector('[data-code-codex-citation-group]')&&reader().state.activePath==='notes.txt'`);
 await ev(`window.writeEvents=0;reader().addEventListener('cle-main-preview-save',()=>writeEvents++);reader().addEventListener('cle-main-preview-draft',()=>writeEvents++);reader().setState({...reader().state,editor:{path:'notes.txt',draft:'Injected draft',saving:false}});reader()._dispatchPathEvent('cle-main-preview-save',{path:'notes.txt'});`);
 await check('Explicit embedded mode rejects editor state and write dispatch',`!reader().state.editor&&!reader().shadowRoot.querySelector('textarea,[contenteditable=true]')&&writeEvents===0&&!calls.some(c=>c.method==='explorer.preview.save')`);
 await ev(`nativeBuffer.focus();document.querySelector('#native-save').click()`);
 await check('Native handlers remain intact and prior bookmark storage is preserved',`nativeClicks===1&&nativeBuffer.isContentEditable&&JSON.parse(localStorage.getItem('code-codex:pinned-files:v1'))['c:/fixture'].includes('notes.txt')`);
 await ev(`closeAux();waitReads=true;showAux()`);await until(`!!window.finishRead`);
 await ev(`window.oldReader=reader();select('other.txt')`);await until(`!oldReader.isConnected`);
 await ev(`finishRead();waitReads=false`);await delay(80);
 await check('Selection change disposes reader and rejects delayed saved-file response',`!oldReader.isConnected&&!q('.preview')&&nativeBuffer.textContent==='Native unsaved text'&&document.querySelector('#composer').value==='Keep unsent chat'`);
 await ev(`showAux()`);await until(`reader()?.state.tabs[0]?.text==='Second saved file'`);
 await check('Next native file gets its own fresh read-only reader',`reader().state.activePath==='other.txt'&&reader()!==oldReader&&q('.slot').getAttribute('aria-label')==='Saved file preview'`);
 await ev(`reader().dispatchEvent(new CustomEvent('cle-main-preview-open-link',{detail:{sourcePath:'other.txt',href:'file:///C:/Fixture/other.txt#L999-L999'}}))`);await delay(100);
 await ev(`reader().dispatchEvent(new CustomEvent('cle-main-preview-open-link',{detail:{sourcePath:'other.txt',href:'./notes.txt#section'}}))`);
 await until(`document.querySelector('#panel').dataset.tabId.endsWith('/notes.txt')&&explorer.shadowRoot.querySelector('.live-region').textContent.includes('Heading navigation is not available')`);
 await check('Cross-file heading link selects native file and reports unsupported heading navigation',`document.querySelector('#panel').dataset.tabId.endsWith('/notes.txt')&&!reader()&&document.querySelector('#chat-page').getBoundingClientRect().width===chatWidth`);
 await delay(1700);
 await check('New document link cancels pending native citation navigation',`explorer.shadowRoot.querySelector('.live-region').textContent.includes('Heading navigation is not available')&&document.querySelector('#panel').dataset.tabId.endsWith('/notes.txt')`);
 await ev(`document.querySelector('#tab').dataset.tabId='browser:synthetic';document.querySelector('#panel').dataset.tabId='browser:synthetic'`);await until(`!tools()`);
 await check('Browser tab removes file tools without changing browser/chat presentation',`nativeBuffer.parentElement===nativeParent&&document.querySelector('#chat-page').getBoundingClientRect().width===chatWidth&&!document.querySelector('main [data-editor-pane-open]')`);
 await check('No writes or browser errors',`!calls.some(c=>c.method==='explorer.preview.save')&&errors.length===0`);

 // New document lifecycles exercise production policy before any native
 // marker has been seen, then from a drawer outside the exact native frame.
 const start=async path=>{
  await browser.close();browser=undefined;
  browser=await launchFixture(`http://127.0.0.1:${server.address().port}${path}`);
  await until(`!![...document.querySelectorAll('[data-state=ready]')].find(e=>e.shadowRoot?.querySelector('[role=treeitem]'))&&!!document.querySelector('main code-codex-main-preview-vfixture')`);
  await ev(`window.explorer=[...document.querySelectorAll('[data-state=ready]')].find(e=>e.shadowRoot?.querySelector('[role=treeitem]'));
   window.preview=()=>document.querySelector('main code-codex-main-preview-vfixture');
   window.openTree=path=>{const row=[...explorer.shadowRoot.querySelectorAll('[role=treeitem]')].find(e=>e.textContent.includes(path));if(!row)throw Error('Missing row '+path);row.click();};
   window.exerciseNativeChip=()=>{const chip=document.createElement('span');chip.setAttribute('role','button');chip.tabIndex=0;chip.dataset.fileReference='true';chip.dataset.promptLinkHref='C:/Fixture/other.txt';chip.dataset.inlineMentionInteractive='';
    window.chipClicks=0;window.chipKeys=[];chip.onclick=()=>chipClicks++;chip.onkeydown=chip.onkeyup=e=>chipKeys.push(e.type);
    document.querySelector('#message').append(chip);chip.click();for(const type of ['keydown','keyup'])chip.dispatchEvent(new KeyboardEvent(type,{key:'Enter',bubbles:true,cancelable:true}));chip.remove();};
   window.safePane=()=>!preview().hasAttribute('data-editor-visible')&&!preview().hasAttribute('data-editor-pane-open')&&!preview().shadowRoot.querySelector('.code-editor');
   window.previewCalls=()=>calls.filter(c=>c.method==='explorer.preview'||c.method==='explorer.preview.save').length;
   window.nativeIntact=()=>document.querySelector('#tab')===originalTab&&document.querySelector('#panel')===originalPanel&&document.querySelector('#native-buffer')===nativeBuffer&&nativeBuffer.parentElement===nativeParent&&nativeBuffer.textContent==='Native unsaved text'&&document.querySelector('#composer').value==='Keep unsent chat';`);
 };
 await start('/unknown');
 await check('Markerless startup restores pins without reading files or showing any standalone writer',`explorer.parentElement===document.body&&!document.querySelector('[data-app-shell-shared-local-frame]')&&preview().state.tabs.length===0&&safePane()&&previewCalls()===0&&JSON.parse(localStorage.getItem('code-codex:pinned-files:v1'))['c:/fixture'].length===2`);
 await ev(`openTree('other.txt')`);
 await until(`explorer.shadowRoot.querySelector('.live-region').textContent.includes('native right panel is not available')`);
 await check('A tree open during unknown-first startup does not dispatch or fall back',`previewCalls()===0&&actionAttempts===0&&nativeTabClicks===0&&safePane()&&nativeIntact()`);
 await ev(`exerciseNativeChip()`);
 await check('Unknown-first startup leaves original native chip click and Enter handlers alone',`chipClicks===1&&chipKeys.join(',')==='keydown,keyup'&&previewCalls()===0&&actionAttempts===0&&nativeTabClicks===0&&safePane()&&nativeIntact()`);

 await start('/drawer');
 await until(`!!document.querySelector('[data-code-codex-owned="native-file-surface"]')`);
 await check('Forced drawer restores pins without opening or reading native or legacy files',`explorer.dataset.placement==='drawer'&&explorer.parentElement===document.body&&!explorer.closest('[data-app-shell-shared-local-frame]')&&preview().state.tabs.length===0&&previewCalls()===0&&nativeTabClicks===0&&safePane()`);
 await ev(`openTree('notes.txt')`);
 await until(`nativeTabClicks===1`);
 await check('Tree from a body drawer selects the original tab inside its qualified workspace',`previewCalls()===0&&actionAttempts===0&&nativeTabClicks===1&&nativeIntact()&&safePane()`);
 await ev(`document.querySelector('#scoped-frame').removeAttribute('data-app-shell-shared-local-frame');openTree('other.txt')`);
 await until(`!document.querySelector('[data-code-codex-owned="native-file-surface"]')&&explorer.shadowRoot.querySelector('.live-region').textContent.includes('native right panel is not available')`);
 await check('Losing the drawer workspace marker cannot open a standalone pane or read a file',`previewCalls()===0&&actionAttempts===0&&nativeTabClicks===1&&safePane()&&nativeIntact()&&explorer.shadowRoot.querySelector('.edit-mode-toggle').disabled`);
 await ev(`exerciseNativeChip()`);
 await check('Marker loss leaves original native chip click and Enter handlers alone',`chipClicks===1&&chipKeys.join(',')==='keydown,keyup'&&previewCalls()===0&&actionAttempts===0&&nativeTabClicks===1&&safePane()&&nativeIntact()`);
 await ev(`const old=preview().state;const tab={kind:'text',path:'notes.txt',name:'notes.txt',text:'Saved disk text',version:'a'.repeat(64),sizeBytes:15,truncated:false,editable:true};preview().setState({...old,tabs:[tab],activePath:tab.path,editor:{path:tab.path,draft:'Retained writer state',saving:false}});preview().showEditor()`);
 await check('Passive active draft state and explicit reveal cannot mount a writer while ownership is unavailable',`preview().state.editor?.draft==='Retained writer state'&&safePane()&&previewCalls()===0&&actionAttempts===0&&nativeIntact()`);
 await ev(`document.querySelector('#scoped-frame').setAttribute('data-app-shell-shared-local-frame','')`);
 await until(`!!document.querySelector('[data-code-codex-owned="native-file-surface"]')`);
 await check('Marker return does not replay the failed open or change the original buffers',`nativeTabClicks===1&&actionAttempts===0&&previewCalls()===0&&nativeIntact()&&safePane()&&errors.length===0`);
 await ev(`openTree('notes.txt')`);await until(`nativeTabClicks===2`);
 await check('Fresh drawer action resumes native routing after recovery',`previewCalls()===0&&actionAttempts===0&&nativeTabClicks===2&&nativeIntact()&&safePane()`);
 report.passed=true;
}catch(error){report.error=String(error);throw error;}
finally{report.sourceUnchanged=source.every(item=>hash(readFileSync(resolve(root,item.path)))===item.sha256);writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');if(browser)await browser.close();await new Promise(r=>server.close(r));stop();}
