import {builtExplorerTag,registeredExplorerIdentity} from './ui-build-identity.mjs';
import {build,stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {legacyLayoutFixturePlugin} from './legacy-layout-fixture.mjs';
import { installedBackgroundFixture } from './background-package-fixture.mjs';
import {writeFileSync, readFileSync, mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {launchFixture,delay} from './browser-fixture.mjs';
import assert from 'node:assert/strict';
import {join, resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const forkVersion=JSON.parse(readFileSync(join(root,'cursadex-version.json'),'utf8')).version;
const tag=builtExplorerTag(root);
const upstreamVersion=JSON.parse(readFileSync(join(root,'packages/explorer-ui/package.json'),'utf8')).version;
const upstreamTag='v'+upstreamVersion;
const legacyTag='code-codex-v'+upstreamVersion.replaceAll('.','-');
const ui=resolve(root,'packages/explorer-ui');
const catalog=JSON.parse(readFileSync(join(ui,'dist/plugins/catalog.json'),'utf8'));
// The actual built renderer remains the startup and footer target. Only the
// retained title/preview compatibility cases use these fixture-owned policies.
const legacyApplication=(await build({
 entryPoints:[join(ui,'src/index.ts')],bundle:true,write:false,format:'iife',target:'chrome120',
 plugins:[legacyLayoutFixturePlugin(root,[{rootPath:'C:/Fixture',threadId:'thread_current_001'},{rootPath:'C:/Fixture',threadId:'thread_cached_002'}])],
 loader:{'.png':'dataurl','.webp':'dataurl'},
 define:{__CODE_CODEX_VERSION__:JSON.stringify(upstreamVersion),__CODE_CODEX_PLUGIN_CATALOG__:JSON.stringify(catalog),__CODE_CODEX_STARTUP_EXAMPLES__:'[]',
 __CODE_CODEX_PIXEL_SCULPT_IMAGE__:'""',__CODE_CODEX_STARTUP_TRANSITION_CSS__:'""',__CODE_CODEX_PPT_WORKER_SOURCE__:'""',
 __CODE_CODEX_PPT_WASM_BASE64__:'""',__CODE_CODEX_PPT_VIEWER_STYLES__:'""'}
})).outputFiles[0].contents;
stop();
const updateReply={currentVersion:upstreamVersion,latestVersion:upstreamVersion,status:'upToDate',
 tagName:upstreamTag,releaseUrl:'https://github.com/Rice-dog/code-codex/releases/tag/'+upstreamTag};
const page=(active,id,title)=>`<div data-app-shell-active-page="${active}" style="display:${active?'contents':'none'}"><div class="_Workspace_new" data-app-shell-page-surface="true"><header data-app-shell-titlebar="true"><span data-app-shell-titlebar-content>${title}</span></header><div class="_MainContentClip_new"><main data-app-shell-main-surface="default"><div class="_WorkspaceContent_new"><div data-app-shell-workspace-layout="split"><div data-app-shell-main-content-top-fade="visible"><div class="_MainContentTopFade_new"></div></div><article data-response-annotation-conversation="${id}">Conversation</article><div data-thread-scroll-footer="true"><div class="pointer-events-none bg-surface"></div><div data-above-composer-conversation-id="${id}"><textarea>Preserved draft</textarea></div></div></div></div></main></div></div></div>`;
const script=`
const calls=[];let watchFinished=false;
window.__CODE_CODEX_BOOTSTRAP__={token:'test',codexVersion:'26.928.2636.0',supported:true};
window.__codeCodex={request:async({method,params})=>{calls.push(method);
if(method==='explorer.window.transparency.set')return {enabled:params.enabled,background:'transparent'};
if(method==='explorer.settings.get'||method==='explorer.settings.set')return {collapsed:false,panelWidth:260};
if(method==='explorer.context')return {threadId:params.threadId,projectName:'Fixture',rootName:'Fixture',rootPath:'C:/Fixture',compatible:true};
if(method==='explorer.list')return {entries:[{name:'README.md',relativePath:'README.md',kind:'file'},{name:'main.ts',relativePath:'main.ts',kind:'file'}]};
if(method==='explorer.preview')return {kind:'text',text:params.relativePath==='README.md'?'# Preview':'const value = 1;',sizeBytes:10,truncated:false,editable:true,version:'a'.repeat(64),lineEnding:'lf'};
if(method==='explorer.watch.start'){await new Promise(r=>setTimeout(r,1500));watchFinished=true;return {watching:true};}
if(method==='explorer.update.check')return ${JSON.stringify(updateReply)};
return {};}};
window.testErrors=[];addEventListener('error',e=>testErrors.push(e.message));addEventListener('unhandledrejection',e=>testErrors.push(String(e.reason)));
`;
const checks=`
(async()=>{let stage='initial ready';const delay=ms=>new Promise(r=>setTimeout(r,ms));const wait=async(f)=>{for(let i=0;i<160&&!f();i++)await delay(25);if(!f())throw Error('wait failed: '+stage);};
try {await wait(()=>document.querySelector('${legacyTag}')?.dataset.state==='ready');
const e=document.querySelector('${legacyTag}'),shadow=e.shadowRoot;
const readyBeforeWatch=!watchFinished;
const main=document.querySelector('[data-app-shell-active-page=true] main');
const rect=x=>x.getBoundingClientRect();
await delay(180);
const positions=rect(e).left>=rect(document.querySelector('aside')).right&&rect(main).left>=rect(e).right;
const row=shadow.querySelector('[role=treeitem]');row.click();
await wait(()=>main.querySelector('[data-code-codex-owned]')?.shadowRoot?.querySelectorAll('[role=tab]').length>=2);
const preview=main.querySelector('[data-code-codex-owned]'),ps=preview.shadowRoot;
const label=ps.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent;
let nativeTitle=document.querySelector('[data-app-shell-active-page=true] [data-app-shell-titlebar-content]');
stage='native title rename';
nativeTitle.firstChild.data='Renamed current title';
await wait(()=>ps.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent==='Renamed current title');
const titleTracksRename=ps.querySelector('[data-tab-kind=conversation]').dataset.tooltip==='Renamed current title';
stage='replacement title rename';
const replacementTitle=nativeTitle.cloneNode(true);nativeTitle.replaceWith(replacementTitle);nativeTitle=replacementTitle;
await delay(50);nativeTitle.firstChild.data='Replacement title';
await wait(()=>ps.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent==='Replacement title');
nativeTitle.firstChild.data='Renamed current title';
await wait(()=>ps.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent==='Renamed current title');
const replacementTitleTracked=true;
const dockedTitleVisible=getComputedStyle(nativeTitle).visibility!=='hidden'&&getComputedStyle(nativeTitle).display!=='none';
stage='ambiguous title fallback';
const duplicateTitle=document.createElement('span');duplicateTitle.dataset.appShellTitlebarContent='';duplicateTitle.textContent='Ambiguous title';nativeTitle.parentElement.append(duplicateTitle);
await wait(()=>ps.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent==='Conversation');
duplicateTitle.remove();
await wait(()=>ps.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent==='Renamed current title');
const ambiguousTitleSafe=true;
ps.querySelector('.editor-fullscreen-toggle').click();
await delay(50);
const expandedTitleRetained=ps.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent==='Renamed current title';
ps.querySelector('.editor-fullscreen-toggle').click();
await delay(50);
document.documentElement.setAttribute('data-code-codex-particle-image-background','');
const maskClear=getComputedStyle(document.querySelector('.sidebar-navigation')).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(main.querySelector('[data-thread-scroll-footer]>.bg-surface')).backgroundColor==='rgba(0, 0, 0, 0)';
const fileTransparent=getComputedStyle(ps.querySelector('.preview-panel')).backgroundColor==='rgba(0, 0, 0, 0)';
ps.querySelector('[data-tab-kind=conversation]').click();await delay(50);
const input=main.querySelector('textarea'),b=rect(input);const hit=document.elementFromPoint(b.x+10,b.y+10);
const clickable=hit===input&&!input.closest('[inert]');
const pages=document.querySelectorAll('[data-app-shell-active-page]');pages[0].dataset.appShellActivePage='false';pages[0].style.display='none';pages[1].dataset.appShellActivePage='true';pages[1].style.display='contents';
const marker=document.querySelector('[data-app-action-sidebar-thread-id]');marker.dataset.appActionSidebarThreadId='local:thread_cached_002';
stage='cached chat ready';
await wait(()=>e.dataset.state==='ready'&&document.querySelector('[data-app-shell-active-page=true] main').getBoundingClientRect().left>=rect(e).right);
await delay(1900);
const rootResynced=calls.filter(x=>x==='explorer.list').length>=3;
shadow.querySelector('[role=treeitem]').click();
stage='cached chat title';
await wait(()=>document.querySelector('[data-app-shell-active-page=true] main [data-code-codex-owned]')?.shadowRoot?.querySelector('[data-tab-kind=conversation] .tab-label')?.textContent==='Cached title');
const cachedTitleScoped=true;
const result={moduleBootstrapRetained:window.fixtureBootstrapIntact,readyBeforeWatch,rootResynced,positions,label,titleTracksRename,replacementTitleTracked,dockedTitleVisible,ambiguousTitleSafe,expandedTitleRetained,cachedTitleScoped,maskClear,fileTransparent,clickable,switchInline:e.dataset.placement==='inline',calls,errors:testErrors};
window.fixtureResult=result;
}catch(error){window.fixtureResult={error:String(error),errors:testErrors,calls};}})();`;
const html=legacy=>`<!doctype html><html data-theme="dark"${legacy?' data-opswolf-test-legacy-layout':''}><head><meta charset="UTF-8"><link rel="modulepreload" href="/app-initial-current-ui.js"><style>
*{box-sizing:border-box}html,body{width:100%;height:100%;margin:0}body{font:13px 'Segoe UI';color:#ddd;background:#182030;display:flex}nav{flex:none;width:50px}
[data-app-shell-workspace-row]{display:flex;flex:1;min-width:0;height:100%}aside{flex:none;width:200px;background:#181818}.sidebar-navigation{background:#181818}
._Workspace_new{display:contents}._MainContentClip_new{flex:1;display:flex;min-width:0}main{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;margin-top:8px;background:#181818}
header{position:fixed;left:250px;top:8px;height:52px;right:0;pointer-events:none}
._WorkspaceContent_new{flex:1;display:flex;min-height:0;padding-top:52px} [data-app-shell-workspace-layout]{flex:1;display:flex;flex-direction:column;position:relative}
article{flex:1;padding:20px}[data-thread-scroll-footer]{position:relative;padding:16px}.pointer-events-none{pointer-events:none}.bg-surface{background:#181818;position:absolute;inset:0}textarea{position:relative;width:90%;height:90px}._MainContentTopFade_new{background:linear-gradient(black,transparent)}
</style></head><body><nav data-app-navigation-rail="true"><button data-sidebar-destination="builtin:home" aria-current="page">Home</button></nav><button hidden data-app-shell-sidebar-trigger></button><div data-app-shell-workspace-row="true" data-app-shell-page-surface="true"><aside class="app-shell-left-panel"><div class="sidebar-navigation"><button data-app-action-sidebar-thread-active="true" data-app-action-sidebar-thread-host-id="local" data-app-action-sidebar-thread-kind="local" data-app-action-sidebar-thread-id="local:thread_current_001">Fixture project</button></div></aside>${page(true,'thread_current_001','Current title')}${page(false,'thread_cached_002','Cached title')}</div><script>${script}</script><script>${installedBackgroundFixture(root)}</script><script>window.fixtureBootstrapIntact=window.__CODE_CODEX_BOOTSTRAP__?.codexVersion==='26.928.2636.0';</script><script src="/${legacy?'legacy-explorer.js':'explorer.js'}"></script>${legacy?`<script>${checks}</script>`:''}</body></html>`;
const fixture=join(root,'artifacts/current-ui.html');
mkdirSync(join(root,'artifacts'),{recursive:true});
writeFileSync(fixture,html(false));
writeFileSync(join(root,'artifacts/current-ui-legacy.html'),html(true));
const server=createServer((req,res)=>{if(req.url==='/explorer.js'){res.setHeader('Content-Type','text/javascript');res.end(readFileSync(join(root,'packages/explorer-ui/dist/explorer.js')));return;}if(req.url==='/legacy-explorer.js'){res.setHeader('Content-Type','text/javascript');res.end(legacyApplication);return;}if(req.url==='/app-initial-current-ui.js'){res.setHeader('Content-Type','text/javascript');res.end(`export const adapter={appActions:{runInPrimaryWindow:async({action})=>({mode:action.mode??'dark'})},clientCoordination:{invalidateQueryCache:async()=>({})}};`);return;}res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html(req.url==='/legacy'));});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser,result;
try{
 const url=`http://127.0.0.1:${server.address().port}`;
 browser=await launchFixture(url+'/');
 const built=await registeredExplorerIdentity(browser,{tag,version:upstreamVersion});
 const production=await browser.evaluate(`(async()=>{
  const explorer=document.querySelector('${tag}');
  for(let i=0;i<160&&explorer.dataset.state!=='ready';i++)await new Promise(resolve=>setTimeout(resolve,25));
  const row=explorer.shadowRoot.querySelector('[role=treeitem]');
  const ready=explorer.dataset.state==='ready'&&!!row;
  const readyBeforeWatch=!watchFinished;
  const main=document.querySelector('[data-app-shell-active-page=true] main');
  row?.click();await new Promise(resolve=>setTimeout(resolve,180));
  const standalone=main.querySelector('[data-editor-pane-open],[data-editor-visible]');
  return {ready,readyBeforeWatch,moduleBootstrapRetained:fixtureBootstrapIntact,failClosed:!standalone&&!calls.includes('explorer.preview'),
    composerPreserved:main.querySelector('textarea').value==='Preserved draft',errors:testErrors};
 })()`);
 for(const key of ['ready','readyBeforeWatch','moduleBootstrapRetained','failClosed','composerPreserved'])assert.equal(production[key],true,'built renderer '+key);
 assert.deepEqual(production.errors,[],'built renderer smoke has no browser errors');
 const versions=await browser.evaluate(`(()=>{const s=document.querySelector('${tag}').shadowRoot;return {fork:s.querySelector('.fork-version')?.textContent,upstream:s.querySelector('.status-code')?.textContent,codex:s.querySelector('.codex-version')?.textContent};})()`);
 assert.equal(versions.fork,'OpsWolf v'+forkVersion,'fork identity comes from manifest');
 assert.equal(versions.upstream,'Upstream '+upstreamTag,'upstream identity stays separate');
 assert.equal(versions.codex,'Codex v26.928.2636.0','host identity comes from launcher bootstrap, not fork/upstream');
 assert.equal(await browser.evaluate(`document.querySelector('${tag}').shadowRoot.querySelector('.preview-market-button')===null`),true,'duplicate footer market control removed');
 await browser.evaluate(`window.marketOrigin=document.createElement('button');marketOrigin.textContent='Market menu trigger';document.body.append(marketOrigin);marketOrigin.focus();document.querySelector('${tag}').openPreviewMarket()`);
 await delay(50);
 assert.equal(await browser.evaluate(`!document.querySelector('${tag}').shadowRoot.querySelector('.preview-market-popover').hidden`),true,'menu capability still opens market');
 await browser.evaluate(`document.querySelector('${tag}').shadowRoot.querySelector('.preview-market-close').click()`);
 assert.equal(await browser.evaluate(`document.activeElement===marketOrigin`),true,'closing market returns focus to its current opener');
 await browser.evaluate(`document.querySelector('${tag}').shadowRoot.querySelector('.status-code').click()`);
 await delay(150);
 assert.equal(await browser.evaluate(`calls.filter(m=>m==='explorer.update.check').length`),1,'upstream button still uses normal check action');
 assert.equal(await browser.evaluate(`calls.includes('explorer.update.install')`),false,'checking does not install');
 for(const width of [180,220,390]){
  await browser.evaluate(`(()=>{const e=document.querySelector('${tag}');for(const p of ['width','min-width','max-width'])e.style.setProperty(p,'${width}px','important');})()`);
  await delay(80);
  const fits=await browser.evaluate(`(()=>{const s=document.querySelector('${tag}').shadowRoot,f=s.querySelector('.statusbar'),r=f.getBoundingClientRect();return f.scrollWidth<=f.clientWidth+1&&[s.querySelector('.fork-version'),s.querySelector('.status-code'),s.querySelector('.codex-version')].every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1&&b.top>=r.top-1&&b.bottom<=r.bottom+1;});})()`);
  assert.equal(fits,true,'all three version labels fit footer at '+width+'px');
 }
 const versionFooter={fork:versions.fork,upstream:versions.upstream,upstreamCheckPreserved:true,installNotCalled:true,codex:versions.codex,marketMenuPreserved:true,widths:[180,220,390]};
 const shot=await browser.command('Page.captureScreenshot');writeFileSync(join(root,'artifacts/current-ui.png'),Buffer.from(shot.data,'base64'));
 for(const [metadata,expected] of [[{codexVersion:'26.1027.3384.0'},'Codex v26.1027.3384.0'],[{},'Codex version unavailable'],[{codexVersion:'unknown',version:'0.5.40'},'Codex version unavailable'],[{codexVersion:'<img src=x onerror=alert(1)>'},'Codex version unavailable']]){
  await browser.evaluate(`document.querySelector('${tag}').reconnectNative(${JSON.stringify(metadata)},true)`);
  await delay(40);
  assert.equal(await browser.evaluate(`document.querySelector('${tag}').shadowRoot.querySelector('.codex-version').textContent`),expected,'reconnect refreshes host identity without fallback or markup');
 }
 versionFooter.reconnectAndUnavailable=true;
 await browser.command('Page.navigate',{url:url+'/legacy'});
 for(let i=0;i<300;i++){result=await browser.evaluate('window.fixtureResult').catch(()=>undefined);if(result)break;await delay(40);}
 assert.ok(result,'legacy compatibility fixture completed');
 const legacy=await registeredExplorerIdentity(browser,{tag:legacyTag,version:upstreamVersion});
 result.versionFooter=versionFooter;
 result.productionSmoke={...built,...production};
 result.legacyFixture=legacy;
 writeFileSync(join(root,'artifacts/current-ui-result.json'),JSON.stringify(result,null,2));
}finally{
 try{await browser?.close();}
 finally{await new Promise(r=>server.close(r));}
}
console.log({...result,calls:result.calls.length});
assert.equal(result.error,undefined);for(const key of ['moduleBootstrapRetained','readyBeforeWatch','rootResynced','positions','titleTracksRename','replacementTitleTracked','dockedTitleVisible','ambiguousTitleSafe','expandedTitleRetained','cachedTitleScoped','maskClear','fileTransparent','clickable','switchInline'])assert.equal(result[key],true,key);assert.equal(result.label,'Current title');assert.deepEqual(result.errors,[]);
