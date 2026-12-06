import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {build, stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture} from './browser-fixture.mjs';

const root = resolve(import.meta.dirname, '..');
const source = 'packages/explorer-ui/src/host/native-tab-actions.ts';
const labelIndex = process.argv.indexOf('--label');
const label = labelIndex < 0 ? 'current' : process.argv[labelIndex+1];
assert.match(label,/^[a-zA-Z0-9_-]+$/);
const output = resolve(root,'artifacts/native-editor-overhaul/tab-actions',label);
const sources = Object.fromEntries([source,'scripts/test-native-tab-actions.mjs'].map(path =>
  [path,createHash('sha256').update(readFileSync(resolve(root,path))).digest('hex')]));
const bundle = (await build({entryPoints:[resolve(root,source)],bundle:true,format:'iife',
  globalName:'tabActions',target:'chrome120',write:false})).outputFiles[0].contents;

async function run() {
  const {canRequestNativeCloseAll:can,requestNativeCloseAll:request} = window.tabActions;
  const results = [];
  const check = (name,condition) => results.push({name,pass:!!condition});
  const add = (parent,tag,attrs = {},text = '') => {
    const el = document.createElement(tag);Object.entries(attrs).forEach(([key,value])=>el.setAttribute(key,value));
    el.textContent = text;parent.append(el);return el;
  };
  const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
  function setup(options={}) {
    document.body.replaceChildren();
    const s = {current:true,contexts:0,clicks:0,confirms:0,escapes:0};
    const frame = add(document.body,'div',{'data-app-shell-shared-local-frame':''});
    const header = add(frame,'header',{'data-app-shell-titlebar':''});
    const strip = add(header,'div',{'data-app-shell-tab-strip-controller':'right'});
    const tab = add(strip,'div',{'data-app-shell-tab-controller':'right','data-tab-id':'browser:one'});
    const trigger = add(tab,'div',{'data-tab-id':'browser:one','aria-expanded':'false','data-state':'closed'});
    const button = add(trigger,'button',{role:'tab','aria-selected':'true'},'Native browser');
    Object.assign(s,{frame,strip,tab,trigger,button});
    function menu() {
      const root = add(document.body,'div',{role:'menu'});
      const pin = options.unpin ? 'Unpin from sidebar' : 'Pin to sidebar';
      if (!options.noPin) add(root,'div',{role:'menuitem','aria-keyshortcuts':'P'},pin+'P');
      add(root,'div',{role:'menuitem','aria-keyshortcuts':'W'},'CloseW');
      const item = add(root,'div',{role:'menuitem','aria-disabled':String(!!options.disabled),tabindex:'-1'},'Close all tabs');
      item.onclick = () => {
        s.clicks++;
        root.remove();
        const confirm = add(document.body,'div',{role:'dialog'});
        add(confirm,'button',{},'Close all').onclick = ()=>s.confirms++;
      };
      return {root,item};
    }
    s.menu = menu;
    trigger.oncontextmenu = event => {
      event.preventDefault();s.contexts++;
      const show = () => {
        if (options.reject) return;
        if (!options.noMarker) {trigger.setAttribute('aria-expanded','true');trigger.dataset.state='open';}
        if (!options.noMenu) {
          const m = menu();m.item.focus();
          if (options.duplicate) menu();
        }
        options.afterOpen?.(s);
      };
      if (options.delay) setTimeout(show,options.delay);else show();
    };
    trigger.onkeydown = event => {if (event.key === 'Escape') {s.escapes++;document.activeElement?.closest('[role="menu"]')?.remove();}};
    s.request = () => request(frame,()=>s.current);
    return s;
  }
  let s = setup();
  check('Original selected HTML trigger qualifies',can(s.frame));
  check('Native Close all receives one dispatch and original confirmation remains visible',await s.request() && s.contexts===1 && s.clicks===1 && !s.confirms && !!document.querySelector('[role="dialog"]'));
  s=setup({unpin:true});check('Pinned selected tab has a valid original Unpin menu signature',await s.request() && s.clicks===1 && !s.confirms);
  s=setup();s.trigger.removeAttribute('aria-expanded');
  check('Native OS or unknown trigger is never dispatched',!can(s.frame) && !await s.request() && !s.contexts);
  for (const role of ['menu','dialog']) {
    s=setup();add(document.body,'div',{role},'Open');
    check('Preexisting '+role+' stays untouched',!can(s.frame) && !await s.request() && !s.contexts);
  }
  s=setup({reject:true});check('Native menu rejection has no automatic retry',!await s.request() && s.contexts===1 && !s.clicks);
  s=setup({noMarker:true});check('New menu without originating trigger marker is untouched',!await s.request() && !s.clicks && !s.escapes);
  s=setup({noMenu:true});check('Expanded trigger alone cannot close tabs',!await s.request() && !s.clicks);
  s=setup({duplicate:true});check('Competing new menus prevent dispatch and dismissal',!await s.request() && !s.clicks && !s.escapes);
  s=setup({afterOpen:o=>{
    const other=add(o.strip,'div',{'data-app-shell-tab-controller':'right','data-tab-id':'browser:other'});
    add(other,'div',{'data-tab-id':'browser:other','aria-expanded':'true'},'Other trigger');
  }});check('A second expanded tab trigger leaves the menu untouched',!await s.request() && !s.clicks && !s.escapes);
  s=setup({noPin:true});check('Incomplete native signature leaves menu untouched',!await s.request() && !s.clicks && !s.escapes);
  s=setup({disabled:true});check('Disabled action never dispatches and only owned menu receives cleanup',!await s.request() && !s.clicks && s.escapes===1);
  s=setup({afterOpen:o=>{o.current=false;}});check('Context change invalidates action and cleanup',!await s.request() && !s.clicks && !s.escapes);
  s=setup({afterOpen:o=>{o.tab.replaceWith(o.tab.cloneNode(true));}});check('Replaced original tab invalidates action',!await s.request() && !s.clicks);
  s=setup({afterOpen:o=>{o.tab.remove();o.strip.append(o.tab);}});check('Transient tab remount retires pending action',!await s.request() && !s.clicks);
  s=setup({afterOpen:o=>{o.button.setAttribute('aria-selected','false');o.button.setAttribute('aria-selected','true');}});check('Transient selection loss retires pending action',!await s.request() && !s.clicks);
  s=setup({delay:80});const first=s.request();
  check('Concurrent requests dispatch one original context event',!await s.request() && await first && s.contexts===1 && s.clicks===1);
  s=setup({delay:850});const late=s;
  check('Deadline retires transaction before late native popup',!await s.request() && !s.clicks);
  await delay(180);check('Late popup has no retained action listener',!late.clicks && !late.escapes);
  s=setup();s.strip.parentElement.append(s.strip.cloneNode(true));
  check('Multiple active right strips are unavailable',!can(s.frame) && !await s.request() && !s.contexts);
  return results;
}
const server=createServer((req,res)=>{
  if(req.url==='/adapter.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(bundle);return;}
  res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><script src="/adapter.js"></script><body>');
});
let browser;
try {
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  browser=await launchFixture('http://127.0.0.1:'+server.address().port);
  const checks=await browser.evaluate('('+run.toString()+')()');
  const result={sources,checks,passed:checks.every(check=>check.pass)};
  mkdirSync(output,{recursive:true});writeFileSync(resolve(output,'result.json'),JSON.stringify(result,null,2)+'\n');
  for (const check of checks) console.log((check.pass?'PASS ':'FAIL ')+check.name);
  assert.ok(result.passed);
} finally {
  await browser?.close();await new Promise(resolve=>server.close(resolve));await stop();
}
