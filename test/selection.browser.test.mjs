import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {basename,dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {test} from 'node:test';
const base='https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/';
for(const asset of ['embedded-viewer.html','viewer.html'])test(`[PLG-R016] [PLG-R017] [PLG-R019] ${asset} selects real backends and native 256-sample tracing transactionally`,async()=>{
 const {chromium}=await import(pathToFileURL(resolve(process.env.MODELER_PLAYWRIGHT_MODULE)).href);
 const dist=dirname(resolve(process.env.MODELER_TEST_BUNDLE)),html=await readFile(new URL(`../skills/modeler/assets/${asset}`,import.meta.url),'utf8');
 const server=createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html'});r.end(html)});let browser;
 try{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface']});
 const context=await browser.newContext({deviceScaleFactor:3,viewport:{width:640,height:480}});
 await context.route(base+'**',async route=>{
  const url=new URL(route.request().url()),name=basename(url.pathname);let body;
  if(name==='render.js'&&!url.search)body=`export * from '${base}render.js?actual';import {createWebGPUBackend as raster,createWebGPUPathTracerBackend as tracer} from '${base}render.js?actual';
  export async function createWebGPUBackend(c){if(window.rejectBackend)throw Error('Adapter rejected');return raster(c)}
  export async function createWebGPUPathTracerBackend(c,o){window.traceOptions=o;if(window.rejectBackend)throw Error('Adapter rejected');if(window.deferBackend)return new Promise(resolve=>{window.finishBackend=()=>resolve({dispose(){window.lateDisposed=true}})});const b=await tracer(c,o);window.tracer=b;return b}`;
  else body=await readFile(name==='modeler.umd.js'?process.env.MODELER_TEST_BUNDLE:resolve(dist,name),'utf8');
  if(name==='modeler.umd.js') body+=`
;(() => {
  const create = Modeler.createModeler;
  Modeler.createModeler = options => window.lastView = create(options);
})();`;
  await route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body});
 });
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`http://127.0.0.1:${server.address().port}`);
 await page.waitForFunction(()=>document.querySelector('canvas').dataset.state==='compiled'||document.querySelector('#status').textContent==='Compiled');
 if(asset==='embedded-viewer.html') await page.getByRole('slider',{name:'Petals'}).fill('8');
 await page.locator('canvas').hover();await page.getByRole('button',{name:'Modeler actions',exact:true}).click();
 const select=page.getByRole('checkbox',{name:'Ray-tracing',exact:true});
 assert.equal(await select.isChecked(),false);
 assert.equal(await page.locator('#model-actions').evaluate(el=>getComputedStyle(el).fontSize),'14px');
 assert.ok((await select.locator('..').boundingBox()).height>=44);
 assert.equal(await page.locator('canvas').evaluate(c=>!!c.getContext('webgpu')),true);
 async function choose(){await select.click();await page.waitForFunction(()=>!document.querySelector('#model-backend').disabled)}
 await page.evaluate(()=>{window.oldCanvas=document.querySelector('canvas');window.rejectBackend=true});await choose();assert.equal(await select.isChecked(),false);assert.equal(await page.evaluate(()=>oldCanvas===document.querySelector('canvas')),true);assert.match(await page.locator('#model-action-status').textContent(),/Adapter rejected/);
 await page.evaluate(()=>{window.rejectBackend=false;const p=document.querySelector('#preview');p.style.width='48px';p.style.height='48px';p.style.minHeight='0';});
 // Programmatic change avoids the intentionally tiny rendering fixture clipping its menu.
 await page.evaluate(()=>{const s=document.querySelector('#model-backend');s.checked=true;s.dispatchEvent(new Event('change'))});await page.waitForFunction(()=>!document.querySelector('#model-backend').disabled,null,{timeout:75000});
 assert.equal(await select.isChecked(),true,await page.locator('#model-action-status').textContent());console.log('Tracer selected');assert.deepEqual(await page.evaluate(()=>[traceOptions.previewSamples,traceOptions.captureSamples]),[256,256]);assert.deepEqual(await page.locator('canvas').evaluate(c=>[c.width,c.height]),[144,144]);
 await page.waitForFunction(()=>tracer.getProgress().samples===256,null,{timeout:120000});
 assert.equal(await page.evaluate(()=>tracer.getProgress().targetSamples),256);
 const colors=await page.evaluate(async()=>{const p=await tracer.capturePixels(24,24);const values=new Set();for(let i=0;i<p.length;i+=4)values.add(`${p[i]},${p[i+1]},${p[i+2]}`);return values.size});assert.ok(colors>1,'Ray tracer capture is blank');
 // Rejected source preserves the current canvas as well.
 if(asset==='viewer.html'){await page.locator('#source').fill('startshape MISSING');await page.evaluate(()=>{window.oldCanvas=document.querySelector('canvas');const s=document.querySelector('#model-backend');s.checked=false;s.dispatchEvent(new Event('change'))});await page.waitForFunction(()=>!document.querySelector('#model-backend').disabled,null,{timeout:75000});assert.equal(await select.isChecked(),true);assert.equal(await page.evaluate(()=>oldCanvas===document.querySelector('canvas')),true);await page.locator('#compile').click();await page.locator('#source').fill(JSON.parse(await page.locator('#model-source').textContent()));await page.evaluate(()=>{const s=document.querySelector('#model-backend');s.checked=false;s.dispatchEvent(new Event('change'))});await page.waitForFunction(()=>!document.querySelector('#model-backend').disabled);assert.equal(await page.locator('#reset').isEnabled(),true);}
 if(asset==='embedded-viewer.html'){
  assert.deepEqual(await page.evaluate(()=>lastView.getParamValues()),{Petals:8});
  await page.evaluate(()=>{window.rejectBackend=true;const s=document.querySelector('#model-backend');s.checked=false;s.dispatchEvent(new Event('change'))});
  await page.waitForFunction(()=>!document.querySelector('#model-backend').disabled);
  assert.equal(await page.locator('canvas').evaluate(c=>!!c.getContext('webgl2')),true);
  assert.deepEqual(await page.evaluate(()=>lastView.getParamValues()),{Petals:8});
  await page.evaluate(()=>{window.rejectBackend=false});
 }else assert.equal(await page.locator('canvas').evaluate(c=>!!c.getContext('webgpu')),true);
 assert.equal(await select.isChecked(),false);
 await page.evaluate(()=>{window.deferBackend=true;const original=setTimeout;window.setTimeout=(fn,ms,...a)=>original(fn,(ms===10000||ms===60000)?100:ms,...a);const s=document.querySelector('#model-backend');s.checked=true;s.dispatchEvent(new Event('change'))});await page.waitForFunction(()=>!document.querySelector('#model-backend').disabled,null,{timeout:75000});assert.equal(await select.isChecked(),false);await page.evaluate(()=>finishBackend());await page.waitForFunction(()=>window.lateDisposed===true);
 await page.evaluate(()=>{window.lateDisposed=false;window.finishBackend=undefined;const s=document.querySelector('#model-backend');s.checked=true;s.dispatchEvent(new Event('change'))});await page.waitForFunction(()=>typeof window.finishBackend==='function');await page.evaluate(()=>{dispatchEvent(new Event('pagehide'));finishBackend()});await page.waitForFunction(()=>lateDisposed===true);assert.equal(await page.locator('#model-backend').isDisabled(),true);assert.deepEqual(errors,[]);
 console.log(`${asset}: real raster/tracer selection, native DPR3, 256 converged samples, rollback and late cleanup passed`);
 }catch(error){console.error(error.stack);throw error;}finally{await browser?.close();server.closeAllConnections();await new Promise(ok=>server.close(ok))}
});
