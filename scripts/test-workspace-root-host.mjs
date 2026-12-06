import {registeredExplorerIdentity} from './ui-build-identity.mjs';
import {build,stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {legacyLayoutFixturePlugin} from './legacy-layout-fixture.mjs';
import { installedBackgroundFixture } from './background-package-fixture.mjs';
import {writeFileSync, readFileSync, mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {launchFixture,delay} from './browser-fixture.mjs';
import assert from 'node:assert/strict';
import {join, resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const ui=resolve(root,'packages/explorer-ui');
const {version}=JSON.parse(readFileSync(join(ui,'package.json'),'utf8'));
const catalog=JSON.parse(readFileSync(join(ui,'dist/plugins/catalog.json'),'utf8'));
const tag='code-codex-v'+version.replaceAll('.','-');
// The dirty-root checks deliberately use the retained legacy editor.
// Admit only the initial synthetic root/chat in this isolated source bundle.
const application=(await build({
 entryPoints:[join(ui,'src/index.ts')],bundle:true,write:false,format:'iife',target:'chrome120',
 plugins:[legacyLayoutFixturePlugin(root,[{rootPath:'C:/Fixture/projectless',threadId:'thread_current_001'}])],
 loader:{'.png':'dataurl','.webp':'dataurl'},
 define:{__CODE_CODEX_VERSION__:JSON.stringify(version),__CODE_CODEX_PLUGIN_CATALOG__:JSON.stringify(catalog),__CODE_CODEX_STARTUP_EXAMPLES__:'[]',
 __CODE_CODEX_PIXEL_SCULPT_IMAGE__:'""',__CODE_CODEX_STARTUP_TRANSITION_CSS__:'""',__CODE_CODEX_PPT_WORKER_SOURCE__:'""',
 __CODE_CODEX_PPT_WASM_BASE64__:'""',__CODE_CODEX_PPT_VIEWER_STYLES__:'""'}
})).outputFiles[0].contents;
stop();
const page=(active,id,title)=>`<div data-app-shell-active-page="${active}" style="display:${active?'contents':'none'}"><div class="_Workspace_new" data-app-shell-page-surface="true"><header data-app-shell-titlebar="true"><span data-app-shell-titlebar-content>${title}</span></header><div class="_MainContentClip_new"><main data-app-shell-main-surface="default"><div class="_WorkspaceContent_new"><div data-app-shell-workspace-layout="split"><div data-app-shell-main-content-top-fade="visible"><div class="_MainContentTopFade_new"></div></div><article data-response-annotation-conversation="${id}">Conversation</article><div data-thread-scroll-footer="true"><div class="pointer-events-none bg-surface"></div><div data-above-composer-conversation-id="${id}"><textarea>Preserved draft</textarea></div></div></div></div></main></div></div></div>`;
const script=`
const calls=[];let watchFinished=false;let nativeThread='thread_current_001';
const roots={thread_current_001:'C:/Fixture/projectless',thread_cached_002:'C:/Fixture/other'};
let emptyRoot=false;
window.__CODE_CODEX_BOOTSTRAP__={token:'test',codexVersion:'26.928.2636.0',supported:true};
window.__codeCodex={request:async({method,params})=>{calls.push(method);
if(method==='explorer.window.transparency.set')return {enabled:params.enabled,background:'transparent'};
if(method==='explorer.settings.get'||method==='explorer.settings.set')return {collapsed:false,panelWidth:260};
if(method==='explorer.context'){nativeThread=params.threadId;return {threadId:params.threadId,projectName:roots[nativeThread],rootName:roots[nativeThread],rootPath:roots[nativeThread],compatible:true};}
if(method==='explorer.context.check')return {threadId:nativeThread,rootPath:roots[nativeThread]};
if(method==='explorer.list')return {entries:emptyRoot?[]:[{name:'README.md',relativePath:'README.md',kind:'file'},{name:'main.ts',relativePath:'main.ts',kind:'file'}]};
if(method==='explorer.preview')return {kind:'text',text:params.relativePath==='README.md'?'# Preview':'const value = 1;',sizeBytes:10,truncated:false,editable:true,version:'a'.repeat(64),lineEnding:'lf'};
if(method==='explorer.watch.start'){await new Promise(r=>setTimeout(r,1500));watchFinished=true;return {watching:true};}
return {};}};
window.testErrors=[];addEventListener('error',e=>testErrors.push(e.message));addEventListener('unhandledrejection',e=>testErrors.push(String(e.reason)));
`;
const checks=`
(async()=>{const delay=ms=>new Promise(r=>setTimeout(r,ms));const wait=async(f)=>{for(let i=0;i<160&&!f();i++)await delay(25);if(!f())throw Error('wait failed: '+f.toString());};
try {await wait(()=>document.querySelector('${tag}')?.dataset.state==='ready');
const e=document.querySelector('${tag}'),shadow=e.shadowRoot;
const readyBeforeWatch=!watchFinished;
const main=document.querySelector('[data-app-shell-active-page=true] main');
const rect=x=>x.getBoundingClientRect();
await delay(180);
const positions=rect(e).left>=rect(document.querySelector('aside')).right&&rect(main).left>=rect(e).right;
const row=shadow.querySelector('[role=treeitem]');row.click();
await wait(()=>main.querySelector('[data-code-codex-owned]')?.shadowRoot?.querySelectorAll('[role=tab]').length>=2);
const preview=main.querySelector('[data-code-codex-owned]'),ps=preview.shadowRoot;
const mode=text=>[...ps.querySelectorAll('.preview-mode-button')].find(b=>b.textContent===text);
await wait(()=>!!mode('Edit'));mode('Edit').click();
await wait(()=>!!ps.querySelector('.code-editor'));
const editor=ps.querySelector('.code-editor'),originalText=editor.value;
editor.value=originalText+'\\nKeep this local edit';editor.dispatchEvent(new Event('input',{bubbles:true}));
const contextCallsBefore=calls.filter(x=>x==='explorer.context').length;
const checksBefore=calls.filter(x=>x==='explorer.context.check').length;
roots.thread_current_001='C:/Fixture/dirty-destination';e.refresh();
await wait(()=>calls.filter(x=>x==='explorer.context.check').length>checksBefore);await delay(100);
const dirtyRootDeferred=shadow.querySelector('.project-name')?.textContent==='C:/Fixture/projectless'&&editor.value===originalText+'\\nKeep this local edit'&&calls.filter(x=>x==='explorer.context').length===contextCallsBefore&&!document.querySelector('[data-code-codex-close-dialog]');
// Revert only this synthetic edit; no file save or real workspace is involved.
roots.thread_current_001='C:/Fixture/projectless';editor.value=originalText;editor.dispatchEvent(new Event('input',{bubbles:true}));mode('Preview').click();

const label=ps.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent;
document.documentElement.setAttribute('data-code-codex-particle-image-background','');
const maskClear=getComputedStyle(document.querySelector('.sidebar-navigation')).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(main.querySelector('[data-thread-scroll-footer]>.bg-surface')).backgroundColor==='rgba(0, 0, 0, 0)';
const fileTransparent=getComputedStyle(ps.querySelector('.preview-panel')).backgroundColor==='rgba(0, 0, 0, 0)';
ps.querySelector('[data-tab-kind=conversation]').click();await delay(50);
const input=main.querySelector('textarea'),b=rect(input);const hit=document.elementFromPoint(b.x+10,b.y+10);
const clickable=hit===input&&!input.closest('[inert]');
// A projectless chat moved to an empty local project keeps the same chat ID.
// Exercise the actual explorer Refresh -> read-only check -> workspace switch.
roots.thread_current_001='C:/Fixture/new-project';emptyRoot=true;e.refresh();
await wait(()=>shadow.querySelector('.project-name')?.textContent==='C:/Fixture/new-project'&&e.dataset.state==='empty');
const movedEmptyRoot=shadow.querySelector('.tree-shell').hidden;
await wait(()=>calls.filter(method=>method==='explorer.list').length>=3);await delay(50);
emptyRoot=false;e.refresh();await wait(()=>!!shadow.querySelector('.tree-row[data-path="main.ts"]')&&e.dataset.state==='ready');
const pages=document.querySelectorAll('[data-app-shell-active-page]');pages[0].dataset.appShellActivePage='false';pages[0].style.display='none';pages[1].dataset.appShellActivePage='true';pages[1].style.display='contents';
const marker=document.querySelector('[data-app-action-sidebar-thread-id]');marker.dataset.appActionSidebarThreadId='local:thread_cached_002';
await wait(()=>e.dataset.state==='ready'&&document.querySelector('[data-app-shell-active-page=true] main').getBoundingClientRect().left>=rect(e).right);
await wait(()=>shadow.querySelector('.project-name')?.textContent==='C:/Fixture/other');
const otherRoot=shadow.querySelector('.project-name').textContent==='C:/Fixture/other';
pages[1].dataset.appShellActivePage='false';pages[1].style.display='none';pages[0].dataset.appShellActivePage='true';pages[0].style.display='contents';
marker.dataset.appActionSidebarThreadId='local:thread_current_001';
await wait(()=>e.dataset.state==='ready'&&shadow.querySelector('.project-name')?.textContent==='C:/Fixture/new-project');
const returnedRoot=true;
await delay(1900);
const rootResynced=calls.filter(x=>x==='explorer.list').length>=3;
const result={moduleBootstrapRetained:window.fixtureBootstrapIntact,readyBeforeWatch,rootResynced,positions,label,maskClear,fileTransparent,clickable,dirtyRootDeferred,movedEmptyRoot,otherRoot,returnedRoot,switchInline:e.dataset.placement==='inline',calls,errors:testErrors};
window.fixtureResult=result;
}catch(error){window.fixtureResult={error:String(error),errors:testErrors,calls};}})();`;
const html=`<!doctype html><html data-theme="dark" data-opswolf-test-legacy-layout><head><meta charset="UTF-8"><link rel="modulepreload" href="/app-initial-current-ui.js"><style>
*{box-sizing:border-box}html,body{width:100%;height:100%;margin:0}body{font:13px 'Segoe UI';color:#ddd;background:#182030;display:flex}nav{flex:none;width:50px}
[data-app-shell-workspace-row]{display:flex;flex:1;min-width:0;height:100%}aside{flex:none;width:200px;background:#181818}.sidebar-navigation{background:#181818}
._Workspace_new{display:contents}._MainContentClip_new{flex:1;display:flex;min-width:0}main{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;margin-top:8px;background:#181818}
header{position:fixed;left:250px;top:8px;height:52px;right:0;pointer-events:none}
._WorkspaceContent_new{flex:1;display:flex;min-height:0;padding-top:52px} [data-app-shell-workspace-layout]{flex:1;display:flex;flex-direction:column;position:relative}
article{flex:1;padding:20px}[data-thread-scroll-footer]{position:relative;padding:16px}.pointer-events-none{pointer-events:none}.bg-surface{background:#181818;position:absolute;inset:0}textarea{position:relative;width:90%;height:90px}._MainContentTopFade_new{background:linear-gradient(black,transparent)}
</style></head><body><nav data-app-navigation-rail="true"><button data-sidebar-destination="builtin:home" aria-current="page">Home</button></nav><button hidden data-app-shell-sidebar-trigger></button><div data-app-shell-workspace-row="true" data-app-shell-page-surface="true"><aside class="app-shell-left-panel"><div class="sidebar-navigation"><button data-app-action-sidebar-thread-active="true" data-app-action-sidebar-thread-host-id="local" data-app-action-sidebar-thread-kind="local" data-app-action-sidebar-thread-id="local:thread_current_001">Fixture project</button></div></aside>${page(true,'thread_current_001','Current title')}${page(false,'thread_cached_002','Cached title')}</div><script>${script}</script><script>${installedBackgroundFixture(root)}</script><script>window.fixtureBootstrapIntact=window.__CODE_CODEX_BOOTSTRAP__?.codexVersion==='26.928.2636.0';</script><script src="/explorer.js"></script><script>${checks}</script></body></html>`;
const fixture=join(root,'artifacts/workspace-root-host.html');
mkdirSync(join(root,'artifacts'),{recursive:true});
writeFileSync(fixture,html);
const server=createServer((req,res)=>{if(req.url==='/explorer.js'){res.setHeader('Content-Type','text/javascript');res.end(application);return;}if(req.url==='/app-initial-current-ui.js'){res.setHeader('Content-Type','text/javascript');res.end(`export const adapter={appActions:{runInPrimaryWindow:async({action})=>({mode:action.mode??'dark'})},clientCoordination:{invalidateQueryCache:async()=>({})}};`);return;}res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,result;
try{browser=await launchFixture(`http://127.0.0.1:${server.address().port}/`);await registeredExplorerIdentity(browser,{tag,version});for(let i=0;i<300;i++){result=await browser.evaluate('window.fixtureResult');if(result)break;await delay(40);}assert.ok(result,'fixture completed');writeFileSync(join(root,'artifacts/workspace-root-host-result.json'),JSON.stringify(result,null,2));const shot=await browser.command('Page.captureScreenshot');writeFileSync(join(root,'artifacts/workspace-root-host.png'),Buffer.from(shot.data,'base64'));}finally{await browser?.close();await new Promise(r=>server.close(r));}
console.log({...result,calls:result.calls.length});
assert.equal(result.error,undefined);for(const key of ['moduleBootstrapRetained','readyBeforeWatch','rootResynced','positions','maskClear','fileTransparent','clickable','dirtyRootDeferred','movedEmptyRoot','otherRoot','returnedRoot','switchInline'])assert.equal(result[key],true,key);assert.deepEqual(result.errors,[]);
