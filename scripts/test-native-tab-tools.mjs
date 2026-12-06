import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {build,stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture,delay} from './browser-fixture.mjs';

const root=resolve(import.meta.dirname,'..');
const args=process.argv.slice(2),label=args[1]??`run-${Date.now()}`;
if(args.length&&(args.length!==2||args[0]!=='--label'||!/^[a-zA-Z0-9_-]+$/.test(label)))throw Error('Use --label with a simple evidence name');
const out=resolve(root,'artifacts/native-tab-tools',label);
mkdirSync(out,{recursive:true});
const sourcePaths=['scripts/test-native-tab-tools.mjs','packages/explorer-ui/src/features/preview/native-tab-tools.ts','packages/explorer-ui/src/features/preview/native-panel-owner.ts','packages/explorer-ui/src/host/native-tab-actions.ts','packages/explorer-ui/src/features/preview/pinned-files.ts'];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const source=Object.fromEntries(sourcePaths.map(path=>[path,hash(readFileSync(resolve(root,path)))]));
const bundle=(await build({bundle:true,format:'iife',write:false,stdin:{loader:'ts',resolveDir:resolve(root,'packages/explorer-ui/src'),contents:`
  import {NativePanelOwner} from './features/preview/native-panel-owner';
  import {NativeTabTools} from './features/preview/native-tab-tools';
  import {PinnedFiles} from './features/preview/pinned-files';
  Object.assign(window,{NativePanelOwner,NativeTabTools,PinnedFiles});
`},define:{__CODE_CODEX_VERSION__:'"fixture"',__CODE_CODEX_PLUGIN_CATALOG__:'[]',__CODE_CODEX_STARTUP_EXAMPLES__:'[]',
  __CODE_CODEX_PIXEL_SCULPT_IMAGE__:'""',__CODE_CODEX_STARTUP_TRANSITION_CSS__:'""',__CODE_CODEX_PPT_WORKER_SOURCE__:'""',
  __CODE_CODEX_PPT_WASM_BASE64__:'""',__CODE_CODEX_PPT_VIEWER_STYLES__:'""'}})).outputFiles[0].contents;
const html=String.raw`<!doctype html><meta charset="utf-8"><style>
body{margin:0;min-height:1400px;font:13px system-ui}header{height:36px}#row{display:flex;width:430px;height:100%}
#strip{flex:0 1 auto;display:flex;min-width:0;overflow:clip;contain:layout paint;align-items:center}
#tab-content{display:flex;width:max-content;flex-shrink:0;align-items:center}
.tab{display:flex;flex:0 0 auto;width:76px;min-width:0;align-items:center}.select{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#add,#divider{flex:none;width:34px}main{height:65px}textarea{width:250px}.inactive{display:none}
</style><div id="frame" data-app-shell-shared-local-frame><main id="native-main" data-app-shell-main-surface="default"><article data-response-annotation-conversation="thread_fixture_tabs"></article><div data-above-composer-conversation-id="thread_fixture_tabs"><textarea id="composer">Keep the native composer</textarea></div></main>
<header data-app-shell-titlebar><div id="row"><div id="strip" data-app-shell-tab-strip-controller="right" role="presentation"><div id="tab-content" role="presentation" class="relative flex w-max shrink-0 items-center z-0"></div></div><button id="add">+</button><button id="divider">Resize</button></div></header></div>
<script src="/fixture.js"></script><script>
const $=selector=>document.querySelector(selector);
window.errors=[];addEventListener('error',e=>errors.push(e.message));addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));
window.frame=$('#frame');window.strip=$('#strip');window.main=$('#native-main');window.tabRoot=$('#tab-content');
window.context={rootPath:'C:/Fixture',threadId:'thread_fixture_tabs'};
window.nativeClicks=0;window.nativeClose=0;window.nativePlus=0;window.nativeMenus=0;window.nativeKeys=0;window.nativeDivider=0;
$('#add').onclick=()=>nativePlus++;
$('#divider').onpointerdown=()=>nativeDivider++;
window.mark=(tab,value)=>tab.querySelector('.select').setAttribute('aria-selected',String(value));
window.addTab=(id,name)=>{
 const node=document.createElement('div');node.className='tab';node.dataset.appShellTabController='right';node.dataset.tabId=id;
 const button=document.createElement('button');button.className='select';button.textContent=name;button.setAttribute('aria-selected','false');
 const close=document.createElement('button');close.dataset.appShellTabCloseButton='';close.textContent='×';
 button.onclick=()=>{nativeClicks++;for(const item of tabRoot.children)mark(item,item===node)};
 button.addEventListener('contextmenu',()=>nativeMenus++);
 button.addEventListener('keydown',event=>{if(event.key==='F10'&&event.shiftKey)nativeKeys++});
 close.onclick=()=>{nativeClose++;node.remove()};node.append(button,close);tabRoot.append(node);return node;
};
window.north=addTab('text-editor:local:C:/Fixture/north/notes.txt','north/notes.txt');
window.south=addTab('file:local:/C:/Fixture/south/notes.txt','south/notes.txt');
window.web=addTab('browser-fixture','Example browser');window.diff=addTab('diff','Changes');
window.last=addTab('file:local:C:/Fixture/last.txt','last.txt');mark(north,true);
window.original=[...tabRoot.children];window.originalWrapper=tabRoot;
window.pinBytes=JSON.stringify({'c:/fixture':['NORTH\\Notes.txt','closed café #%.md'],'c:/other':['keep.txt']});
localStorage.setItem('code-codex:pinned-files:v1',pinBytes);
window.tabButton=tab=>tab.querySelector('.select');
window.clickMenu=tab=>tabButton(tab).dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:250,clientY:120}));
window.keyMenu=tab=>tabButton(tab).dispatchEvent(new KeyboardEvent('keydown',{key:'F10',shiftKey:true,bubbles:true,cancelable:true}));
window.inside=(node,container)=>{const a=node.getBoundingClientRect(),b=container.getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1};
window.owner=new NativePanelOwner(main,undefined,()=>main);
window.tools=new NativeTabTools({host:main,get context(){return context},layoutOwner:owner});
tools.start();
window.setupCommands=()=>{
 tools.dispose();
 $('#row').style.width='470px';
 for(const popup of document.querySelectorAll('[role=menu],[role=dialog]'))popup.remove();
 if(old.isConnected===false)strip.replaceWith(old);
 window.strip=old;window.tabRoot=originalWrapper;tabRoot.replaceChildren();
 window.tabPins=new Set();window.commandMenus=0;window.closeRequests=0;window.confirmations=0;
 window.routes=[];window.decisions=[];window.notices=[];window.pathsOverride=undefined;window.itemDisabled=false;
 window.commandTab=(id,name)=>{
   const tab=addTab(id,name);
   const inner=document.createElement('div');inner.dataset.tabId=id;inner.setAttribute('aria-expanded','false');
   inner.dataset.state='closed';inner.style.cssText='display:flex;align-items:center;min-width:0;width:100%';
   inner.append(...tab.children);tab.append(inner);
   const activator=tabButton(tab);activator.setAttribute('role','tab');
   inner.oncontextmenu=event=>{
     event.preventDefault();commandMenus++;
     inner.setAttribute('aria-expanded','true');inner.dataset.state='open';
     const menu=document.createElement('div');menu.setAttribute('role','menu');document.body.append(menu);
     const dismiss=()=>{inner.setAttribute('aria-expanded','false');inner.dataset.state='closed';menu.remove();};
     const item=(name,key,click)=>{
       const b=document.createElement('button');b.setAttribute('role','menuitem');b.setAttribute('aria-disabled','false');
       if(key)b.setAttribute('aria-keyshortcuts',key);b.textContent=name+key;b.onclick=click;menu.append(b);return b;
     };
     item(tabPins.has(id)?'Unpin from sidebar':'Pin to sidebar','P',()=>{tabPins.has(id)?tabPins.delete(id):tabPins.add(id);dismiss();});
     item('Close','W',()=>{dismiss();tab.querySelector('[data-app-shell-tab-close-button]').click();});
     const all=item('Close all tabs','',()=>{
       closeRequests++;dismiss();
       const box=document.createElement('div');box.setAttribute('role','dialog');
       const button=document.createElement('button');button.textContent='Confirm close all';
       button.onclick=()=>{confirmations++;for(const other of [...tabRoot.children])if(!tabPins.has(other.dataset.tabId))other.remove();box.remove();};
       box.append(button);document.body.append(box);
     });
     if(itemDisabled)all.setAttribute('aria-disabled','true');
     inner.onkeydown=event=>{if(event.key==='Escape'&&menu.contains(document.activeElement))dismiss();};
   };
   return tab;
 };
 window.firstCommandTab=commandTab('text-editor:local:C:/Fixture/north/notes.txt','north/notes.txt');
 window.otherCommandTab=commandTab('diff','Changes');mark(firstCommandTab,true);
 const pinnedFiles=new PinnedFiles(localStorage);
 window.tools=new NativeTabTools({host:main,get context(){return context},layoutOwner:owner,
   savedBookmarks:()=>pathsOverride??pinnedFiles.get(context.rootPath),
   openBookmark:(path,current)=>new Promise(resolve=>{routes.push(path);decisions.push({current,resolve});}),
   announce:message=>notices.push(message)
 });
 tools.start();
};
window.command=(name)=>document.querySelector('[data-code-codex-owned="native-tab-commands"]')?.shadowRoot?.querySelector('.'+name);
window.nextDecision=(accepted)=>decisions.shift().resolve(accepted);
</script>`;
const server=createServer((request,response)=>{
  response.setHeader('Content-Type',request.url==='/fixture.js'?'text/javascript':'text/html; charset=utf-8');
  response.end(request.url==='/fixture.js'?bundle:html);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
const report={passed:false,checks:[],source,fixtureBundle:hash(bundle),limits:['Actual overflow, native menu, and saved-bookmark controls in a synthetic file/browser/Changes strip.','Fixture native handlers model menu, confirmation and pin-protection. Real-host close, navigation, persistence and geometry need independent acceptance.']};
try {
  browser=await launchFixture(`http://127.0.0.1:${server.address().port}`);
  const e=browser.evaluate;
  const check=async(name,expression)=>{
    const pass=await e(`Boolean(${expression})`);
    if(!pass) report.failureState=await e(`({scope:window.owner?.frame(window.context)?.id,width:strip.clientWidth,scrollWidth:strip.scrollWidth,widths:[...tabRoot.children].map(t=>t.getBoundingClientRect().width),leased:strip.hasAttribute('data-opswolf-native-tab-strip'),errors:window.errors})`);
    report.checks.push({name,passed:pass});console.log(`${pass?'PASS':'FAIL'} ${name}`);assert.equal(pass,true,name);
  };
  const hit=async selector=>{
    const point=await e(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    await browser.command('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...point});
    await browser.command('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...point});
  };
  await check('Original mixed tabs inside the observed single wrapper gain readable widths and overflow',`strip.scrollWidth>strip.clientWidth&&strip.firstElementChild===originalWrapper&&original.every((tab,i)=>tabRoot.children[i]===tab&&tab.getBoundingClientRect().width>=131)&&strip.nextElementSibling.id==='add'`);
  await check('No pin migration, selection, or tab creation is performed on startup',`nativeClicks===0&&tabRoot.children.length===5&&localStorage.getItem('code-codex:pinned-files:v1')===pinBytes`);
  await e(`window.vertical=scrollY;tabButton(last).click()`);await delay(80);
  await check('Native selection reveals an offscreen file horizontally without moving the page',`nativeClicks===1&&inside(last,strip)&&scrollY===vertical`);
  await e(`window.scrollBefore=strip.scrollLeft;window.zoomAllowed=strip.dispatchEvent(new WheelEvent('wheel',{deltaY:-90,bubbles:true,cancelable:true,ctrlKey:true}))`);
  await check('Ctrl wheel is not captured by tab overflow',`zoomAllowed&&strip.scrollLeft===scrollBefore`);
  await e(`window.wheelAllowed=strip.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}))`);
  await check('Vertical wheel on a crowded strip scrolls tabs without selecting them',`!wheelAllowed&&strip.scrollLeft<scrollBefore&&nativeClicks===1`);
  await e(`tabButton(north).focus({preventScroll:true})`);
  await check('Keyboard focus reveals out-of-view tabs without clicking them',`inside(north,strip)&&nativeClicks===1&&tabButton(north)===document.activeElement`);
  await e(`window.menuUntouched=clickMenu(north)&&keyMenu(north);`);
  await check('Native right-click and Shift+F10 remain with the original tab handler',`menuUntouched&&nativeMenus===1&&nativeKeys===1&&nativeClicks===1`);
  await e(`strip.scrollLeft=0;window.boundaryWheel=strip.dispatchEvent(new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true}))`);
  await check('Wheel at the scroll boundary is not consumed',`boundaryWheel&&strip.scrollLeft===0`);
  const viewportPoint=await e(`(()=>{const r=strip.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  await browser.command('Input.dispatchMouseEvent',{type:'mouseWheel',...viewportPoint,deltaX:120,deltaY:0});await delay(70);
  await check('Native horizontal trackpad input scrolls the original viewport directly',`strip.scrollLeft>0&&nativeClicks===1`);
  await e(`document.querySelector('#row').style.width='280px';tabButton(web).click()`);await delay(90);
  await check('Narrow right panel reveals the selected browser and keeps original sibling order',`inside(web,strip)&&strip.nextElementSibling.id==='add'&&document.querySelector('#add').nextElementSibling.id==='divider'`);
  await hit('#add');await hit('#divider');
  await check('New Tab and divider hit targets remain native on a crowded narrow header',`nativePlus===1&&nativeDivider===1&&nativeClicks===2`);
  await e(`frame.removeAttribute('data-app-shell-shared-local-frame')`);await delay(65);
  await check('Marker loss releases the owned horizontal layout while preserving original nodes',`!strip.hasAttribute('data-opswolf-native-tab-strip')&&getComputedStyle(strip).overflowX==='clip'&&strip.firstElementChild===originalWrapper&&original.every((tab,i)=>tabRoot.children[i]===tab)`);
  await e(`frame.setAttribute('data-app-shell-shared-local-frame','')`);await delay(65);
  await check('Requalification restores one overflow stylesheet without changing the composer',`strip.hasAttribute('data-opswolf-native-tab-strip')&&document.querySelectorAll('[data-code-codex-owned="native-tab-overflow"]').length===1&&document.querySelector('#composer').value==='Keep the native composer'`);
  await e(`document.querySelector('#row').style.display='none'`);await delay(65);
  await check('An original right strip hidden only by its parent CSS releases overflow',`!strip.hasAttribute('data-opswolf-native-tab-strip')&&!document.querySelector('[data-code-codex-owned="native-tab-overflow"]')`);
  await e(`document.querySelector('#row').style.display=''`);await delay(65);
  await check('Restoring the original row CSS reapplies exactly one qualified style lease',`strip.hasAttribute('data-opswolf-native-tab-strip')&&document.querySelectorAll('[data-code-codex-owned="native-tab-overflow"]').length===1`);
  await e(`window.dup=document.createElement('div');dup.dataset.appShellTabStripController='right';strip.after(dup)`);await delay(65);
  await check('A second rendered native strip is ambiguous and releases overflow ownership',`!strip.hasAttribute('data-opswolf-native-tab-strip')&&!dup.hasAttribute('data-opswolf-native-tab-strip')`);
  await e(`dup.hidden=true;tools.refresh()`);
  await check('An inactive duplicate strip is ignored without styling it',`strip.hasAttribute('data-opswolf-native-tab-strip')&&!dup.hasAttribute('data-opswolf-native-tab-strip')`);
  await e(`window.old=strip;window.replacement=document.createElement('div');replacement.dataset.appShellTabStripController='right';replacement.id='strip';old.replaceWith(replacement);window.strip=replacement;window.tabRoot=replacement;window.replacementTab=addTab('diff','Replacement Changes');mark(replacementTab,true)`);await delay(75);
  await check('Native strip replacement transfers one lease, leaving detached nodes untouched',`!old.hasAttribute('data-opswolf-native-tab-strip')&&strip.hasAttribute('data-opswolf-native-tab-strip')&&document.querySelectorAll('[data-code-codex-owned="native-tab-overflow"]').length===1`);
  await hit('#strip button[data-app-shell-tab-close-button]');
  await check('The original native close button works with overflow enabled',`nativeClose===1&&!replacementTab.isConnected`);
  await e(`tools.dispose();document.querySelector('#add').click()`);
  await check('Disposal releases the stylesheet and listeners without changing native metadata',`!document.querySelector('[data-code-codex-owned="native-tab-overflow"]')&&!strip.hasAttribute('data-opswolf-native-tab-strip')&&nativePlus===2&&localStorage.getItem('code-codex:pinned-files:v1')===pinBytes&&errors.length===0`);
  await e(`setupCommands()`);
  await check('Native HTML trigger and old project bookmarks expose both commands with no automatic actions',
    `command('close')&&!command('close').hidden&&!command('restore').hidden&&!routes.length&&!commandMenus&&!closeRequests&&!tabPins.size&&localStorage.getItem('code-codex:pinned-files:v1')===pinBytes`);
  await e(`clickMenu(firstCommandTab);document.querySelector('[role=menuitem][aria-keyshortcuts=P]').click();command('close').click()`);
  await check('Toolbar asks the original native Close all handler once and leaves its confirmation untouched',
    `commandMenus===2&&closeRequests===1&&!confirmations&&document.querySelector('[role=dialog] button').textContent==='Confirm close all'&&tabRoot.children.length===2&&notices.length===1`);
  await e(`document.querySelector('[role=dialog] button').click()`);
  await check('Owner-operated native confirmation preserves the tab pinned through its original handler',
    `confirmations===1&&tabRoot.children.length===1&&firstCommandTab.isConnected&&tabPins.has(firstCommandTab.dataset.tabId)&&!otherCommandTab.isConnected&&localStorage.getItem('code-codex:pinned-files:v1')===pinBytes`);
  await e(`setupCommands();window.beforeClose=command('close');firstCommandTab.firstElementChild.removeAttribute('aria-expanded');tools.refresh();beforeClose.click()`);
  await check('Unsupported native menu branch keeps bookmarks available and sends no menu event',
    `command('close').hidden&&command('close').disabled&&command('restore')&&!commandMenus&&!closeRequests`);
  await e(`setupCommands();itemDisabled=true;command('close').click()`);
  await check('Disabled native Close all item is never forwarded to a confirmation',
    `commandMenus===1&&!closeRequests&&!confirmations&&notices.length===1&&!document.querySelector('[role=dialog]')`);
  await e(`setupCommands();window.savedProject=new PinnedFiles(localStorage).get(context.rootPath);command('restore').click();command('restore').click();command('close').click()`);
  await check('Bookmark restore opens only the first saved project path while waiting for its accepted route',
    `savedProject.length===2&&routes.length===1&&routes[0]===savedProject[0]&&decisions.length===1&&decisions[0].current()&&command('restore').disabled&&command('close').disabled&&!commandMenus&&!notices.length`);
  await e(`pathsOverride=['later.txt'];nextDecision(true)`);
  await check('Only acceptance advances to the next original snapshot entry',
    `routes.length===2&&routes[1]===savedProject[1]&&decisions.length===1&&decisions[0].current()&&!notices.length`);
  await e(`nextDecision(true)`);
  await check('Completed restore reports accepted count while preserving UTF-8 path bytes and native pins',
    `notices.length===1&&notices[0].startsWith('2 of 2')&&!routes.includes('later.txt')&&!routes.includes('keep.txt')&&!tabPins.size&&!command('restore').disabled&&localStorage.getItem('code-codex:pinned-files:v1')===pinBytes`);
  await e(`setupCommands();pathsOverride=['one','two','two','three'];command('restore').click();nextDecision(true)`);
  await e(`nextDecision(false)`);
  await check('Refused navigation stops at the first failure and reports only accepted unique paths',
    `JSON.stringify(routes)==='["one","two"]'&&!decisions.length&&notices.length===1&&notices[0].startsWith('1 of 3')`);
  await e(`setupCommands();command('restore').click();window.savedContext=context;context={...context,rootPath:'C:/Other'}`);
  await check('Pending bookmark route observes a workspace change immediately',`!decisions[0].current()`);
  await e(`nextDecision(true)`);
  await check('Returning from a stale route never advances bookmarks or announces successful restore',
    `routes.length===1&&!decisions.length&&!notices.length`);
  await e(`context=savedContext;setupCommands();window.detachedRestore=command('restore');window.detachedClose=command('close');command('restore').click();window.beforeStrip=strip;
    window.tempStrip=strip.cloneNode(true);strip.replaceWith(tempStrip);window.strip=tempStrip;tools.refresh()`);
  await check('Replacement strip retires the pending route before the next saved path',`!decisions[0].current()&&!detachedRestore.isConnected`);
  await e(`nextDecision(true);detachedRestore.click();detachedClose.click()`);
  await check('Detached toolbar commands cannot dispatch into the replacement strip',
    `routes.length===1&&!decisions.length&&!commandMenus&&!notices.length`);
  await e(`setupCommands();window.disposedClose=command('close');window.disposedRestore=command('restore');disposedRestore.click();tools.dispose();`);
  await check('Controller disposal invalidates the in-flight bookmark route',`!decisions[0].current()&&!command('close')&&!command('restore')`);
  await e(`nextDecision(true);disposedRestore.click();disposedClose.click()`);
  await check('Disposed command handlers leave native tabs, pins, storage and remaining routes untouched',
    `routes.length===1&&!decisions.length&&!commandMenus&&!notices.length&&tabRoot.children.length===2&&localStorage.getItem('code-codex:pinned-files:v1')===pinBytes`);
  await e(`setupCommands();command('restore').click();const parent=strip.parentNode,after=strip.nextSibling;strip.remove();parent.insertBefore(strip,after);`);
  await delay(55);
  await check('A transient remount of the same original strip invalidates the pending bookmark guard',`!decisions[0].current()`);
  await e(`nextDecision(true)`);
  await check('Remounted source cannot continue the previous request into additional files',
    `routes.length===1&&!decisions.length&&!notices.length&&localStorage.getItem('code-codex:pinned-files:v1')===pinBytes&&errors.length===0`);
  report.passed=true;
}catch(error){report.error=String(error);throw error;}
finally{
  writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  await browser?.close();await new Promise(resolve=>server.close(resolve));stop();
}
