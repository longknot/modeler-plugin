import { libraryVersion } from './library-fixture.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

// Explicit integration command: no skipped success when prerequisites are absent.
test('[PLG-R002] real UMD renders, diagnoses, orbits, resizes and cleans up; failed/late loading retains fallback', async () => {
  for (const name of ['MODELER_TEST_BUNDLE', 'MODELER_PLAYWRIGHT_MODULE']) {
    assert.ok(process.env[name], `Set ${name} to an absolute path; see README.md`);
  }
  const { chromium } = await import(pathToFileURL(resolve(process.env.MODELER_PLAYWRIGHT_MODULE)).href);
  const bundle = await readFile(process.env.MODELER_TEST_BUNDLE, 'utf8');
  const html = await readFile(new URL('../skills/modeler/assets/viewer.html', import.meta.url), 'utf8');
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net" });
    response.end(html);
  });
  let browser;
  try {
    await new Promise((accept, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', accept);
    });
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const context = await browser.newContext();
    await context.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }));
    const endpoint = 'https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js';
    await context.route(endpoint, route => route.fulfill({ contentType: 'text/javascript', body: bundle }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Compiled');
    assert.equal(await page.evaluate(() => Modeler.VERSION), libraryVersion(bundle));
    // Canvas pixels are read synchronously after recompile to retain the draw buffer.
    const result = await page.evaluate(() => {
      const factory = Modeler.createModeler;
      const canvas = document.querySelector('canvas');
      const view = factory({ element: canvas });
      try {
        const compiled = view.compile(document.querySelector('#source').value);
        const gl = canvas.getContext('webgl2');
        const pixels = new Uint8Array(canvas.width * canvas.height * 4);
        gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        let colored = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          if (pixels[i] > 30 && pixels[i] > pixels[i + 2] * 2) colored++;
        }
        return { compiled: compiled.ok, colored, error: gl.getError() };
      } finally { view.dispose(); }
    });
    assert.equal(result.compiled, true);
    assert.ok(result.colored > 20, `No visible geometry: ${JSON.stringify(result)}`);
    assert.equal(result.error, 0);
    // Reload with instrumentation around the actual public API to inspect host behavior.
    // Use route-level instrumentation instead; runs before the template's onload.
    await context.route(endpoint, route => route.fulfill({ contentType: 'text/javascript', body: bundle + `
;(() => {
  const create = Modeler.createModeler, attach = Modeler.attachOrbitControls;
  globalThis.probe = { disposals: 0, detaches: 0, resizes: 0, orbits: 0, pans: 0 };
  Modeler.createModeler = (...args) => {
    const view = create(...args);
    for (const [method, key] of [['dispose','disposals'], ['resize','resizes'], ['orbit','orbits'], ['pan','pans']]) {
      const original = view[method].bind(view);
      view[method] = (...values) => { probe[key]++; return original(...values); };
    }
    return view;
  };
  Modeler.attachOrbitControls = (...args) => { const detach = attach(...args); return () => { probe.detaches++; detach(); }; };
})();` }));
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#status').textContent === 'Compiled');
    const initialResize = await page.evaluate(() => probe.resizes);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(initial => probe.resizes > initial, initialResize);
    const box = await page.locator('canvas').boundingBox();
    await page.mouse.move(box.x + 80, box.y + 80);
    await page.mouse.down();
    await page.mouse.move(box.x + 120, box.y + 100, { steps: 4 });
    await page.mouse.up();
    assert.ok(await page.evaluate(() => probe.orbits) > 0);
    await page.mouse.move(box.x + 80, box.y + 80);
    await page.mouse.down({ button: 'right' });
    await page.mouse.move(box.x + 110, box.y + 90, { steps: 3 });
    await page.mouse.up({ button: 'right' });
    assert.ok(await page.evaluate(() => probe.pans) > 0);
    // Every reference example is checked by the real compiler through the viewer.
    const examples = await readFile(new URL('../skills/modeler/references/examples.md', import.meta.url), 'utf8');
    for (const [, source] of examples.matchAll(/```text\n([\s\S]*?)```/g)) {
      await page.locator('#source').fill(source);
      await page.locator('#compile').click();
      assert.equal(await page.locator('#status').textContent(), 'Compiled');
    }
    await page.locator('#source').fill('startshape MISSING');
    await page.locator('#compile').click();
    assert.match(await page.locator('#status').textContent(), /[A-Z]+-E\d+/);
    await page.evaluate(() => { dispatchEvent(new Event('pagehide')); dispatchEvent(new Event('pagehide')); });
    assert.deepEqual(await page.evaluate(() => [probe.disposals, probe.detaches]), [1, 1]);
    assert.deepEqual(errors, []);
    const failed = await context.newPage();
    await failed.route(endpoint, route => route.abort());
    await failed.goto(page.url());
    await failed.waitForFunction(() => document.querySelector('#status').textContent.includes('Could not load'));
    assert.ok((await failed.locator('#source').inputValue()).startsWith('startshape'));
    assert.equal(await failed.getByRole('link', { name: 'Open playground' }).getAttribute('href'), 'https://modeler.longknot.com/');
    // Source containing closing HTML stays data when inserted per skill instructions.
    const hostile = 'startshape X\n</script><script>globalThis.injected=true</script>';
    const safeHTML = html.replace(/(<script id="model-source" type="application\/json">)[\s\S]*?(<\/script>)/,
      (_match, open, close) => open + JSON.stringify(hostile).replace(/</g, '\\u003c') + close);
    await failed.route('**/encoded', route => route.fulfill({ contentType: 'text/html', body: safeHTML }));
    await failed.goto(new URL('/encoded', page.url()).href);
    assert.equal(await failed.locator('#source').inputValue(), hostile);
    assert.equal(await failed.evaluate(() => globalThis.injected), undefined);
    const late = await context.newPage();
    await late.route(endpoint, async route => {
      await late.evaluate(() => dispatchEvent(new Event('pagehide')));
      await route.fulfill({ contentType: 'text/javascript', body: 'globalThis.Modeler={createModeler(){globalThis.createdAfterHide=true;}}' });
    });
    await late.goto(page.url());
    await late.waitForFunction(() => typeof Modeler !== 'undefined');
    assert.equal(await late.evaluate(() => globalThis.createdAfterHide), undefined);
    console.log('Software WebGL2 viewer: geometry, examples, diagnostics, orbit, resize, disposal, source escaping and load failures passed.');
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});

test('[PLG-R004] compact SPA renders at full viewport with capped DPR, controls, errors and cleanup under CDN CSP', async () => {
  assert.ok(process.env.MODELER_TEST_BUNDLE && process.env.MODELER_PLAYWRIGHT_MODULE, 'Supply browser prerequisites from README.md');
  const { chromium } = await import(pathToFileURL(resolve(process.env.MODELER_PLAYWRIGHT_MODULE)).href);
  const bundle = await readFile(process.env.MODELER_TEST_BUNDLE, 'utf8');
  const html = await readFile(new URL('../skills/modeler/assets/embedded-viewer.html', import.meta.url), 'utf8');
  const endpoint = 'https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js';
  const withSource = source => html.replace(/(<script id="model-source" type="application\/json">)[\s\S]*?(<\/script>)/,
    (_match, open, close) => open + JSON.stringify(source).replace(/</g, '\\u003c') + close);
  const hostile = 'startshape X\n</script><script>globalThis.injected=true</script>';
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net" });
    response.end(request.url === '/invalid' ? withSource('startshape MISSING') : request.url === '/encoded' ? withSource(hostile) : html);
  });
  let browser;
  try {
    await new Promise((accept, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', accept); });
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const context = await browser.newContext({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 3 });
    await context.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }));
    await context.route(endpoint, route => route.fulfill({ contentType: 'text/javascript', body: bundle + `
;(() => {
  const create = Modeler.createModeler, attach = Modeler.attachOrbitControls;
  globalThis.probe = { disposals: 0, detaches: 0, resizes: 0, orbits: 0, pans: 0, zooms: 0, colored: 0 };
  Modeler.createModeler = (...args) => {
    const view = create(...args);
    for (const [method,key] of [['dispose','disposals'], ['resize','resizes'], ['orbit','orbits'], ['pan','pans'], ['zoom','zooms']]) {
      const original = view[method].bind(view);
      view[method] = (...values) => { probe[key]++; return original(...values); };
    }
    const compile = view.compile.bind(view);
    view.compile = source => {
      const result = compile(source);
      const canvas = args[0].element, gl = canvas.getContext('webgl2');
      const pixels = new Uint8Array(canvas.width * canvas.height * 4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      for (let i=0;i<pixels.length;i+=4) if (pixels[i]>30 && pixels[i]>pixels[i+2]*2) probe.colored++;
      probe.glError = gl.getError();
      return result;
    };
    return view;
  };
  Modeler.attachOrbitControls = (...args) => { const detach=attach(...args); return () => { probe.detaches++; detach(); }; };
})();` }));
    const origin = `http://127.0.0.1:${server.address().port}`;
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin);
    await page.waitForFunction(() => document.querySelector('canvas').dataset.state === 'compiled');
    assert.equal(await page.evaluate(() => Modeler.VERSION), libraryVersion(bundle));
    assert.ok(await page.evaluate(() => probe.colored > 20));
    assert.equal(await page.evaluate(() => probe.glError), 0);
    assert.equal(await page.locator('#error').isVisible(), false);
    assert.equal(await page.locator('textarea').count(), 0);
    assert.equal(await page.locator('#model-actions').isVisible(), false);
    await page.mouse.move(-10,-10);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.model-controls')).opacity === '0');
    for (const [width, height] of [[640,480], [390,844], [667,375]]) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(({width,height}) => {
        const canvas = document.querySelector('canvas');
        return canvas.clientWidth === width && canvas.clientHeight === height && canvas.width === width*2 && canvas.height === height*2;
      }, { width, height });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight), true);
    }
    await page.mouse.move(100,100); await page.mouse.down(); await page.mouse.move(140,120,{steps:4}); await page.mouse.up();
    await page.mouse.move(100,100); await page.mouse.down({button:'right'}); await page.mouse.move(120,110,{steps:3}); await page.mouse.up({button:'right'});
    await page.mouse.wheel(0,100);
    await page.waitForFunction(() => probe.orbits>0 && probe.pans>0 && probe.zooms>0);
    await page.screenshot({path:'/tmp/modeler-embedded-viewer.png'});
    await page.evaluate(() => { dispatchEvent(new Event('pagehide')); dispatchEvent(new Event('pagehide')); });
    assert.deepEqual(await page.evaluate(() => [probe.disposals,probe.detaches]),[1,1]);
    const resizes = await page.evaluate(() => probe.resizes);
    await page.setViewportSize({width:500,height:400});
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await page.evaluate(() => probe.resizes), resizes);
    assert.deepEqual(errors,[]);
    const invalid = await context.newPage();
    await invalid.goto(`${origin}/invalid`);
    await invalid.waitForFunction(() => document.querySelector('canvas').dataset.state === 'error');
    assert.equal(await invalid.locator('#error').isVisible(),true);
    assert.match(await invalid.locator('#status').textContent(),/[A-Z]+-E\d+/);
    await invalid.evaluate(() => dispatchEvent(new Event('pagehide')));
    assert.equal(await invalid.evaluate(() => probe.disposals),1);
    const failed = await context.newPage();
    await failed.route(endpoint,route => route.abort());
    await failed.goto(origin);
    await failed.waitForFunction(() => document.querySelector('#error').hidden === false);
    assert.match(await failed.locator('#status').textContent(),/Could not load/);
    assert.equal(await failed.getByRole('link',{name:'Open playground'}).getAttribute('href'),'https://modeler.longknot.com/');
    await failed.goto(`${origin}/encoded`);
    assert.equal(await failed.evaluate(() => JSON.parse(document.querySelector('#model-source').textContent)),hostile);
    assert.equal(await failed.evaluate(() => globalThis.injected),undefined);
    const late = await context.newPage();
    await late.route(endpoint,async route => {
      await late.evaluate(() => dispatchEvent(new Event('pagehide')));
      await route.fulfill({contentType:'text/javascript',body:'globalThis.Modeler={createModeler(){globalThis.createdAfterHide=true;}}'});
    });
    await late.goto(origin);
    await late.waitForFunction(() => typeof Modeler !== 'undefined');
    assert.equal(await late.evaluate(() => globalThis.createdAfterHide),undefined);
    console.log('Compact SPA: studio-lit geometry, full viewport, DPR cap, controls, visible errors, safe source and lifecycle passed under representative CDN CSP.');
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});
