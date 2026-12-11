import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

const base = 'https://cdn.jsdelivr.net/npm/@longknot/modeler@0.1.1/dist/';
for (const asset of ['embedded-viewer.html', 'viewer.html']) {
  test(`[PLG-R005] ${asset} selects WebGPU and recovers from startup failures without leaking resources`, async () => {
    assert.ok(process.env.MODELER_TEST_BUNDLE && process.env.MODELER_PLAYWRIGHT_MODULE, 'Supply full version 0.1.1 dist and Playwright paths from README.md');
    const { chromium } = await import(pathToFileURL(resolve(process.env.MODELER_PLAYWRIGHT_MODULE)).href);
    const dist = dirname(resolve(process.env.MODELER_TEST_BUNDLE));
    const bundle = await readFile(process.env.MODELER_TEST_BUNDLE, 'utf8');
    const html = await readFile(new URL(`../skills/modeler/assets/${asset}`, import.meta.url), 'utf8');
    const invalid = html.replace(/(<script id="model-source" type="application\/json">)[\s\S]*?(<\/script>)/,
      (_match, open, close) => open + JSON.stringify('startshape MISSING') + close);
    const server = createServer((request, response) => {
      response.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net" });
      response.end(request.url === '/invalid' ? invalid : html);
    });
    let browser;
    try {
      await new Promise((accept, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', accept); });
      browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--enable-unsafe-webgpu', '--use-vulkan=swiftshader', '--enable-features=Vulkan', '--disable-vulkan-surface'] });
      const origin = `http://127.0.0.1:${server.address().port}`;
      for (const mode of ['gpu', 'absent', 'adapter-reject', 'device-reject', 'module-reject', 'context-lock', 'view-reject', 'timeout', 'pagehide', 'both-reject', 'compile-error']) {
        const context = await browser.newContext();
        const requests = [];
        await context.addInitScript(mode => {
          window.gpuDisposals = 0; window.viewDisposals = 0; window.attempts = []; window.lateDisposals = 0;
          if (mode === 'absent') Object.defineProperty(navigator, 'gpu', { value: undefined });
          if (mode === 'adapter-reject') Object.defineProperty(navigator.gpu, 'requestAdapter', { value: async () => null });
          if (mode === 'device-reject') Object.defineProperty(navigator.gpu, 'requestAdapter', { value: async () => ({ requestDevice: async () => { throw Error('Device unavailable'); } }) });
          if (mode === 'timeout') {
            const set = window.setTimeout.bind(window);
            window.setTimeout = (fn, delay, ...args) => delay === 10000 ? (window.expireGPU = fn, 0) : set(fn, delay, ...args);
          }
          if (mode === 'both-reject') {
            const get = HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext = function(kind, ...args) { return kind === 'webgl2' ? null : get.call(this, kind, ...args); };
          }
        }, mode);
        await context.route(`${base}**`, async route => {
          const filename = basename(new URL(route.request().url()).pathname);
          requests.push(filename);
          const headers = { 'access-control-allow-origin': '*' };
          if (filename === 'modeler.umd.js') {
            const instrument = `
;(() => {
  const create = Modeler.createModeler;
  Modeler.createModeler = options => {
    const technology = options.backend?.getCapabilities().technology ?? 'webgl2';
    attempts.push(technology);
    if (options.backend) {
      const dispose = options.backend.dispose.bind(options.backend);
      options.backend.dispose = () => { gpuDisposals++; dispose(); };
      if (${JSON.stringify(mode)} === 'view-reject') throw Error('View construction failed');
    }
    const view = create(options);
    const dispose = view.dispose.bind(view);
    view.dispose = () => { viewDisposals++; dispose(); };
    window.viewForTest = view; window.technology = technology;
    return view;
  };
})();`;
            return route.fulfill({ contentType: 'text/javascript', headers, body: bundle + instrument });
          }
          if (filename === 'render.js') {
            if (['module-reject','both-reject'].includes(mode)) return route.abort();
            if (mode === 'context-lock') return route.fulfill({ contentType: 'text/javascript', headers,
              body: `export async function createWebGPUBackend(canvas) { window.lockedGPU = !!canvas.getContext('webgpu'); throw Error('Failed after acquiring context'); }` });
            if (['pagehide','timeout'].includes(mode)) return route.fulfill({ contentType: 'text/javascript', headers,
              body: `export async function createWebGPUBackend() { return new Promise(resolve => { window.completeGPU = () => resolve({dispose(){lateDisposals++;}}); ${mode === 'timeout' ? 'expireGPU();' : ''} }); }` });
          }
          return route.fulfill({ contentType: 'text/javascript', headers, body: await readFile(resolve(dist, filename), 'utf8') });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(`${origin}${mode === 'compile-error' ? '/invalid' : '/'}`);
        if (mode === 'pagehide') {
          await page.waitForFunction(() => typeof completeGPU === 'function');
          await page.evaluate(() => { dispatchEvent(new Event('pagehide')); completeGPU(); });
          await page.waitForFunction(() => lateDisposals === 1);
          assert.deepEqual(await page.evaluate(() => attempts), [], `${asset}: late view started`);
        } else if (['both-reject','compile-error'].includes(mode)) {
          await page.waitForFunction(() => /failed|[A-Z]+-E\d+/.test(document.querySelector('#status').textContent));
          assert.equal(await page.locator('#status').isVisible(), true);
          assert.ok(await page.getByRole('link', {name:'Open playground'}).isVisible());
          if (mode === 'compile-error') assert.deepEqual(await page.evaluate(() => attempts), ['webgpu']);
        } else {
          await page.waitForFunction(() => document.querySelector('#status').textContent === 'Compiled' || document.querySelector('canvas').dataset.state === 'compiled');
          assert.equal(await page.evaluate(() => technology), mode === 'gpu' ? 'webgpu' : 'webgl2', `${asset}: ${mode}`);
          if (mode === 'absent') assert.equal(requests.includes('render.js'), false);
          if (mode === 'context-lock') assert.equal(await page.evaluate(() => lockedGPU), true);
          if (mode === 'view-reject') assert.equal(await page.evaluate(() => gpuDisposals), 1);
          if (mode === 'timeout') {
            await page.evaluate(() => completeGPU());
            await page.waitForFunction(() => lateDisposals === 1);
          }
          const pixels = await page.evaluate(async () => {
            const png = await viewForTest.exportPNG(96,96);
            const bitmap = await createImageBitmap(png);
            const canvas = new OffscreenCanvas(96,96), ctx = canvas.getContext('2d');
            ctx.drawImage(bitmap,0,0);
            const data = ctx.getImageData(0,0,96,96).data;
            bitmap.close();
            let colored=0;
            for(let i=0;i<data.length;i+=4) if(data[i]>30 && data[i]>data[i+2]*1.5) colored++;
            return colored;
          });
          assert.ok(pixels>20, `${asset} ${mode}: no geometry pixels (${pixels})`);
          await page.evaluate(() => { dispatchEvent(new Event('pagehide')); dispatchEvent(new Event('pagehide')); });
          assert.equal(await page.evaluate(() => viewDisposals), 1);
          if (mode === 'gpu') assert.equal(await page.evaluate(() => gpuDisposals), 1);
        }
        assert.deepEqual(errors, [], `${asset}: ${mode}`);
        console.log(`${asset}: ${mode} passed`);
        await context.close();
      }
    } finally {
      await browser?.close();
      server.closeAllConnections();
      await new Promise(resolve => server.close(resolve));
    }
  });
}
