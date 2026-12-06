import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {build, stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture, delay} from './browser-fixture.mjs';

const root = resolve(import.meta.dirname,'..');
const source = 'packages/explorer-ui/src/host/native-file-header.ts';
const baseline = process.argv.includes('--baseline');
const index = process.argv.indexOf('--label');
const label = index < 0 ? 'current' : process.argv[index+1];
assert.match(label,/^[a-zA-Z0-9_-]+$/);
const out = resolve(root,'artifacts/native-file-header',label);
const sha = path => createHash('sha256').update(readFileSync(resolve(root,path))).digest('hex');
const sources = Object.fromEntries([source,'scripts/test-native-file-header.mjs'].map(path=>[path,sha(path)]));
const bundle = baseline ? Buffer.from('window.adapter={NativeFileHeader:class{refresh(){}dispose(){}}};') :
  (await build({entryPoints:[resolve(root,source)],format:'iife',globalName:'adapter',bundle:true,write:false,target:'chrome120'})).outputFiles[0].contents;

function fixture() {
  const w = window, doc = document;
  const node = (parent,tag,attrs={}) => {
    const el=doc.createElement(tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    parent.append(el);return el;
  };
  const button = (parent,label,fn) => {
    const b=node(parent,'button',{'aria-label':label});b.textContent=label;b.onclick=fn;return b;
  };
  w.setup = (opts={}) => {
    w.stop?.();doc.body.replaceChildren();
    const counts={mode:0,search:0,path:0,changes:0,overflow:0,hostClosed:0,mounts:0};
    const panel=node(doc.body,'div',{role:'tabpanel','data-app-shell-tab-panel-controller':'right','data-tab-id':'file:local:/fixture/notes.md'});
    const header=node(panel,'div'),container=node(header,'div',{class:'@container/file-header',id:'container'});
    container.style.width=(opts.width??480)+'px';
    const row=node(container,'div',{class:'flex',id:'row'});
    const path=button(node(row,'div'),'notes.md',()=>counts.path++);path.style.width='112px';
    const changes=button(node(row,'div'),'Show changes',()=>counts.changes++);changes.style.width='97px';
    const item=node(row,'div',{'data-viewer-header-item':'',class:'flex',id:'item'});
    const wide=node(item,'div',{class:'hidden items-center gap-1.5 [@container_file-header_(min-width:625px)]:flex',id:'wide'});
    const trigger=button(item,'File controls',()=>{
      counts.overflow++;trigger.setAttribute('aria-expanded',String(trigger.getAttribute('aria-expanded')!=='true'));
    });
    trigger.className='[@container_file-header_(min-width:625px)]:hidden';trigger.id='trigger';trigger.textContent='…';
    trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-expanded','false');
    const editor=node(panel,'textarea');editor.value='Keep native buffer';
    if(opts.sourceOnly)panel.dataset.tabId='text-editor:local:/fixture/code.ts';
    if(opts.unqualified)wide.classList.remove('[@container_file-header_(min-width:625px)]:flex');
    if(opts.open)trigger.setAttribute('aria-expanded','true');
    if(opts.focus)trigger.focus();
    let search,mode,loaded=false,job=0;
    const native = new ResizeObserver(([entry])=>{
      const ready=entry.contentRect.width>0&&entry.contentRect.height>0;
      if(!ready) {clearTimeout(job);wide.replaceChildren();loaded=false;return;}
      if(loaded)return;
      loaded=true;
      if(trigger.getAttribute('aria-expanded')==='true'){counts.hostClosed++;trigger.setAttribute('aria-expanded','false');}
      job=setTimeout(()=>{
        counts.mounts++;if(!opts.noSearch)search=button(wide,'Search in files',()=>counts.search++);
        if(!opts.noMode)mode=button(wide,'View source',()=>{
          counts.mode++;
          const text=mode.textContent==='View source'?'View preview':'View source';
          mode.textContent=text;mode.setAttribute('aria-label',text);
        });
      },opts.delay??12);
    });
    native.observe(wide);
    let raf=0,live=true;
    const changed=()=>{if(live&&!raf)raf=requestAnimationFrame(()=>{raf=0;controller.refresh();});};
    const controller=new w.adapter.NativeFileHeader(header,changed);
    const observer=new MutationObserver(changed);
    observer.observe(header,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','aria-expanded','class','aria-hidden','inert','style']});
    w.state={panel,header,container,row,item,wide,trigger,path,changes,editor,counts,controller,
      get search(){return search;},get mode(){return mode;}};
    w.stop=()=>{live=false;observer.disconnect();native.disconnect();clearTimeout(job);cancelAnimationFrame(raf);controller.dispose();};
    controller.refresh();
  };
}
const html='<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box}body{margin:8px;font:13px system-ui}#container{container:file-header/inline-size;border:1px solid}'+
  '.flex{display:flex;align-items:center;gap:4px}#row{width:100%}#row>div{flex:none}button{height:30px;white-space:nowrap}#wide{display:none;align-items:center;gap:4px}#trigger{display:block}'+
  '@container file-header (min-width:625px){#wide{display:flex;min-width:1px;min-height:1px}#trigger{display:none}}</style><script src="/module.js"></script><body><script>('+fixture.toString()+')()</script>';
const server=createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':req.url==='/module.js'?'text/javascript':'text/html;charset=utf-8'});
  res.end(req.url==='/module.js'?bundle:html);
});
const checks=[];
let browser;
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  browser=await launchFixture('http://127.0.0.1:'+server.address().port);
  const ev=browser.evaluate;
  const check=async(name,expr)=>{const pass=await ev('Boolean('+expr+')');checks.push({name,pass});console.log((pass?'PASS ':'FAIL ')+name);};
  const hit=async(expr)=>{
    const pt=await ev('(()=>{const node='+expr+';if(!node?.getClientRects().length)return null;const b=node.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2};})()');
    if(!pt)return;
    await browser.command('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,...pt});
    await browser.command('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,...pt});
  };
  await ev('setup({delay:120})');
  await check('Lazy mount keeps original overflow until search and mode exist','state.trigger.getClientRects().length&&!state.counts.overflow');
  await delay(200);
  await check('Compact width exposes both original controls and retires ellipsis','state.search?.isConnected&&state.mode?.isConnected&&!state.trigger.getClientRects().length');
  await ev('window.modeBefore=state.mode;window.searchBefore=state.search');
  for(const control of ['search','mode','path','changes'])await hit('state.'+control);
  await check('All four original controls remain physically operable','state.counts.search===1&&state.counts.mode===1&&state.counts.path===1&&state.counts.changes===1&&!state.counts.overflow');
  await check('Native mode handler stays mounted when label changes','state.mode&&state.mode===modeBefore&&state.search===searchBefore&&state.mode.textContent==="View preview"&&state.editor.value==="Keep native buffer"');
  await ev('state.search?.remove()');await delay(60);
  await check('Same-group native action remount preserves overflow while Search is absent','!!state.trigger.getClientRects().length');
  await ev('if(searchBefore)state.wide.prepend(searchBefore)');await delay(80);
  await check('Search returning to the same group restores inline mode without losing original actions','state.controller.promoting&&state.search?.isConnected&&state.mode===modeBefore&&!state.trigger.getClientRects().length');
  await ev('state.container.style.width="285px"');await delay(120);
  await check('Narrow header wraps original actions into normal flow with path and changes retained',
    'state.search?.isConnected&&state.mode?.isConnected&&!state.trigger.getClientRects().length&&state.mode.getBoundingClientRect().top>state.path.getBoundingClientRect().top&&state.editor.getBoundingClientRect().top>=state.mode.getBoundingClientRect().bottom');
  await hit('state.mode');await hit('state.changes');
  await check('Wrapped source and Changes remain distinct hit targets','state.counts.mode===2&&state.counts.changes===2');
  await ev('state.container.style.width="110px";document.body.focus()');await delay(190);
  await check('Insufficient width restores original compact layout','!state.controller.promoting&&!!state.trigger.getClientRects().length');
  await ev('state.container.style.width="470px"');await delay(125);
  await check('Recovered width reacquires without original node replacement','state.controller.promoting&&!state.trigger.getClientRects().length&&state.wide.parentElement===state.item');
  await ev('state.container.style.width="700px"');await delay(110);
  await check('Naturally wide layout keeps native actions without an owned lease','!state.controller.promoting&&!state.trigger.getClientRects().length&&state.mode?.isConnected');
  await ev('setup({open:true})');await delay(120);
  await check('An already-open native file popup is never closed by initial mounting','!state.controller.promoting&&!state.counts.hostClosed&&!state.counts.mounts&&state.trigger.getAttribute("aria-expanded")==="true"');
  await ev('setup({focus:true})');await delay(100);
  await check('Focused compact trigger remains operable','document.activeElement===state.trigger&&!!state.trigger.getClientRects().length&&!state.controller.promoting');
  await ev('state.editor.focus()');await delay(145);
  await check('Moving focus off compact trigger allows native inline mount','state.controller.promoting&&state.mode?.isConnected&&document.activeElement===state.editor');
  await ev('state.wide.style.color="rgb(1, 2, 3)";state.trigger.style.marginInlineStart="6px";state.panel.inert=true;state.controller.refresh()');await delay(90);
  await check('Inert panel releases lease and retains latest host declarations','!state.controller.promoting&&!state.item.hasAttribute("data-opswolf-inline-file-controls")&&state.wide.style.color==="rgb(1, 2, 3)"&&state.trigger.style.marginInlineStart==="6px"');
  await ev('setup({noSearch:true})');await delay(840);
  await check('Without the native Search affordance the compact layout is restored','!state.controller.promoting&&!!state.trigger.getClientRects().length&&!state.counts.overflow');
  await ev('setup({noMode:true,sourceOnly:true})');await delay(145);
  await hit('state.search');
  await check('A plain Source file exposes original Search alone','state.search?.isConnected&&!state.mode&&!state.trigger.getClientRects().length&&state.counts.search===1');
  await ev(`window.lateAction=document.createElement('button');lateAction.textContent='View preview';lateAction.onclick=()=>state.counts.mode++;state.wide.append(lateAction);`);await delay(75);
  await hit('lateAction');
  await check('A later native action remains in the same qualified group and receives clicks',
    'state.controller.promoting&&!state.trigger.getClientRects().length&&lateAction.parentNode===state.wide&&state.counts.mode===1');
  await ev('setup({unqualified:true})');await delay(130);
  await check('Unrecognized native shape is untouched','!state.controller.promoting&&!state.counts.mounts&&!!state.trigger.getClientRects().length');
  await ev('setup();');await delay(130);
  await ev('state.panel.dataset.tabId="browser:other";state.controller.refresh()');await delay(80);
  await check('A reused panel that becomes a browser releases ownership','!state.controller.promoting&&!!state.trigger.getClientRects().length');
  await ev('setup()');await delay(130);
  await ev('state.controller.dispose()');await delay(120);await hit('state.trigger');
  await check('Dispose restores original compact trigger and handler with no owned styles','!state.controller.promoting&&!document.querySelector("[data-code-codex-owned=inline-file-header]")&&state.counts.overflow===1&&state.editor.value==="Keep native buffer"');
  assert.ok(checks.every(check=>check.pass),'Native header behavior checks failed');
} finally {
  mkdirSync(out,{recursive:true});writeFileSync(resolve(out,'result.json'),JSON.stringify({baseline,sources,checks,passed:checks.every(check=>check.pass)&&!!checks.length},null,2)+'\n');
  await browser?.close();await new Promise(resolve=>server.close(resolve));await stop();
}
