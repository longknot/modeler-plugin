import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Script } from 'node:vm';

const skill = new URL('../skills/modeler/', import.meta.url);

 test('[PLG-R016] both viewers expose labeled backend choices', async () => {
  for (const name of ['viewer.html','embedded-viewer.html']) {
    const html = await readFile(new URL(`assets/${name}`, skill), 'utf8');
    for (const mode of ['auto','webgpu','webgl2','pathtracer']) assert.ok(html.includes(`value="${mode}"`));
  }
});
