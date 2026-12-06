import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {build,stop} from '../packages/explorer-ui/node_modules/esbuild/lib/main.js';
import {launchFixture} from './browser-fixture.mjs';

const root=resolve(import.meta.dirname,'..');
const label=process.argv[process.argv.indexOf('--label')+1];
const out=resolve(root,'artifacts/native-editor-overhaul/home-layout',process.argv.includes('--label') && /^[a-z0-9-]+$/.test(label ?? '') ? label : '');
const sources=['packages/explorer-ui/src/home-view.ts','packages/explorer-ui/src/inject.ts','packages/explorer-ui/src/native-structure-changes.ts','packages/explorer-ui/src/adapters/codex-26.715.ts','packages/explorer-ui/src/adapters/editor-workspace.ts','scripts/test-native-home-layout.mjs'];
const hash=path=>createHash('sha256').update(readFileSync(resolve(root,path))).digest('hex');
const before=Object.fromEntries(sources.map(path=>[path,hash(path)]));
const bundle=(await build({
 bundle:true,write:false,format:'iife',target:'chrome120',
 loader:{'.png':'dataurl','.webp':'dataurl'},
 define:{__CODE_CODEX_VERSION__:'"0.0.0"',__CODE_CODEX_PLUGIN_CATALOG__:'[]',__CODE_CODEX_STARTUP_EXAMPLES__:'[]',
   __CODE_CODEX_PIXEL_SCULPT_IMAGE__:'""',__CODE_CODEX_STARTUP_TRANSITION_CSS__:'""',__CODE_CODEX_PPT_WORKER_SOURCE__:'""',
   __CODE_CODEX_PPT_WASM_BASE64__:'""',__CODE_CODEX_PPT_VIEWER_STYLES__:'""'},
 stdin:{resolveDir:resolve(root,'packages/explorer-ui/src'),loader:'ts',contents:
   "import {isHomeWorkspaceView} from './home-view'; import {installInjector} from './inject'; window.isHome=isHomeWorkspaceView; window.installFixtureInjector=installInjector;"}
})).outputFiles[0].contents;
async function exercise(){
 const checks=[];const check=(name,value)=>checks.push({name,passed:!!value});
 document.body.innerHTML='<nav data-app-navigation-rail><button id="home" data-sidebar-destination="builtin:home" aria-expanded="false" data-state="closed">Home</button></nav><button data-app-shell-sidebar-trigger></button><div data-app-shell-workspace-row="true"><aside class="app-shell-left-panel"></aside><div id="frame" data-app-shell-shared-local-frame><div data-app-shell-active-page="true"><div class="MainContentClip_fixture"><main data-app-shell-main-surface="default"><article data-response-annotation-conversation="thread_home_fixture"></article><div data-above-composer-conversation-id="thread_home_fixture"></div></main></div></div></div></div>';
 const home=document.querySelector('#home'),frame=document.querySelector('#frame'),main=document.querySelector('main'),response=document.querySelector('article');
 const composer=main.querySelector('[data-above-composer-conversation-id]');
 check('Popover Home with qualified conversation works before sidebar interaction',isHome());
 composer.hidden=true;
 check('A hidden composer inside a visible main cannot qualify Home',!isHome());
 composer.hidden=false;
 composer.inert=true;
 check('An inert composer cannot qualify Home',!isHome());
 composer.inert=false;
 composer.setAttribute('aria-hidden','true');
 check('An aria-hidden composer cannot qualify Home',!isHome());
 composer.removeAttribute('aria-hidden');
 composer.style.display='none';
 check('A display-none composer cannot qualify Home',!isHome());
 composer.style.display='';
 main.after(composer);
 check('A cached sibling composer in the same shared frame cannot qualify Home',!isHome());
 main.append(composer);
 home.setAttribute('aria-expanded','true');check('Home popover expansion does not change workspace ownership',isHome());
 home.setAttribute('aria-current','page');check('Established Home destination remains supported',isHome());
 home.setAttribute('aria-current','false');check('Explicit noncurrent Home is respected',!isHome());home.removeAttribute('aria-current');
 const other=document.createElement('button');other.dataset.sidebarDestination='builtin:automations';other.setAttribute('aria-current','page');home.parentElement.append(other);check('A different current feature never borrows a cached conversation',!isHome());other.remove();
 response.dataset.responseAnnotationConversation='other_home_fixture';check('Conflicting conversation markers fail closed',!isHome());response.dataset.responseAnnotationConversation='thread_home_fixture';
 frame.hidden=true;check('Hidden conversation cannot qualify Home',!isHome());frame.hidden=false;
 frame.setAttribute('data-app-shell-active-page','false');check('Inactive conversation cannot qualify Home',!isHome());frame.removeAttribute('data-app-shell-active-page');
 const duplicate=main.cloneNode(true);main.after(duplicate);check('Multiple active main surfaces stay unknown',!isHome());duplicate.remove();
 frame.removeAttribute('data-app-shell-shared-local-frame');check('Unknown new host shape stays unknown',!isHome());frame.setAttribute('data-app-shell-shared-local-frame','');
 const rail=document.querySelector('aside');rail.remove();check('Conversation without the structural workspace owner stays unknown',!isHome());frame.before(rail);
 const trigger=document.querySelector('[data-app-shell-sidebar-trigger]');
 trigger.remove();check('Missing native shell capability stays unknown',!isHome());
 document.body.prepend(trigger);
 composer.removeAttribute('data-above-composer-conversation-id');
 response.removeAttribute('data-response-annotation-conversation');
 window.__CODE_CODEX_BOOTSTRAP__={token:'fixture',codexVersion:'26.1120.6357',supported:true};
 window.__codeCodex={request:async ({method}) => method === 'explorer.settings.get' ? {collapsed:false,panelWidth:260} : {}};
 window.installFixtureInjector();
 const explorer=()=>document.querySelector(window.__codeCodexRuntimeOwner?.tagName || 'fixture-missing');
 const waitFor=async predicate=>{
  for(let i=0;i<40;i++){
   if(predicate())return true;
   await new Promise(resolve=>setTimeout(resolve,25));
  }
  return false;
 };
 const mounted=()=>explorer()?.parentElement?.matches('[data-app-shell-workspace-row]') &&
   explorer()?.nextElementSibling===frame && !explorer()?.hasAttribute('data-home-view-hidden');
 check('Cold injector starts with a hidden body host while identity is pending',await waitFor(()=>
   explorer()?.parentElement===document.body && explorer()?.hasAttribute('data-home-view-hidden')));
 composer.setAttribute('data-above-composer-conversation-id','thread_home_fixture');
 check('Late composer identity alone remounts the actual injector beside the frame',await waitFor(mounted));
 composer.hidden=true;
 check('Hiding the owned composer alone retires the mounted tree',await waitFor(()=>
   explorer()?.parentElement===document.body && explorer()?.hasAttribute('data-home-view-hidden')));
 composer.hidden=false;
 check('Restoring composer visibility alone remounts the tree',await waitFor(mounted));
 return checks;
}
const server=createServer((req,res)=>{res.setHeader('Content-Type',req.url==='/fixture.js'?'text/javascript':'text/html');res.end(req.url==='/fixture.js'?bundle:'<!doctype html><meta charset="utf-8"><body><script src="/fixture.js"></script>');});
let browser;
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));browser=await launchFixture(`http://127.0.0.1:${server.address().port}`);
 const checks=await browser.evaluate('('+exercise.toString()+')()');
 const report={sources:before,checks,sourceUnchanged:sources.every(path=>hash(path)===before[path]),passed:checks.every(check=>check.passed)};
 mkdirSync(out,{recursive:true});writeFileSync(resolve(out,'result.json'),JSON.stringify(report,null,2)+'\n');
 for(const check of checks)console.log(`${check.passed?'PASS':'FAIL'} ${check.name}`);
 assert.ok(report.passed&&report.sourceUnchanged);
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));await stop();}
