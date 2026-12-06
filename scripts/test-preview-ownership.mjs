import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {build, stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture, delay} from './browser-fixture.mjs';

const args = process.argv.slice(2);
const label = args[1]??`run-${Date.now()}`;
if(args.length&&(args.length!==2||args[0]!=='--label'||!/^[a-z0-9_-]+$/i.test(label)))throw Error('Expected --label with a simple evidence name');
const evidence = resolve(import.meta.dirname,'../artifacts/bug038-preview-ownership',label);
mkdirSync(evidence,{recursive:true});
const bundle = await build({bundle:true,write:false,format:'iife',stdin:{
  loader:'ts',resolveDir:resolve(import.meta.dirname,'../packages/explorer-ui/src'),contents:`
    import {NativePanelOwner} from './features/preview/native-panel-owner';
    import {PreviewWorkspaceController} from './features/workspace/preview-workspace';
    import {PreviewRequestsController} from './features/workspace/preview-requests';
    import {gitHistoryError,normalizeGitDiff} from './git-history-runtime';
    import {pluginModules} from './plugin-runtime';
    pluginModules().set('git-history',{id:'git-history',api:1,version:'1.0.0',exports:{gitHistoryError,normalizeGitDiff}});
    Object.assign(window,{NativePanelOwner,PreviewWorkspaceController,PreviewRequestsController});
  `},define:{__CODE_CODEX_VERSION__:'"fixture"',__CODE_CODEX_PLUGIN_CATALOG__:'[]'}});
const html = `<!doctype html><meta charset="utf-8"><div id="frame" data-app-shell-shared-local-frame><main id="surface" data-app-shell-main-surface="default"><div data-above-composer-conversation-id="thread_fixture_001"></div></main></div>
<script src="/fixture.js"></script><script>
window.errors=[];addEventListener('error',event=>errors.push(event.message));addEventListener('unhandledrejection',event=>errors.push(String(event.reason)));
window.setup=()=>{
  localStorage.removeItem('code-codex:pinned-files:v1');
  const surface=document.querySelector('#surface'),frame=surface.parentElement;
  frame.setAttribute('data-app-shell-shared-local-frame','');
  const context={rootPath:'C:/Fixture',threadId:'thread_fixture_001'};
  const owner=new NativePanelOwner(surface);
  const f={context,owner,legacy:false,reads:[],verification:[],history:[],comparisons:[],opens:[],announcements:[],draft:undefined,view:undefined,tracked:0,disposed:0};
  const bridge={available:true,request(method,params){
    f.history.push({method,params});
    return new Promise(resolve=>f.finishHistory=()=>resolve({path:params.path,content:'fixture historical diff',truncated:false}));
  }};
  const mainPreview={isConnected:true,setState:state=>f.view=state};
  const host={element:surface,context,bridge,generation:1,state:'ready',mainPreviewSurface:surface,mainPreview,
    get blocksLegacyLayout(){return !f.legacy&&owner.blocksLegacyLayout(context)},
    beginNativeOperation(){
      const operation=owner.beginOperation(context,()=>true);
      if(!operation)return;
      f.tracked++;
      return {valid:operation.valid,dispose(){operation.dispose();f.disposed++}};
    },
    openNativeComparison(view,path,current){
      f.comparisons.push({view,path,current});
      return f.holdComparison?new Promise(resolve=>f.finishComparison=resolve):Promise.resolve(true);
    },
    openNativeFile(path,line,current){
      f.opens.push({path,line,current});
      return f.holdFile?new Promise(resolve=>f.finishFile=resolve):Promise.resolve(true);
    },
    sessionAuthority:{},captureSessionDraft:()=>f.draft,restoreSessionDraft:draft=>f.draft=draft,
    get editingPath(){return f.draft?.path??null},get editDraft(){return f.draft?.text??''},editSaving:false,
    requestPreview:async tab=>f.reads.push(tab.path),requestTextPreview:async()=>undefined,
    reconcileEditingModification:tab=>f.verification.push(tab.path),
    ensureMainPreview:()=>mainPreview,detachMainPreview(){},syncEditModeButton(){},clearEditing(){return true},
    leaveEditing:()=>true,settings:{collapsed:false},renderVisible(){},collapse(){},enabledPreviewers:new Set(),
    announce:message=>f.announcements.push(message)};
  f.workspace=new PreviewWorkspaceController(host);
  f.add=(path)=>{
    const view={kind:'text',path,name:path,text:'original baseline',sizeBytes:17,truncated:false,editable:true,version:'a'.repeat(64),lineEnding:'lf'};
    const tab={path,name:path,view,instanceId:f.workspace.tabStore.nextInstanceId(),revision:1,dirty:false,modifiedDuringSave:false};
    f.workspace.tabStore.append(tab);return tab;
  };
  f.remount=()=>{frame.removeAttribute('data-app-shell-shared-local-frame');frame.setAttribute('data-app-shell-shared-local-frame','')};
  f.startTransfer=()=>{
    f.legacy=true;
    const tab=f.add('transfer.txt');f.transferTab=tab;f.transferBaseline=tab.view;f.transferCalls=[];
    const sizeBytes=768*1024,chunkSize=128*1024;
    const transferBridge={available:true,request(method,params){
      f.transferCalls.push(method);
      if(method==='explorer.preview')return Promise.resolve({kind:'text',sizeBytes,truncated:false,editable:false,version:'b'.repeat(64),lineEnding:'none',textTransfer:{chunkSize,chunkCount:sizeBytes/chunkSize}});
      const chunk={offset:params.offset,dataBase64:btoa('x'.repeat(params.length)),eof:params.offset+params.length===sizeBytes};
      return params.offset===0?new Promise(resolve=>f.finishChunk=()=>resolve(chunk)):Promise.resolve(chunk);
    }};
    mainPreview.parentElement=surface;
    f.reader=new PreviewRequestsController({session:{matches:(b,c,g)=>b===transferBridge&&c===context&&g===1},
      get blocksLegacyLayout(){return host.blocksLegacyLayout},connected:true,dismissed:false,
      previewTabs:f.workspace.previewTabs,enabledPreviewers:new Set(),mainPreview,mainPreviewSurface:surface,previewSessionRevision:0,
      syncMainPreview(){},announce:host.announce,previewView:(_tab,view)=>view});
    f.transfer=f.reader.requestPreview(tab,transferBridge,context,mainPreview,1,0,tab.instanceId,tab.revision);
  };
  return window.f=f;
};</script>`;
const server = createServer((request,response)=>{
  response.setHeader('Content-Type',request.url==='/fixture.js'?'text/javascript':'text/html');
  response.end(request.url==='/fixture.js'?bundle.outputFiles[0].text:html);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
const checks=[];
try {
  browser=await launchFixture(`http://127.0.0.1:${server.address().port}`);
  const ev=browser.evaluate;
  const check=async(name,expression)=>{
    const passed=await ev(`Boolean(${expression})`);
    checks.push({name,passed});
    console.log(`${passed?'PASS':'FAIL'} ${name}`);
  };
  for(const active of ['ordinary.txt','pinned.txt']){
    await ev(`setup();f.legacy=true;f.add('ordinary.txt');f.add('pinned.txt');window.draftTab=f.add('draft.txt');window.baseline=draftTab.view;
      f.workspace.togglePin('pinned.txt');f.workspace.activePreviewPath=${JSON.stringify(active)};f.draft={path:'draft.txt',text:'keep original draft'};
      f.workspace.suspendSession();f.legacy=false;f.workspace.restoreSession();`);
    await delay(50);
    await check(`Restoring active ${active} preserves tabs, pins and draft baseline without a passive read`,
      `f.workspace.activePreviewPath===${JSON.stringify(active)}&&f.workspace.previewTabs.length===3&&f.workspace.pinnedPaths.includes('pinned.txt')&&f.draft.text==='keep original draft'&&draftTab.view===baseline&&f.reads.length===0&&f.verification.length===0`);
  }
  await ev(`f.workspace.markPreviewModified('draft.txt');f.workspace.markPreviewModified(f.workspace.activePreviewPath)`);
  await delay(150);
  await check('Watch notifications mark retained files dirty without a fallback reader or a draft-baseline refresh',
    `f.workspace.previewTabs.filter(tab=>tab.path==='draft.txt'||tab.path===f.workspace.activePreviewPath).every(tab=>tab.dirty)&&draftTab.view===baseline&&f.reads.length===0&&f.verification.length===0`);
  await ev(`setup();f.legacy=true;window.queued=f.add('queued.txt');window.cached=queued.view;f.workspace.activePreviewPath=queued.path;f.workspace.schedulePreview(queued,40);f.legacy=false;`);
  await delay(90);
  await check('A timer queued before ownership changes cannot start a fallback read',
    `f.reads.length===0&&queued.timer===undefined&&queued.dirty&&queued.view===cached`);
  await ev(`setup();f.legacy=true;window.queued=f.add('queued.txt');window.cached=queued.view;f.workspace.activePreviewPath=queued.path;f.workspace.schedulePreview(queued,40);f.legacy=false;f.workspace.markPreviewModified(queued.path);f.legacy=true`);
  await delay(90);
  await check('A blocked watcher cancels and invalidates an earlier legacy timer before policy can change again',
    `f.reads.length===0&&queued.timer===undefined&&queued.dirty&&queued.view===cached&&queued.revision===3`);
  await ev(`setup();f.add('closing.txt');f.add('next.txt').dirty=true;f.workspace.activePreviewPath='closing.txt';f.workspace.closePreviewTab('closing.txt')`);
  await check('Closing into a retained dirty tab publishes metadata without scheduling reader IO',
    `f.view?.activePath==='next.txt'&&f.view.tabs.length===1&&f.view.tabs[0].path==='next.txt'&&f.reads.length===0`);
  await ev(`setup();f.legacy=true;window.queued=f.add('queued.txt');f.workspace.activePreviewPath=queued.path;f.workspace.schedulePreview(queued,0)`);
  await delay(50);
  await check('An explicitly qualified legacy controller still dispatches its normal preview timer',`f.reads.join(',')==='queued.txt'`);
  await ev(`setup();f.startTransfer();Promise.resolve()`);
  await check('A qualified legacy request reaches its first authenticated chunk before the transition',`f.transferCalls.join(',')==='explorer.preview,explorer.preview.chunk'&&typeof f.finishChunk==='function'`);
  await ev(`f.legacy=false;f.finishChunk();f.transfer`);
  await check('A started standalone read cannot request another chunk or apply after ownership changes',`f.transferCalls.length===2&&f.transferTab.view===f.transferBaseline&&f.announcements.length===0`);
  await ev(`f.embedded=f.reader.requestTextPreview('saved.txt',{request:async()=>({kind:'text',text:'saved file',sizeBytes:10,truncated:false,editable:false})},()=>true);f.embedded.then(view=>f.embeddedView=view)`);
  await check('An explicit embedded reader keeps its separate guarded text request',`f.embeddedView?.text==='saved file'`);
  await ev(`(async()=>{setup();document.querySelector('#frame').removeAttribute('data-app-shell-shared-local-frame');const task=f.workspace.openGitDiff('abcdef012345','source.ts');f.finishHistory?.();await task})()`);
  await check('Unknown layout performs neither a history read nor a comparison dispatch',`f.history.length===0&&f.comparisons.length===0`);
  await ev(`(async()=>{setup();const task=f.workspace.openGitDiff('abcdef012345','source.ts');f.remount();f.finishHistory();await task})()`);
  await check('Marker loss and restoration during Git history IO invalidate its dispatch',`f.history.length===1&&f.comparisons.length===0&&f.tracked===1&&f.disposed===1`);
  await ev(`setup();f.holdComparison=true;window.task=f.workspace.openGitDiff('abcdef012345','source.ts');f.finishHistory();Promise.resolve();`);
  await check('A fresh qualified history open passes its live identity through comparison acceptance',
    `f.history.length===1&&f.comparisons.length===1&&f.comparisons[0].path==='source.ts'&&f.comparisons[0].current?.()===true&&f.disposed===0`);
  await ev(`f.remount()`);
  await check('The comparison callback becomes invalid before an in-flight open can accept',`f.comparisons[0].current?.()===false`);
  await ev(`f.finishComparison(false);task;`);
  await check('Stale comparison completion releases its observer without a misleading notification',`f.disposed===1&&f.announcements.length===0`);
  await ev(`setup();f.holdFile=true;f.workspace.openCitations([{path:'C:/Fixture/first.ts',startLine:4,endLine:4},{path:'C:/Fixture/second.ts',startLine:7,endLine:7}]);f.remount();`);
  await check('The first dispatched citation inherits the original native frame identity',`f.opens.length===1&&f.opens[0].path==='second.ts'&&f.opens[0].current?.()===false`);
  await ev(`f.holdFile=false;f.finishFile(true)`);
  await delay(50);
  await check('A remounted citation group cannot dispatch another file and releases its observer',`f.opens.length===1&&f.tracked===1&&f.disposed===1&&errors.length===0`);
  const report={checks,passed:checks.every(check=>check.passed),limits:'Production workspace, requests and ownership with synthetic DOM, transport and normalized Git plugin. No live reads or saves.'};
  writeFileSync(resolve(evidence,'result.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
  assert.deepEqual(checks.filter(check=>!check.passed).map(check=>check.name),[]);
}finally{
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  stop();
}
