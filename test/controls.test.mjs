import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Script } from 'node:vm';

const skill = new URL('../skills/modeler/', import.meta.url);

 test('[PLG-R016] both viewers expose a single Ray-tracing checkbox', async () => {
  for (const name of ['viewer.html','embedded-viewer.html']) {
    const html = await readFile(new URL(`assets/${name}`, skill), 'utf8');
    assert.match(html, /<label[^>]*><input id="model-backend" type="checkbox" disabled>Ray-tracing<\/label>/);
    assert.doesNotMatch(html, /<select\b/);
  }
});
