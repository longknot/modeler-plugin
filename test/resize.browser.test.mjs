import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve } from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

test('[PLG-R004] [PLG-R018] inline sizing stays bounded and only explicit pane layout follows frame height', async () => {
  assert.ok(process.env.MODELER_TEST_BUNDLE && process.env.MODELER_PLAYWRIGHT_MODULE, 'Supply matching dist and Playwright paths');
  const { chromium } = await import(pathToFileURL(resolve(process.env.MODELER_PLAYWRIGHT_MODULE)).href);
  const html = await readFile(new URL('../skills/modeler/assets/embedded-viewer.html', import.meta.url), 'utf8');
  const bundle = await readFile(process.env.MODELER_TEST_BUNDLE, 'utf8');
  const server = createServer((request, response) => {
    response.writeHead(200, { 'content-type': 'text/html' });
    if (request.url === '/pane' || request.url === '/unknown') {
      return response.end(html.replace('{"autoplay":false}', JSON.stringify({ autoplay: false, layout: request.url.slice(1) })));
    }
    response.end(request.url === '/viewer' ? html : '<!doctype html><style>body{margin:0}iframe{display:block;width:640px;height:360px;border:0}</style><iframe src="/viewer"></iframe>');
  });
  let browser;
  try {
    await new Promise((ok, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', ok); });
    browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
    const context = await browser.newContext({ viewport: { width: 800, height: 700 }, deviceScaleFactor: 3 });
    await context.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true }));
    await context.route('https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js', route => route.fulfill({ contentType: 'text/javascript', body: bundle + `
;(() => {
  const create = Modeler.createModeler;
  globalThis.sizeProbe = { resizes: 0, cameras: 0 };
  Modeler.createModeler = (...args) => {
    const view = create(...args);
    for (const method of ['resize', 'resetCamera', 'orbit', 'zoom']) {
      const original = view[method].bind(view);
      view[method] = (...values) => { sizeProbe[method === 'resize' ? 'resizes' : 'cameras']++; return original(...values); };
    }
    return view;
  };
})();` }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    const frame = page.frames().find(frame => frame !== page.mainFrame());
    await frame.waitForFunction(() => document.querySelector('canvas').dataset.state === 'compiled');
    // Repeatedly perform a content measurement followed by host-added paint gutters.
    const heights = await page.evaluate(async () => {
      const iframe = document.querySelector('iframe'), heights = [];
      for (let i = 0; i < 60; i++) {
        const root = iframe.contentDocument.querySelector('#preview');
        const height = Math.max(root.scrollHeight, root.getBoundingClientRect().height);
        heights.push(height);
        iframe.style.height = `${height + 10}px`;
        await new Promise(requestAnimationFrame);
      }
      return heights;
    });
    assert.deepEqual([...new Set(heights)], [480], 'Host gutter must not cause height feedback');
    const dimensions = () => frame.evaluate(() => {
      const canvas = document.querySelector('canvas');
      return [canvas.clientWidth, canvas.clientHeight, canvas.width, canvas.height];
    });
    assert.deepEqual(await dimensions(), [640, 480, 1280, 960]);
    assert.equal(await frame.evaluate(() => sizeProbe.resizes), 1);
    await frame.evaluate(() => { for (let i = 0; i < 5; i++) dispatchEvent(new Event('resize')); });
    assert.equal(await frame.evaluate(() => sizeProbe.resizes), 1);
    await page.evaluate(() => { document.querySelector('iframe').style.width = '390px'; });
    await frame.waitForFunction(() => document.querySelector('canvas').width === 780);
    assert.deepEqual(await dimensions(), [390, 480, 780, 960]);
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 800, height: 700, deviceScaleFactor: 1, mobile: false });
    await frame.evaluate(() => dispatchEvent(new Event('resize')));
    await frame.waitForFunction(() => document.querySelector('canvas').width === 390);
    assert.deepEqual(await dimensions(), [390, 480, 390, 480]);
    assert.equal(await frame.evaluate(() => sizeProbe.cameras), 0);
    const count = await frame.evaluate(() => sizeProbe.resizes);
    await frame.evaluate(() => { dispatchEvent(new Event('pagehide')); document.querySelector('#preview').style.width = '300px'; dispatchEvent(new Event('resize')); });
    await frame.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))));
    assert.equal(await frame.evaluate(() => sizeProbe.resizes), count);
    // Both surfaces can be iframes, even at the same dimensions.
    for (const layout of ['unknown', 'pane']) {
      await frame.goto(new URL('/' + layout, page.url()).href);
      await frame.waitForFunction(() => document.querySelector('canvas').dataset.state === 'compiled');
      const height = layout === 'pane' ? 490 : 480;
      assert.deepEqual(await dimensions(), [390, height, 390, height]);
    }
    for (const [width, height] of [[390, 650], [780, 650], [340, 260]]) {
      await page.locator('iframe').evaluate((el, [w, h]) => {
        el.style.width = w + 'px';
        el.style.height = h + 'px';
      }, [width, height]);
      await frame.waitForFunction(([w, h]) => {
        const canvas = document.querySelector('canvas');
        return canvas.width === w && canvas.height === h;
      }, [width, height]);
      assert.deepEqual(await dimensions(), [width, height, width, height]);
      assert.equal(await frame.evaluate(() => document.documentElement.scrollHeight), height);
    }
    assert.deepEqual(await frame.evaluate(() => sizeProbe), { resizes: 4, cameras: 0 });
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(ok => server.close(ok));
  }
});
