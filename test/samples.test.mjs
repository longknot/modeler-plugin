import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { test } from 'node:test';

const skill = new URL('../skills/modeler/', import.meta.url);
const names = ['aurora-humanoid', 'jellyfish-medusa', 'mushroom-colony', 'ring', 'solar-system', 'spring', 'tendrils'];

test('[PLG-R006] [PLG-R015] seven standalone samples are discoverable through package-local catalog links', async () => {
  const catalogURL = new URL('references/samples.md', skill);
  const catalog = await readFile(catalogURL, 'utf8');
  const files = await readdir(new URL('assets/samples/', skill));
  assert.deepEqual(files.sort(), names.map(name => `${name}.mdg`).sort());
  const referenced = new Set();
  for (const [, target] of catalog.matchAll(/\]\(([^)]+)\)/g)) {
    const url = new URL(target, catalogURL);
    assert.ok(url.href.startsWith(skill.href), `Catalog link escapes skill: ${target}`);
    assert.ok((await stat(url)).isFile());
    if (url.pathname.endsWith('.mdg')) referenced.add(url.pathname.split('/').pop());
  }
  assert.deepEqual([...referenced].sort(), files);
  for (const name of files) {
    const source = await readFile(new URL(`assets/samples/${name}`, skill), 'utf8');
    assert.match(source, /^startshape\s+\w+/m);
    assert.doesNotMatch(source, /^\s*(?:import|font|mesh)\s/m, `${name}: unexpected external dependency`);
  }
});

test('[PLG-R007] skill routes to the catalog and language recipes without external package paths', async () => {
  const entry = await readFile(new URL('SKILL.md', skill), 'utf8');
  for (const path of ['references/samples.md', 'references/language.md']) {
    assert.ok([...entry.matchAll(/\]\(([^)]+)\)/g)].some(([, target]) => target === path), `Missing discovery link: ${path}`);
  }
  const language = await readFile(new URL('references/language.md', skill), 'utf8');
  const recipes = [...language.matchAll(/```text\n([\s\S]*?)```/g)].map(([, source]) => source);
  assert.equal(recipes.length, 4, 'Four complete recipes must remain available for browser compilation');
  for (const source of recipes) assert.match(source, /^startshape\s+\w+/m);
});

test('[PLG-R008] both templates expose a static-safe explicit JSON playback option', async () => {
  for (const name of ['viewer.html', 'embedded-viewer.html']) {
    const html = await readFile(new URL(`assets/${name}`, skill), 'utf8');
    const raw = html.match(/<script id="viewer-options" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
    assert.ok(raw, `${name}: missing playback options`);
    assert.deepEqual(JSON.parse(raw), { autoplay: false });
    assert.ok(!raw.includes('<'));
  }
});
