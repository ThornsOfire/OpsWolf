import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve, relative, sep} from 'node:path';
import {build, stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture, delay} from './browser-fixture.mjs';

const root=resolve(import.meta.dirname,'..');
const option=name=>process.argv.find(arg=>arg.startsWith(`--${name}=`))?.slice(name.length+3);
const cssSource=resolve(root,option('css-source')??'packages/explorer-ui/src/code-rain-native-surfaces.ts');
const out=resolve(root,option('out')??'artifacts/f58-rain-native-files/current');
assert(cssSource.startsWith(root+sep)&&relative(root,out).startsWith('artifacts'+sep));mkdirSync(out,{recursive:true});
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
const inputPaths=[cssSource,import.meta.filename,resolve(root,'packages/explorer-ui/src/features/preview/native-file-tools.ts'),resolve(root,'packages/explorer-ui/src/host/native-file-mode.ts')];
const inputs=()=>inputPaths.map(path=>({path:relative(root,path),sha256:hash(path)}));
const inputsBefore=inputs();
const bundle=await build({bundle:true,write:false,format:'iife',stdin:{loader:'ts',resolveDir:resolve(root,'packages/explorer-ui/src'),contents:`import * as css from ${JSON.stringify(cssSource)};import {NativeFileTools} from './features/preview/native-file-tools';Object.assign(window,{rainCss:css.CODE_RAIN_NATIVE_SURFACE_CSS,shadowCss:css['CODE_RAIN_NATIVE_FILE_SHADOW_CSS']??'',NativeFileTools});`}});
// Synthetic reproduction of observed backing markers, column ownership and
// computed native shadow paint. No native source, text or private state copied.
const html=`<!doctype html><style>
:root{--color-surface:#181818;--code-codex-mask-utility:.66}body{margin:0;color:#eee;font:13px sans-serif;background:#101114}[data-code-codex-rain-layer]{position:fixed;inset:0;z-index:-1;pointer-events:none}canvas{width:100%;height:100%}#frame{display:flex;height:650px;width:1100px}#chat{width:600px;background:rgba(11,12,15,.58)}#frame>main>#chat{background:transparent}#file-page{width:500px;background:rgba(16,17,20,.66)}header{height:36px}#backing{height:610px;display:flex;position:relative;background:var(--app-shell-panel-background,var(--color-surface))}#panel{flex:1;min-height:0;position:relative}#panel>.h-full{height:100%;display:flex;flex-direction:column;min-height:0}.flex{display:flex}.h-full{height:100%}.min-h-0{min-height:0}.min-w-0{min-width:0}.flex-col{flex-direction:column}.shrink-0{flex-shrink:0}#native-header{height:38px;flex-shrink:0}#native-body{flex:1;min-height:0;position:relative}#native-viewer{position:absolute;top:0;bottom:0;width:100%}diffs-container{display:block;height:100%;background:#111}button{background:#333;color:#eee;min-height:26px}.negative{background:#181818;width:120px;height:60px}.negative [role=tabpanel]{height:100%}#unknown,#browser{background:#181818}
</style><body>
<div data-code-codex-particle-layer="v1" data-code-codex-rain-layer="fixture" id="rain-layer"><canvas width="1100" height="650"></canvas></div>
<div id="frame" data-app-shell-shared-local-frame><div id="chat" data-app-shell-active-page="true"><main data-app-shell-main-surface="default"><article data-response-annotation-conversation="thread_rain_fixture"></article><div data-above-composer-conversation-id="thread_rain_fixture"><textarea id="composer">Unsent synthetic composer</textarea></div><section id="host"></section></main></div>
<aside data-app-shell-focus-area="right-panel" id="file-page" data-app-shell-active-page="true"><header data-app-shell-titlebar><div id="tab" data-app-shell-tab-controller="right" data-tab-id="text-editor:local:C:/Fixture/sample.ts"><button aria-selected="true">sample.ts</button></div></header><div id="backing" class="relative flex min-h-0 min-w-0 flex-1 bg-[var(--app-shell-panel-background,var(--color-surface))]"><div id="panel" role="tabpanel" data-app-shell-tab-panel-controller="right" data-tab-id="text-editor:local:C:/Fixture/sample.ts"><div class="flex h-full min-h-0 flex-col"><div id="column" class="flex h-full min-h-0 min-w-0 flex-col"><div id="native-header" class="relative shrink-0 flex @container/file-header"><button id="save">Native Save</button><button id="native-mode">View source</button></div><div id="native-body" class="relative min-h-0 min-w-0 flex-1"><div id="native-viewer" class="absolute inset-y-0"><diffs-container id="source"></diffs-container></div></div></div></div></div></div></aside></div>
<div id="browser" class="negative" data-app-shell-shared-local-frame><div data-app-shell-active-page="true"><div role="tabpanel" data-app-shell-tab-panel-controller="right" data-tab-id="browser-1"><div data-code-codex-owned="native-file-surface"></div><diffs-container></diffs-container></div></div></div>
<div id="unknown" class="negative"><div role="tabpanel" data-app-shell-tab-panel-controller="right" data-tab-id="text-editor:local:C:/Fixture/unknown.ts"><div data-code-codex-owned="native-file-surface"></div><diffs-container></diffs-container></div></div>
<script src="/fixture.js"></script><script>
window.$=s=>document.querySelector(s);window.errors=[];addEventListener('error',e=>errors.push(e.message));addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
window.cssStyle=document.createElement('style');cssStyle.textContent=rainCss;document.head.append(cssStyle);window.shadowStyles=[];
window.makeSource=host=>{const shadow=host.attachShadow({mode:'open'});shadow.innerHTML='<style>@layer unsafe{[data-file]{background-color:#181818!important}}:host{--diffs-bg:#111;--diffs-bg-context-override:#191919}pre[data-file]{margin:0;min-height:100%;--diffs-bg:#181818;background:var(--diffs-bg);color:#eee}code[data-code]{display:grid;grid-template-columns:40px 1fr;background:var(--diffs-bg)}[data-gutter]{background:var(--diffs-bg-context-override)}[data-gutter]>[data-line-type=context]{background:var(--diffs-bg-context-override)}[data-gutter]>[data-editor-active-line]{background:#303030}[data-addition]{background:rgba(0,255,0,.2)}[data-deletion]{background:rgba(255,0,0,.2)}[data-editor-overlay]{display:contents;background:rgba(0,90,255,.15)}[data-caret]{background:#0169cc;width:2px;height:12px}</style><pre data-file data-overflow data-custom-styles><code data-code><div data-gutter><div data-line-type=context data-line-index=0>1</div><div data-line-type=context data-line-index=1 data-editor-active-line>2</div></div><div data-content role=textbox contenteditable=true><div data-line data-line-index=0>Native unsaved source</div><div data-line data-line-index=1><span data-addition>addition</span><span data-deletion>deletion</span></div></div><div data-editor-overlay><div data-caret></div></div></code></pre>';const style=document.createElement('style');style.textContent=shadowCss;shadow.append(style);shadowStyles.push(style);return shadow;};
window.sourceRoot=makeSource($('#source'));window.browserRoot=makeSource($('#browser diffs-container'));window.unknownRoot=makeSource($('#unknown diffs-container'));
window.s=s=>sourceRoot.querySelector(s);window.alpha=e=>{const color=getComputedStyle(e).backgroundColor;return color==='transparent'?0:color.startsWith('rgba(')?Number(color.slice(color.lastIndexOf(',')+1,-1)):1;};
window.nativeField=s('[role=textbox]');window.original={field:nativeField,source:$('#source'),parent:$('#source').parentElement,text:nativeField.textContent,headerColor:getComputedStyle($('#save')).color,buttonColor:getComputedStyle($('#save')).backgroundColor,activeColor:getComputedStyle(s('[data-editor-active-line]')).backgroundColor,add:getComputedStyle(s('[data-addition]')).backgroundColor,del:getComputedStyle(s('[data-deletion]')).backgroundColor,caret:getComputedStyle(s('[data-caret]')).backgroundColor};window.saveClicks=0;$('#save').onclick=()=>saveClicks++;
window.context={threadId:'thread_rain_fixture',rootPath:'C:/Fixture'};window.tools=new NativeFileTools({element:$('#host'),get context(){return context},enabled:true,mountPreview:()=>({dispose(){}})});tools.start();
window.surface=()=>$('#panel [data-code-codex-owned="native-file-surface"]');
window.sourceToolbar=()=>surface()?.shadowRoot?.querySelector('[role="toolbar"][aria-label="Source editing tools"]');
window.setSource=source=>{$('#native-mode').textContent=source?'View preview':'View source';tools.refresh();};
window.geometry=()=>JSON.stringify(['chat','backing','panel','native-header','native-body'].map(id=>{const e=$('#'+id),r=e.getBoundingClientRect();return{id,x:r.x,y:r.y,w:r.width,h:r.height,style:e.getAttribute('style')}}));window.baselineGeometry=geometry();window.rainOn=()=>document.documentElement.setAttribute('data-code-codex-code-rain-background','fixture');
</script>`;
const server=createServer((req,res)=>{res.setHeader('Content-Type',req.url==='/fixture.js'?'text/javascript':'text/html');res.end(req.url==='/fixture.js'?bundle.outputFiles[0].text:html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
const report={inputsBefore,cssSource:relative(root,cssSource),cssSha256:hash(cssSource),fixtureSha256:hash(import.meta.filename),checks:[],failures:[],limits:['Actual source CSS and NativeFileTools run against synthetic public native markers/shadow paint; no native host mutation or acceptance.','Shadow style installation/removal is a fixture seam; production lifecycle integration is coordinator-owned.']};
try{
 browser=await launchFixture(`http://127.0.0.1:${server.address().port}`);const ev=e=>browser.evaluate(e);
 const check=async(name,expression)=>{const actual=await ev(`Boolean(${expression})`);report.checks.push({name,passed:actual});if(!actual)report.failures.push(name);};
 await check('Fixture qualifies through actual NativeFileTools and Rain-off retains opaque native source',`!!document.querySelector('[data-code-codex-owned="native-file-surface"]')&&alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1&&alpha(s('[data-gutter]'))===1`);
 await check('Preview keeps a connected zero-height surface while Source editing toolbar is hidden',`!!surface()?.isConnected&&surface().getBoundingClientRect().height===0&&!!sourceToolbar()?.hidden`);
 await ev('rainOn()');await delay(60);
 await check('Preview reveals Rain without a visible editing toolbar or auxiliary content',`surface().getBoundingClientRect().height===0&&sourceToolbar().hidden&&alpha($('#backing'))===0&&alpha($('#source'))===0&&alpha(s('pre'))===0`);
 await ev(`setSource(true)`);await delay(60);
 await check('Source shows its editing toolbar on the same qualifying surface',`surface().isConnected&&!sourceToolbar().hidden&&surface().getBoundingClientRect().height>0&&alpha($('#backing'))===0&&alpha(s('pre'))===0`);
 await ev(`setSource(false)`);await delay(60);
 await check('Returning to Preview hides tools without releasing surface or changing native geometry',`surface().isConnected&&sourceToolbar().hidden&&surface().getBoundingClientRect().height===0&&alpha($('#backing'))===0&&alpha(s('pre'))===0&&geometry()===baselineGeometry`);
 // A visible old toolbar is insufficient: only the qualified surface marker
 // in the observed two-column structure owns native Rain paint.
 await ev(`window.retainedSurface=surface();retainedSurface.dataset.codeCodexOwned='native-file-tools'`);await delay(60);
 await check('Legacy toolbar marker cannot qualify native file transparency',`alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1`);
 await ev(`retainedSurface.dataset.codeCodexOwned='native-file-surface'`);await delay(60);
 await check('Native right-panel contrast mask is painted once, without an inner duplicate',`Math.abs(alpha($('#file-page'))-.66)<.001&&alpha($('#backing'))===0`);
 // Reproduce the live shared-main nesting: utility alpha compounds with
 // the main mask even when the file's own inner backing is transparent.
 await ev(`window.sharedMain=document.createElement('main');sharedMain.dataset.appShellMainSurface='default';sharedMain.style.cssText='display:flex;width:1100px;height:650px;background:rgba(11,12,15,.58)';sharedMain.append(...$('#frame').children);$('#frame').append(sharedMain)`);await delay(60);
 await check('Shared-main file and chat use one identical contrast mask',`alpha(sharedMain)===.58&&alpha($('#chat'))===0&&alpha($('#file-page'))===0&&alpha($('#backing'))===0`);
 await ev(`sharedMain.style.background='rgba(11,12,15,.35)'`);
 await check('File transparency follows the configured main mask without a copied alpha',`alpha(sharedMain)===.35&&alpha($('#file-page'))===0&&alpha($('#backing'))===0`);
 await ev(`$('#frame').append(...sharedMain.children);sharedMain.remove()`);await delay(60);
 await check('Separate file pages retain their own contrast mask',`Math.abs(alpha($('#file-page'))-.66)<.001&&alpha($('#backing'))===0`);
 await check('Observed shadow source backings override native layered important paint',`[$('#source'),s('pre[data-file]'),s('code[data-code]'),s('[data-gutter]'),s('[data-gutter]>[data-line-type=context]:not([data-editor-active-line])')].every(e=>alpha(e)===0)`);
 report.shadowDiagnostics=await ev(`({paint:[$('#source'),s('pre'),s('code'),s('[data-gutter]'),s('[data-gutter]>[data-line-type=context]:not([data-editor-active-line])')].map(e=>({tag:e.tagName,color:getComputedStyle(e).backgroundColor})),rules:[...shadowStyles[0].sheet.cssRules].map(rule=>({text:rule.cssText.slice(0,180),children:rule.cssRules?.length}))})`);
 await check('Native text, active line, caret and add/delete paint retain their own opacity and colors',`nativeField===original.field&&nativeField.textContent===original.text&&getComputedStyle(nativeField).opacity==='1'&&getComputedStyle(s('pre')).color==='rgb(238, 238, 238)'&&getComputedStyle(s('pre')).getPropertyValue('--diffs-bg').trim()==='#181818'&&getComputedStyle(s('[data-editor-active-line]')).backgroundColor===original.activeColor&&getComputedStyle(s('[data-addition]')).backgroundColor===original.add&&getComputedStyle(s('[data-deletion]')).backgroundColor===original.del&&getComputedStyle(s('[data-caret]')).backgroundColor===original.caret`);
 await check('Headers stay readable and native layout/style ownership is unchanged',`getComputedStyle($('#save')).color===original.headerColor&&getComputedStyle($('#save')).backgroundColor===original.buttonColor&&geometry()===baselineGeometry&&$('#source')===original.source&&$('#source').parentElement===original.parent`);
 await ev(`$('#save').click()`);await check('Native Save and composer keep their original handler and buffer',`saveClicks===1&&$('#composer').value==='Unsent synthetic composer'&&nativeField.textContent===original.text`);
 await check('Browser and unqualified native sources keep their original backings',`alpha($('#browser'))===1&&alpha($('#browser diffs-container'))===1&&alpha(browserRoot.querySelector('pre'))===1&&alpha($('#unknown'))===1&&alpha($('#unknown diffs-container'))===1&&alpha(unknownRoot.querySelector('pre'))===1`);
 await ev(`$('#file-page').dataset.appShellActivePage='false'`);await delay(60);
 await check('Cached inactive native file pages retain opaque backings',`alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1`);
 await ev(`$('#file-page').dataset.appShellActivePage='true';$('#rain-layer').removeAttribute('data-code-codex-rain-layer')`);await delay(60);
 await check('Rain marker without an owned canvas cannot clear native backings',`alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1`);
 await ev(`$('#rain-layer').setAttribute('data-code-codex-rain-layer','fixture')`);
 await browser.command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-transparency',value:'reduce'}]});await delay(60);
 await check('Reduced-transparency preference keeps native source opaque',`alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1&&alpha(s('[data-gutter]'))===1`);
 await browser.command('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});await delay(60);
 await check('Forced colors keep opaque system backings',`alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1`);
 await browser.command('Emulation.setEmulatedMedia',{features:[]});await ev(`document.documentElement.removeAttribute('data-code-codex-code-rain-background')`);await delay(60);
 await check('Rain off restores original source and backing paint',`alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1&&alpha(s('[data-gutter]'))===1`);
 await ev(`rainOn();tools.dispose()`);await delay(60);
 await check('Removing qualification tears down transparency without rewriting the native editor',`alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1&&!$('#panel [data-code-codex-owned="native-file-surface"]')&&nativeField===original.field&&nativeField.textContent===original.text`);
 await ev(`cssStyle.remove();shadowStyles.forEach(style=>style.remove())`);await delay(60);
 await check('Stylesheet teardown restores native colors without browser errors',`alpha($('#backing'))===1&&alpha($('#source'))===1&&alpha(s('pre'))===1&&alpha(s('[data-gutter]'))===1&&errors.length===0`);
 report.inputsAfter=inputs();
 report.sourceUnchangedDuringRun=JSON.stringify(report.inputsBefore)===JSON.stringify(report.inputsAfter);
 if(!report.sourceUnchangedDuringRun)report.failures.push('Fixture inputs changed while running');
 report.passed=report.failures.length===0;
}finally{writeFileSync(resolve(out,'result.json'),JSON.stringify(report,null,2)+'\n');await browser?.close();await new Promise(r=>server.close(r));await stop();}
console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,failures:report.failures,result:resolve(out,'result.json')}));assert.equal(report.passed,true);
