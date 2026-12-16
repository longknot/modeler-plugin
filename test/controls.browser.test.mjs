import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
const base='https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/';
const animated='startshape SCENE\nduration 2\nfps 1\nrule SCENE : MOVE { BALL { R .95 G .55 B .2 } }\nrule MOVE fps 1 { FRAME {} FRAME { x 1 } FRAME {} }';
const flags=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--enable-unsafe-webgpu','--use-vulkan=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface'];
function payload(html,id,value) { return html.replace(new RegExp(`(<script id="${id}" type="application/json">)[\\s\\S]*?(</script>)`),(_m,a,b)=>a+JSON.stringify(value).replace(/</g,'\\u003c')+b); }
const instrument=`
;(() => {
 const create=Modeler.createModeler, attach=Modeler.attachOrbitControls;
 const jobs=new Map();let now=0,id=0;
 window.probe={plays:0,resets:0,orbits:0,disposals:0,pngCalls:0,current:0,orbitDeltas:[],urls:[],types:[]};
 window.pendingFrames=()=>jobs.size;
 window.tick=ms=>{now+=ms;const queue=[...jobs.values()];jobs.clear();queue.forEach(fn=>fn(now));};
 const makeURL=URL.createObjectURL.bind(URL),revoke=URL.revokeObjectURL.bind(URL);
 URL.createObjectURL=blob=>{const url=makeURL(blob);probe.urls.push(url);probe.types.push(blob.type);return url;};
 URL.revokeObjectURL=url=>{probe.urls=probe.urls.filter(value=>value!==url);revoke(url);};
 Modeler.createModeler=options=>{
  const view=create({...options,scheduler:{now:()=>now,request:fn=>{jobs.set(++id,fn);return id;},cancel:id=>jobs.delete(id)}});
  for(const [method,key] of [['play','plays'],['resetCamera','resets'],['orbit','orbits'],['dispose','disposals']]){const original=view[method].bind(view);view[method]=(...args)=>{probe[key]++;if(method==='orbit')probe.orbitDeltas.push(args);if(method==='resetCamera'&&window.resetError)throw Error('Reset rejected');return original(...args);};}
  const png=view.exportPNG.bind(view);
  view.exportPNG=(...args)=>{probe.pngCalls++;if(window.exportMode==='reject')return Promise.reject(Error('Capture rejected'));if(window.exportMode==='defer')return new Promise(resolve=>{window.finishPNG=()=>resolve(new Blob(['late'],{type:'image/png'}));});return png(...args);};
  view.onProgress(current=>{probe.current=current;});window.testView=view;
  window.technology=options.backend?.getCapabilities().technology??'webgl2';
  return view;
 };
})();`;
async function harness(asset,technology,touch,run) {
 assert.ok(process.env.MODELER_TEST_BUNDLE&&process.env.MODELER_PLAYWRIGHT_MODULE,'Supply dist/Playwright inputs from README');
 const {chromium}=await import(pathToFileURL(resolve(process.env.MODELER_PLAYWRIGHT_MODULE)).href);
 const dist=dirname(resolve(process.env.MODELER_TEST_BUNDLE)),bundle=await readFile(process.env.MODELER_TEST_BUNDLE,'utf8');
 const original=await readFile(new URL(`../skills/modeler/assets/${asset}`,import.meta.url),'utf8');
 const html=payload(payload(original,'model-source',animated),'viewer-options',{animation:true,autoplay:false,duration:4});
 const server=createServer((_req,res)=>{res.writeHead(200,{'content-type':'text/html','content-security-policy':"script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net"});res.end(html);});let browser;
 try {
  await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok);});
  browser=await chromium.launch({headless:true,args:flags});
  const context=await browser.newContext({hasTouch:touch,isMobile:touch,viewport:touch?{width:360,height:640}:{width:800,height:640},acceptDownloads:true});
  if(technology==='webgl2')await context.addInitScript(()=>Object.defineProperty(navigator,'gpu',{value:undefined}));
  await context.route(`${base}**`,async route=>{const filename=basename(new URL(route.request().url()).pathname);await route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:filename==='modeler.umd.js'?bundle+instrument:await readFile(resolve(dist,filename),'utf8')});});
  const page=await context.newPage(),errors=[];const requests=[];
  page.on('pageerror',err=>errors.push(err.message));page.on('request',req=>requests.push(req.url()));
  const origin=`http://127.0.0.1:${server.address().port}`;await page.goto(origin);
  await page.waitForFunction(()=>document.querySelector('canvas').dataset.state==='compiled'||document.querySelector('#status').textContent==='Compiled');
  assert.equal(await page.evaluate(()=>technology),technology);
  try { await run({page,context,origin,html,original}); } catch (error) { console.error(error.stack); throw error; }
  assert.deepEqual(errors,[]);
  assert.equal(requests.some(url=>/\.(?:woff2?|svg)(?:\?|$)/.test(url)||url.includes('fonts.googleapis')),false,'No icon/font requests');
 } finally {await browser?.close();server.closeAllConnections();await new Promise(ok=>server.close(ok));}
}
async function open(page) {const button=page.getByRole('button',{name:'Modeler actions',exact:true});if(await button.getAttribute('aria-expanded')!=='true')await button.click();}
async function download(page,name) {const event=page.waitForEvent('download');await page.getByRole('button',{name,exact:true}).click();return await event;}
for(const asset of ['embedded-viewer.html','viewer.html']) {
 for(const backend of ['webgl2','webgpu'])test(`[PLG-R009] [PLG-R010] [PLG-R011] [PLG-R013] [PLG-R014] ${asset}/${backend} reveals controls, plays and exports safely`,async()=>{
  await harness(asset,backend,false,async({page,context,origin})=>{
   const controls=page.locator('.model-controls'),trigger=page.getByRole('button',{name:'Modeler actions',exact:true});
   await page.mouse.move(-10,-10);
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.model-controls')).opacity==='0');
   assert.equal(await controls.evaluate(el=>getComputedStyle(el).pointerEvents),'none');
   await page.locator('canvas').focus();await page.keyboard.press('Tab');assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
   await page.keyboard.press('Enter');assert.equal(await trigger.getAttribute('aria-expanded'),'true');
   const play=page.getByRole('button',{name:'Play animation',exact:true}),seek=page.getByRole('slider',{name:'Animation position'});
   assert.equal(await play.locator('xpath=ancestor::*[@id="model-actions"]').count(),0);
   await seek.fill('250');await seek.dispatchEvent('input');assert.equal(await page.evaluate(()=>probe.current),1);assert.equal(await seek.inputValue(),'500');assert.equal(await page.evaluate(()=>pendingFrames()),0);
   await seek.press('ArrowRight');assert.ok(await page.evaluate(()=>probe.current)>1);
   await seek.fill('0');await seek.dispatchEvent('input');await play.focus();
   await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>pendingFrames()),1);
   assert.equal(await page.getByRole('button',{name:'Pause animation',exact:true}).getAttribute('aria-pressed'),'true');
   await page.evaluate(()=>tick(500));assert.equal(await page.evaluate(()=>probe.current),.5);
   await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>pendingFrames()),0);
   await seek.fill('750');await seek.dispatchEvent('input');assert.equal(await page.evaluate(()=>probe.current),1.5);
   await play.click();await seek.fill('500');await seek.dispatchEvent('input');assert.equal(await page.evaluate(()=>pendingFrames()),1);assert.equal(await page.evaluate(()=>probe.current),1);
   await seek.fill('1000');await seek.dispatchEvent('input');assert.equal(await page.evaluate(()=>pendingFrames()),0);assert.equal(await page.getByRole('button',{name:'Play animation',exact:true}).getAttribute('aria-pressed'),'false');
   await seek.fill('0');await seek.dispatchEvent('input');await play.click();assert.equal(await page.evaluate(()=>probe.current),0);
   await page.evaluate(()=>tick(2500));assert.equal(await page.evaluate(()=>probe.current),2);assert.equal(await page.evaluate(()=>pendingFrames()),0);
   assert.equal(await page.getByRole('button',{name:'Play animation',exact:true}).getAttribute('aria-pressed'),'false');
   const orbits=await page.evaluate(()=>probe.orbits);
   await page.getByRole('button',{name:'Reset camera',exact:true}).first().click();assert.equal(await page.evaluate(()=>probe.resets),1);assert.equal(await page.evaluate(()=>probe.orbits),orbits);
   await page.evaluate(()=>{window.resetError=true;});await page.getByRole('button',{name:'Reset camera',exact:true}).first().click();assert.match(await page.locator('#model-action-status').textContent(),/Reset rejected/);
   if(asset==='viewer.html'){await page.locator('#reset').click();assert.equal(await page.locator('#model-action-status').isVisible(),true);assert.match(await page.locator('#model-action-status').textContent(),/Reset rejected/);}
   await page.evaluate(()=>{window.resetError=false;});await trigger.focus();
   await page.keyboard.press('Escape');assert.equal(await trigger.getAttribute('aria-expanded'),'false');assert.equal(await trigger.evaluate(el=>el===document.activeElement),true);
   await page.locator('canvas').focus();await page.mouse.move(-10,-10);await page.waitForFunction(()=>getComputedStyle(document.querySelector('.model-controls')).opacity==='0');
   await page.locator('canvas').hover();await open(page);await page.locator('canvas').focus();await open(page);await page.mouse.move(-10,-10);
   assert.equal(await trigger.getAttribute('aria-expanded'),'true');await page.waitForFunction(()=>getComputedStyle(document.querySelector('.model-controls')).opacity==='1');
   await page.mouse.click(10,10);assert.equal(await trigger.getAttribute('aria-expanded'),'false');
   const area=await page.locator('canvas').boundingBox();await page.mouse.move(area.x+35,area.y+80);await page.mouse.down();await page.mouse.move(area.x+75,area.y+120,{steps:3});await page.mouse.up();
   const delta=await page.evaluate(()=>probe.orbitDeltas.at(-1));assert.ok(delta[0]>0 && delta[1]<0,`Expected webapp drag convention, got ${delta}`);
   await page.locator('canvas').hover();await open(page);
   const text=asset==='viewer.html'?animated+'\n// unsaved edit':animated;
   if(asset==='viewer.html')await page.locator('#source').fill(text);
   await open(page);
   const mdg=await download(page,'Download MDG');assert.equal(mdg.suggestedFilename(),'model.mdg');assert.equal(await readFile(await mdg.path(),'utf8'),text);
   const stl=await download(page,'Export STL');const bytes=await readFile(await stl.path());assert.equal(stl.suggestedFilename(),'model.stl');assert.ok(bytes.readUInt32LE(80)>0);assert.equal(bytes.length,84+50*bytes.readUInt32LE(80));
   await page.evaluate(()=>{window.exportMode='reject';});await page.getByRole('button',{name:'Export PNG',exact:true}).click();await page.waitForFunction(()=>document.querySelector('#model-action-status').textContent.includes('Capture rejected'));
   assert.equal(await page.evaluate(()=>probe.disposals),0);assert.equal(await page.getByRole('button',{name:'Export PNG',exact:true}).isEnabled(),true);
   await page.evaluate(()=>{window.exportMode='normal';});const png=await download(page,'Export PNG');const image=await readFile(await png.path());assert.equal(png.suggestedFilename(),'model.png');assert.deepEqual([...image.subarray(0,8)],[137,80,78,71,13,10,26,10]);
   const size=await page.locator('canvas').evaluate(el=>[el.width,el.height]);assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],size);
   assert.ok((await page.evaluate(()=>probe.types)).includes('text/plain;charset=utf-8'));assert.ok((await page.evaluate(()=>probe.types)).includes('model/stl'));assert.ok((await page.evaluate(()=>probe.types)).includes('image/png'));
   await page.waitForFunction(()=>probe.urls.length===0);
   await page.evaluate(()=>{window.exportMode='defer';});const before=await page.evaluate(()=>probe.pngCalls);await page.getByRole('button',{name:'Export PNG',exact:true}).click();await page.getByRole('button',{name:'Export PNG',exact:true}).dispatchEvent('click');assert.equal(await page.evaluate(()=>probe.pngCalls),before+1);
   if(asset==='viewer.html') {
    await page.locator('#source').fill('startshape MISSING');await page.locator('#compile').click();await page.evaluate(()=>finishPNG());assert.equal(await page.evaluate(()=>probe.urls.length),0);
    await page.locator('canvas').hover();await open(page);assert.equal(await page.getByRole('button',{name:'Export STL',exact:true}).isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Play animation',exact:true}).isDisabled(),true);
    const invalid=await download(page,'Download MDG');assert.equal(await readFile(await invalid.path(),'utf8'),'startshape MISSING');
    await page.locator('#source').fill(animated);await page.locator('#compile').click();await page.locator('canvas').hover();await open(page);await page.getByRole('button',{name:'Export PNG',exact:true}).click();
   }
   await page.evaluate(()=>{dispatchEvent(new Event('pagehide'));dispatchEvent(new Event('pagehide'));finishPNG();});
   assert.equal(await page.evaluate(()=>probe.urls.length),0);assert.equal(await page.evaluate(()=>probe.disposals),1);assert.equal(await page.evaluate(()=>pendingFrames()),0);assert.equal(await trigger.isDisabled(),true);assert.equal(await seek.isDisabled(),true);
   const failed=await context.newPage();await failed.route(base+'modeler.umd.js',route=>route.abort());await failed.goto(origin);await failed.waitForFunction(()=>/Could not load/.test(document.querySelector('#status').textContent));await failed.locator('canvas').hover();await open(failed);
   assert.equal(await failed.getByRole('button',{name:'Export STL',exact:true}).isDisabled(),true);const fallback=await download(failed,'Download MDG');assert.equal(await readFile(await fallback.path(),'utf8'),animated);await failed.close();
   console.log(`${asset}/${backend}: controls, deterministic playback, real downloads and failure/late cleanup passed`);
  });
 });
 test(`[PLG-R009] [PLG-R010] ${asset} keeps touch controls available and static playback disabled`,async()=>{
  await harness(asset,'webgl2',true,async({page,context,origin,original})=>{
   assert.equal(await page.locator('.model-controls').evaluate(el=>getComputedStyle(el).opacity),'1');
   await page.getByRole('button',{name:'Modeler actions',exact:true}).tap();assert.equal(await page.locator('#model-actions').isVisible(),true);
   await page.setViewportSize({width:280,height:260});const bounds=await page.locator('#model-actions').boundingBox(),viewport=await page.locator('.model-viewport').boundingBox();assert.ok(bounds.x>=viewport.x&&bounds.x+bounds.width<=viewport.x+viewport.width&&bounds.y+bounds.height<=viewport.y+viewport.height);
   await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('.model-controls').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
   // The unmodified static template opts out of animation, while retaining exports.
   await page.route(origin+'/',route=>route.fulfill({contentType:'text/html',body:original}));await page.goto(origin);await page.waitForFunction(()=>document.querySelector('canvas').dataset.state==='compiled'||document.querySelector('#status').textContent==='Compiled');
   await page.getByRole('button',{name:'Modeler actions',exact:true}).tap();assert.equal(await page.getByRole('button',{name:'Play animation',exact:true}).isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Restart animation',exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'Export STL',exact:true}).isEnabled(),true);
   await page.keyboard.press('Tab');assert.equal(await page.locator('#model-actions').isVisible(),true);await page.locator('canvas').focus();assert.equal(await page.locator('#model-actions').isVisible(),false);
   const noDuration=payload(payload(original,'model-source',animated),'viewer-options',{animation:true,autoplay:false});await page.route(origin+'/',route=>route.fulfill({contentType:'text/html',body:noDuration}));await page.goto(origin);await page.waitForFunction(()=>document.querySelector('canvas').dataset.state==='compiled'||document.querySelector('#status').textContent==='Compiled');
   const slider=page.getByRole('slider',{name:'Animation position'});assert.equal(await slider.isDisabled(),true);await page.getByRole('button',{name:'Play animation',exact:true}).tap();await page.evaluate(()=>tick(500));assert.equal(await slider.isEnabled(),true);assert.equal(await slider.inputValue(),'250');
  });
 });
}

test('[PLG-R019] [PLG-R020] compact parameters follow focus, hover and theme, and recompile at the current pose', async () => {
  await harness('embedded-viewer.html', 'webgl2', false, async ({ page, origin, html }) => {
    const panel = page.locator('#parameters');
    assert.equal(await panel.isVisible(), false, 'No panel without parameters');
    const source = animated.replace('duration 2', [
      'param int Rings = 3 [3, 12]',
      'param float Scale = 1 [0.5, 2]',
      'param bool Gloss = true',
      'param enum Style = warm { warm, cool }',
      'param int Offset = 1',
      'duration 2',
    ].join('\n')).replace('BALL {', '$Rings*{x 1} BALL {');
    await page.route(origin + '/', route => route.fulfill({ contentType: 'text/html', body: payload(html, 'model-source', source) }));
    await page.goto(origin);
    await page.waitForFunction(() => document.querySelector('canvas').dataset.state === 'compiled');
    const rings = page.getByRole('slider', { name: 'Rings' });
    const theme = () => panel.evaluate(el => getComputedStyle(el).backgroundColor);
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await page.mouse.move(-10, -10);
    assert.equal(await panel.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
    await page.locator('canvas').hover();
    assert.equal(await panel.evaluate(el => getComputedStyle(el).pointerEvents), 'auto');
    const dark = await theme();
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    assert.notEqual(await theme(), dark);
    await page.evaluate(() => dispatchEvent(new CustomEvent('openai:set_globals', { detail: { globals: { theme: 'dark' } } })));
    assert.equal(await theme(), dark);
    const geometry = () => page.evaluate(() => testView.exportSTL().byteLength);
    const before = await geometry();
    await page.getByRole('button', { name: 'Play animation' }).click();
    const camera = await page.evaluate(() => {
      tick(500);
      testView.orbit(0.1, 0.1);
      return testView.getCamera();
    });
    await page.mouse.move(-10, -10);
    await rings.focus();
    assert.equal(await page.locator('.model-controls').evaluate(el => getComputedStyle(el).opacity), '1');
    await rings.press('ArrowRight');
    assert.equal(await rings.inputValue(), '4');
    assert.equal(await panel.locator('output').first().textContent(), '4');
    assert.ok(await geometry() > before);
    assert.deepEqual(await page.evaluate(() => testView.getCamera()), camera);
    assert.deepEqual(await page.evaluate(() => [probe.current, pendingFrames(), probe.orbits]), [0.5, 1, 1]);
    await page.getByRole('button', { name: 'Pause animation' }).click();
    await page.getByRole('slider', { name: 'Scale' }).fill('1.5');
    await page.getByRole('checkbox', { name: 'Gloss' }).uncheck();
    await page.getByRole('combobox', { name: 'Style' }).selectOption('cool');
    await page.getByRole('spinbutton', { name: 'Offset' }).fill('8');
    await page.keyboard.press('Tab');
    const values = { Rings: 4, Scale: 1.5, Gloss: false, Style: 'cool', Offset: 8 };
    assert.deepEqual(await page.evaluate(() => testView.getParamValues()), values);
    assert.deepEqual(await page.evaluate(() => [probe.current, pendingFrames()]), [0.5, 0]);
    await page.evaluate(() => {
      const compile = testView.compile.bind(testView);
      testView.compile = source => testView.getParamValues().Rings === 5
        ? { ok: false, diagnostics: [{ message: 'Rejected edit' }] } : compile(source);
    });
    await rings.press('ArrowRight');
    assert.match(await page.locator('#model-action-status').textContent(), /Rejected edit/);
    assert.deepEqual(await page.evaluate(() => testView.getParamValues()), values);
    await page.keyboard.press('Escape');
    assert.equal(await rings.inputValue(), '4');
    await page.evaluate(() => dispatchEvent(new Event('pagehide')));
    assert.equal(await rings.isDisabled(), true);
  });
});

test('[PLG-R019] [PLG-R020] touch parameters fit a short pane and respect the initial host theme', async () => {
  await harness('embedded-viewer.html', 'webgl2', true, async ({ page, origin, original }) => {
    const source = JSON.parse(await page.locator('#model-source').textContent());
    const params = Array.from({ length: 10 }, (_, i) => 'param int Count' + i + ' = 1 [1, 9]');
    const html = payload(payload(original, 'model-source', source.replace('duration 2', [...params, 'duration 2'].join('\n'))),
      'viewer-options', { animation: true, layout: 'pane' });
    await page.route(origin + '/', route => route.fulfill({ contentType: 'text/html', body: html }));
    await page.addInitScript(() => { window.openai = { theme: 'dark' }; });
    await page.setViewportSize({ width: 320, height: 260 });
    await page.goto(origin);
    const toggle = page.getByRole('button', { name: 'Parameters' });
    const panel = page.locator('#parameters');
    await toggle.waitFor();
    assert.equal(await panel.isVisible(), false);
    await toggle.tap();
    assert.equal(await panel.evaluate(el => getComputedStyle(el).colorScheme), 'dark');
    assert.ok(await panel.evaluate(el => el.scrollHeight > el.clientHeight));
    const bounds = await panel.boundingBox();
    assert.ok(bounds.y + bounds.height <= (await page.locator('.model-playback').boundingBox()).y);
    await page.getByRole('slider', { name: 'Count9' }).tap();
    assert.ok(await page.evaluate(() => testView.getParamValues().Count9 > 1));
    await toggle.tap();
    assert.equal(await panel.isVisible(), false);
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), 260);
  });
});
