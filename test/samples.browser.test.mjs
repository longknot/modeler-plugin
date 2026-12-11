import { libraryVersion } from './library-fixture.mjs';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const skill = new URL('../skills/modeler/', import.meta.url);
const base = 'https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/';
const names = ['ring', 'mushroom-colony', 'jellyfish-medusa', 'tendrils', 'solar-system', 'aurora-humanoid', 'spring'];
const durations = { tendrils: 16, 'solar-system': 12, 'aurora-humanoid': 8 };
const flags = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--disable-vulkan-surface'];

async function harness(run, instrument = '') {
  assert.ok(process.env.MODELER_TEST_BUNDLE && process.env.MODELER_PLAYWRIGHT_MODULE, 'Supply matching dist and Playwright paths from README.md');
  const { chromium } = await import(pathToFileURL(resolve(process.env.MODELER_PLAYWRIGHT_MODULE)).href);
  const dist = dirname(resolve(process.env.MODELER_TEST_BUNDLE));
  const bundle = await readFile(process.env.MODELER_TEST_BUNDLE, 'utf8');
  const pages = new Map([['/', `<!doctype html><script src="${base}modeler.umd.js"></script>`]]);
  const server = createServer((request, response) => {
    response.writeHead(pages.has(request.url) ? 200 : 404, { 'content-type': 'text/html', 'content-security-policy': "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net" });
    response.end(pages.get(request.url) ?? 'Missing test page');
  });
  let browser;
  try {
    await new Promise((accept, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', accept); });
    browser = await chromium.launch({ headless: true, args: flags });
    const context = await browser.newContext();
    await context.route(`${base}**`, async route => {
      const filename = basename(new URL(route.request().url()).pathname);
      const body = filename === 'modeler.umd.js' ? bundle + instrument : await readFile(resolve(dist, filename), 'utf8');
      await route.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body });
    });
    await run({ context, pages, fixtureVersion: libraryVersion(bundle), origin: `http://127.0.0.1:${server.address().port}` });
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
}

test('[PLG-R006] [PLG-R015] [PLG-R007] all bundled samples and four recipes render on both backends with deterministic animated seeks', async () => {
  const models = await Promise.all(names.map(async name => ({ name, source: await readFile(new URL(`assets/samples/${name}.mdg`, skill), 'utf8'), duration: durations[name] })));
  const language = await readFile(new URL('references/language.md', skill), 'utf8');
  const recipes = [...language.matchAll(/```text\n([\s\S]*?)```/g)].map(([, source], i) => ({ name: `recipe-${i+1}`, source }));
  assert.equal(recipes.length, 4);
  assert.equal((await readdir(new URL('assets/samples/', skill))).length, 7);
  await harness(async ({ context, origin, fixtureVersion }) => {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin);
    assert.equal(await page.evaluate(() => Modeler.VERSION), fixtureVersion);
    for (const technology of ['webgl2', 'webgpu']) {
      for (const model of [...models, ...recipes]) {
        const result = await page.evaluate(async ({model,technology,base}) => {
          const canvas = document.createElement('canvas');
          document.body.appendChild(canvas);
          const backend = technology === 'webgpu' ? await (await import(base + 'render.js')).createWebGPUBackend(canvas) : undefined;
          const view = Modeler.createModeler(backend ? {backend} : {element:canvas});
          try {
            view.resize(240,240,1);
            const compiled = view.compile(model.source);
            if (!compiled.ok) return {compiled};
            let repeatable = true, observedTime = 0;
            if (model.duration) {
              view.onProgress(current => { observedTime = current; });
              view.seek(model.duration / 2);
              const first = view.exportSTL();
              view.seek(model.duration / 4);
              view.seek(model.duration / 2);
              const again = view.exportSTL();
              repeatable = first.length === again.length && first.every((v,i) => v === again[i]);
            }
            const stl = view.exportSTL();
            const geometry = stl.length;
            let axialSpan;
            if (model.name === 'spring') {
              const data = new DataView(stl.buffer,stl.byteOffset,stl.byteLength);
              let min=Infinity,max=-Infinity;
              for(let offset=84;offset<stl.length;offset+=50) for(let v=0;v<3;v++) {
                const z=data.getFloat32(offset+20+v*12,true); min=Math.min(min,z);max=Math.max(max,z);
              }
              axialSpan=max-min;
            }
            const png = await view.exportPNG(160,160);
            const bitmap = await createImageBitmap(png);
            const image = new OffscreenCanvas(160,160), ctx = image.getContext('2d');
            ctx.drawImage(bitmap,0,0);
            bitmap.close();
            const pixels = ctx.getImageData(0,0,160,160).data;
            const colors = new Set();
            for (let i=0;i<pixels.length;i+=4) colors.add(`${pixels[i]},${pixels[i+1]},${pixels[i+2]},${pixels[i+3]}`);
            return {compiled,geometry,axialSpan,colors:colors.size,repeatable,observedTime};
          } finally { view.dispose(); canvas.remove(); }
        }, { model, technology, base });
        assert.equal(result.compiled.ok, true, `${model.name}/${technology}: ${JSON.stringify(result.compiled)}`);
        assert.ok(result.geometry > 84, `${model.name}/${technology}: empty geometry`);
        assert.ok(result.colors > 1, `${model.name}/${technology}: blank capture`);
        if(model.name === 'spring') assert.ok(Math.abs(result.axialSpan-2.88)<.001, `Spring rise accumulated: ${result.axialSpan}`);
        assert.equal(result.repeatable, true, `${model.name}/${technology}: nondeterministic seek`);
        if (model.duration) assert.equal(result.observedTime, model.duration/2);
        console.log(`${model.name}: ${technology} compile/render/seek passed`);
      }
    }
    assert.deepEqual(errors, []);
  });
});

const animated = 'startshape SCENE\nduration 2\nfps 1\nrule SCENE : MOVE { BALL { R .95 G .55 B .2 } }\nrule MOVE fps 1 { FRAME {} FRAME { x 1 } FRAME {} }';
const staticSource = 'startshape SCENE\nrule SCENE { BALL {} }';
function payload(html, id, value) {
  return html.replace(new RegExp(`(<script id="${id}" type="application/json">)[\\s\\S]*?(</script>)`),
    (_match, open, close) => open + JSON.stringify(value).replace(/</g, '\\u003c') + close);
}

const instrument = `
;(() => {
  const create = Modeler.createModeler;
  const pending = new Map(); let now=0, next=0;
  window.probe = { plays:0, pauses:0, disposals:0, current:0, technology:'' };
  window.pendingFrames = () => pending.size;
  window.tick = elapsed => { now += elapsed; const jobs=[...pending.values()]; pending.clear(); jobs.forEach(fn=>fn(now)); };
  const scheduler = {now:()=>now, request:fn=>{pending.set(++next,fn);return next;}, cancel:id=>pending.delete(id)};
  Modeler.createModeler = options => {
    const view = create({...options,scheduler});
    probe.technology = options.backend?.getCapabilities().technology ?? 'webgl2';
    for (const [method,counter] of [['play','plays'],['pause','pauses'],['dispose','disposals']]) {
      const original=view[method].bind(view); view[method]=(...args)=>{probe[counter]++;return original(...args);};
    }
    view.onProgress(current=>{probe.current=current;});
    window.testView=view;
    return view;
  };
})();`;

test('[PLG-R008] both templates opt into real playback, retain static output and cancel/recompile deterministically', async () => {
  await harness(async ({ context, pages, origin }) => {
    for (const asset of ['embedded-viewer.html','viewer.html']) {
      const html = await readFile(new URL(`assets/${asset}`, skill), 'utf8');
      for (const technology of ['webgpu','webgl2']) {
        for (const mode of ['static','disabled','strict','animated','invalid','no-duration']) {
          const source = mode === 'invalid' ? 'startshape MISSING' : ['static','no-duration'].includes(mode) ? staticSource : animated;
          const autoplay = mode === 'strict' ? 'true' : ['animated','invalid','no-duration'].includes(mode);
          pages.set('/viewer', payload(payload(html,'model-source',source),'viewer-options',{autoplay}));
          const page = await context.newPage();
          if (technology === 'webgl2') await page.addInitScript(() => Object.defineProperty(navigator,'gpu',{value:undefined}));
          const errors=[];
          page.on('pageerror', error=>errors.push(error.message));
          await page.goto(origin + '/viewer');
          await page.waitForFunction(() => /Compiled|failed|[A-Z]+-E\d+/.test(document.querySelector('#status').textContent) || document.querySelector('canvas').dataset.state === 'compiled');
          assert.equal(await page.evaluate(()=>probe.technology),technology);
          if (['invalid','no-duration'].includes(mode)) {
            assert.equal(await page.locator('#status').isVisible(),true);
            assert.match(await page.locator('#status').textContent(),/failed|[A-Z]+-E\d+/);
            assert.equal(await page.evaluate(()=>probe.plays),mode === 'invalid' ? 0 : 1);
            assert.equal(await page.evaluate(()=>pendingFrames()),0);
          } else if (mode === 'animated') {
            assert.equal(await page.evaluate(()=>probe.plays),1);
            assert.equal(await page.evaluate(()=>pendingFrames()),1);
            await page.evaluate(()=>tick(500));
            assert.equal(await page.evaluate(()=>probe.current),.5);
            if (asset === 'viewer.html') {
              await page.locator('#compile').click();
              assert.equal(await page.evaluate(()=>probe.plays),2);
              assert.equal(await page.evaluate(()=>pendingFrames()),1);
              await page.evaluate(()=>tick(250));
              assert.equal(await page.evaluate(()=>probe.current),.25);
            }
            await page.evaluate(()=>tick(2000));
            assert.equal(await page.evaluate(()=>probe.current),2);
            assert.equal(await page.evaluate(()=>pendingFrames()),0,'Playback must stop at duration');
            if (asset === 'viewer.html') {
              await page.locator('#compile').click();
              await page.locator('#source').fill('startshape MISSING');
              await page.locator('#compile').click();
              assert.equal(await page.evaluate(()=>probe.plays),3,'Invalid recompile must not play');
              assert.equal(await page.evaluate(()=>pendingFrames()),0);
              await page.locator('#source').fill(animated);
              await page.locator('#compile').click();
            } else {
              await page.evaluate(()=>testView.play());
            }
            assert.equal(await page.evaluate(()=>pendingFrames()),1);
          } else {
            assert.equal(await page.evaluate(()=>probe.plays),0);
            assert.equal(await page.evaluate(()=>pendingFrames()),0);
          }
          await page.evaluate(()=>{dispatchEvent(new Event('pagehide'));dispatchEvent(new Event('pagehide'));});
          assert.equal(await page.evaluate(()=>pendingFrames()),0);
          assert.equal(await page.evaluate(()=>probe.disposals),1);
          const before=await page.evaluate(()=>probe.current);
          await page.evaluate(()=>tick(250));
          assert.equal(await page.evaluate(()=>probe.current),before);
          assert.deepEqual(errors,[]);
          console.log(`${asset}: ${technology}/${mode} playback passed`);
          await page.close();
        }
      }
    }
  }, instrument);
});
