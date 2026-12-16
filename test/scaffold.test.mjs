import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { Script } from 'node:vm';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('[PLG-R001] portable manifest discovers a self-contained skill with resolvable local resources', async () => {
  const manifest = JSON.parse(await read('plugin.json'));
  assert.equal(manifest.$schema, 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json');
  assert.equal(manifest.name, 'modeler');
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.version, JSON.parse(await read('package.json')).version);
  const allowed = new Set(['$schema', 'name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords', 'extensions']);
  for (const key of Object.keys(manifest)) assert.ok(allowed.has(key), `Non-portable manifest key: ${key}`);
  const listing = manifest.extensions?.['com.openai']?.interface;
  assert.ok(listing, 'OpenAI listing metadata is required');
  assert.equal(listing.displayName, 'Modeler');
  assert.equal(listing.developerName, 'Mattias Andersson');
  assert.equal(listing.category, 'Creativity');
  for (const [field, limit] of [['displayName', 30], ['shortDescription', 30], ['longDescription', 4000]]) {
    assert.equal(typeof listing[field], 'string');
    assert.ok(listing[field].trim().length > 0 && listing[field].length <= limit, field);
  }
  assert.equal(listing.defaultPrompt.length, 3);
  assert.equal(new Set(listing.defaultPrompt).size, 3);
  for (const prompt of listing.defaultPrompt) {
    assert.equal(typeof prompt, 'string');
    assert.ok(prompt.trim().length > 0 && prompt.length <= 128);
  }
  for (const field of ['logo', 'composerIcon']) {
    assert.equal(listing[field], './assets/icon.svg');
    const iconURL = new URL(listing[field], root);
    assert.ok(iconURL.href.startsWith(root.href), `${field} escapes package`);
    assert.ok((await stat(iconURL)).isFile());
    const svg = await readFile(iconURL, 'utf8');
    assert.match(svg, /<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(svg, /\bwidth="512"/);
    assert.match(svg, /\bheight="512"/);
    assert.match(svg, /\bviewBox="0 0 512 512"/);
    assert.ok(Buffer.byteLength(svg) < 5 * 1024 * 1024);
    assert.doesNotMatch(svg, /<(?:script|image|foreignObject)\b|\b(?:href|onload)=/i);
  }
  const skillURL = new URL('skills/modeler/SKILL.md', root);
  const skill = await readFile(skillURL, 'utf8');
  assert.match(skill, /^---\nname: modeler\ndescription: .+\n---/);
  const links = [...skill.matchAll(/\]\(([^)]+)\)/g)];
  assert.ok(links.length >= 3);
  for (const [, path] of links) {
    const resolved = new URL(path, skillURL);
    assert.ok(resolved.href.startsWith(root.href), `Resource escapes package: ${path}`);
    assert.ok((await stat(resolved)).isFile(), `Missing resource: ${path}`);
  }
});

test('[PLG-R002] viewer contains valid standalone JavaScript and safely encoded editable source', async () => {
  const html = await read('skills/modeler/assets/viewer.html');
  const source = html.match(/<script id="model-source" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(source);
  assert.ok(!source.includes('<'), 'Model source must escape less-than characters');
  assert.match(JSON.parse(source), /^startshape /);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  new Script(scripts[0][1]);
});

test('[PLG-R003] development bundle configuration is HTTPS and release boundaries are documented', async () => {
  const html = await read('skills/modeler/assets/viewer.html');
  const endpoint = html.match(/const LIBRARY_URL = '([^']+)'/)?.[1];
  assert.equal(endpoint, 'https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js');
  const readme = await read('README.md');
  assert.match(readme, /mutable/);
  assert.match(readme, /unverified/i);
  assert.match(readme, /https:\/\/modeler\.longknot\.com\//);
  const packageJSON = JSON.parse(await read('package.json'));
  assert.equal(packageJSON.private, true);
  assert.equal(packageJSON.dependencies, undefined);
});


test('[PLG-R004] compact SPA has standalone valid code and safely encoded studio model', async () => {
  const html = await read('skills/modeler/assets/embedded-viewer.html');
  const source = html.match(/<script id="model-source" type="application\/json">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(source);
  assert.ok(!source.includes('<'));
  assert.match(JSON.parse(source), /lightrule STUDIO/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1);
  new Script(scripts[0][1]);
  assert.ok(!html.includes('<textarea'));
  assert.match(html, /https:\/\/cdn\.jsdelivr\.net\/npm\/@longknot\/modeler@latest\/dist\/modeler\.umd\.js/);
});

test('[PLG-R005] both templates use the latest selector for the GPU module and UMD core', async () => {
  for (const asset of ['viewer.html', 'embedded-viewer.html']) {
    const html = await read(`skills/modeler/assets/${asset}`);
    const core = html.match(/const LIBRARY_URL = '([^']+)'/)?.[1];
    const render = html.match(/const RENDERER_URL = '([^']+)'/)?.[1];
    assert.ok(render, `Missing GPU factory module in ${asset}`);
    assert.equal(core, 'https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js');
    assert.equal(render, new URL('render.js', core).href);
  }
});

test('[PLG-R018] skill prefers inline delivery and offers pane and dual output', async () => {
  const skill = await read('skills/modeler/SKILL.md');
  assert.match(skill, /Inline \(default\)/);
  assert.match(skill, /"layout":"pane"/);
  assert.match(skill, /Both\*\*.*inline.*link/i);
});
