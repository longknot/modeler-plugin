# Modeler plugin starter

A skills-only plugin for generating editable Modeler MDG and a browser viewer.
This folder is the root of the independent modeler-plugin repository.

- `plugin.json`: portable Agent Plugins v1 manifest.
- `skills/modeler/`: skill, focused references and reusable HTML viewer.
- `spec/0001-plugin-scaffold.md`: local PLG requirements and verification scope.
- `test/`: package checks and explicit browser integration.

The manifest deliberately contains only portable metadata. Public listing
branding, license selection and submission are release tasks. No MCP server,
API key, database or npm runtime dependency is needed by this starter.

## Generate an embedded SPA

The skill defaults to `skills/modeler/assets/embedded-viewer.html`: a single-file
HTML application with a responsive-width, fixed 480px-high canvas preview, studio lighting, orbit/pan/zoom,
a raster DPR cap of 2 and responsive sizing. Successful previews have no source editor
or permanent toolbar. Compiler and library-loading errors show a text panel and playground
link. Ask for an editable viewer to use `skills/modeler/assets/viewer.html`, which
retains the source textarea, Compile and Reset camera buttons.

The skill requests an **inline preview** by default. Ask to “open in a separate
pane” for a linked HTML viewer or “show inline and link the viewer” for both.
The client controls [inline preview availability](https://help.openai.com/en/articles/20001246-working-with-writing-blocks-and-code-blocks-in-chatgpt)
and [how linked files open](https://learn.chatgpt.com/docs/artifacts-viewer).
When inline output is unavailable the skill can provide the linked file.

Both outputs use the same template, model and playback settings. Inline output
omits `layout` in `viewer-options` and keeps the 480px height independent of
iframe height to avoid content-sizing feedback loops. For a linked file, add
`"layout":"pane"` to that JSON object to fill the host viewport on both axes.
The viewer never guesses based on iframe size. Both layouts observe the canvas
container and deduplicate resizes, including changes in device pixel ratio.

From this folder, run `python3 -m http.server 8080` and open:

http://localhost:8080/skills/modeler/assets/embedded-viewer.html

The optional editor is at:

http://localhost:8080/skills/modeler/assets/viewer.html

Both templates load the latest-tag classic script:

https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js

It exposes Modeler.createModeler. Both templates prefer WebGPU raster rendering:
when navigator.gpu exists, they dynamically import the same selector's
`dist/render.js` ESM entrypoint and inject its backend into the core API. The
render module loads sibling ESM chunks from jsDelivr. If WebGPU is absent or
startup fails or exceeds 10 seconds, they use WebGL2. A separate candidate canvas
keeps a failed WebGPU context from blocking fallback. Compiler errors and device
loss after startup do not switch backends.

@latest follows npm releases and is mutable, so an existing generated viewer
can load newer code on a later visit. Keep the same selector in both core and
renderer URLs; CDN propagation can temporarily differ between requests. Use
matching explicit versions if reproducible loading is needed.
This CDN replaces the custom-domain bundle URL excluded by the script policy
observed in the supplied ChatGPT preview diagnostic.

Drag to orbit, right-drag to pan and scroll to zoom. If preview support is
unavailable, provide the MDG code and paste it into https://modeler.longknot.com/.
To change the default source, replace the `model-source` JSON string in the HTML
using `JSON.stringify(source).replace(/</g, '\\u003c')`. Do not insert raw MDG into
a script element or executable template literal. The skill preserves the viewer
and changes the source payload during conversational revisions. Set the separate
`viewer-options` JSON `autoplay` field to true for MDG with a finite positive
duration; retain false for static scenes. Playback starts only after successful
compilation, runs once to duration, and is cancelled on teardown. No permanent
playback toolbar or automatic loop is added. For a paused animated scene use
`{"autoplay":false,"animation":true}`; either animation true or autoplay true
enables manual playback after compilation. Preserve these options unless
animation intent changes; enabling autoplay without a valid duration shows a
visible API error.

## Viewport actions

Both viewers include a compact Modeler actions button. On a mouse it fades in
when hovering the viewport or focusing controls with the keyboard. An open panel
stays visible. On touch, the button stays visible and a tap opens the actions.
Escape, an outside press or leaving the controls with keyboard focus dismisses
the panel. Small viewports scroll the action list; reduced-motion mode disables
the fade. The optional editor retains its source, Compile and Reset controls.

In the compact template, hover or tab into the controls to adjust declared MDG
parameters. On touch, tap **Parameters**. The panel scrolls inside the preview
and disappears entirely for models without parameters. The example uses a
Petals slider. Changes keep the current camera and animation position. Download
MDG keeps the original parameter defaults. Controls use the host's light/dark
theme when exposed and the browser preference otherwise. Scene colors stay
as authored.

The playback bar offers Play/Pause and seeking. The panel offers Reset camera, Download MDG, Export STL and
Export PNG. Source download remains available after loading/compile errors.
STL/PNG export the last successfully compiled pose; PNG uses canvas pixel size
and excludes interface controls. Pending captures are invalidated on recompile
or teardown, and export errors appear as nonfatal feedback. These are local
browser downloads; client download permissions apply. This panel is part of the
generated application and does not change ChatGPT's own preview menu.

## Modeling references

The [sample catalog](skills/modeler/references/samples.md) routes to seven bundled,
self-contained MDG files: ring, mushroom colony, jellyfish medusa, tendrils,
solar system, Aurora humanoid and spring. Read only the relevant sources. Mushroom colony
is the general assembly reference; Aurora covers advanced articulation.

The [language reference](skills/modeler/references/language.md) includes complete
recipes for extrusion, curved sweeps, repeated assemblies and parent/child rules.
The guidance favors reusable profiles and LINETO construction, shared semantic
parts and a final duplication review, while retaining VERTEX for profiles and
special mesh helpers. Thumbnails and scene sidecars are omitted. Copies are
intentionally vendored; refresh and revalidate them with library upgrades.

## Check locally

Use Node.js 20 or later. No installation or sibling checkout is required:

```sh
npm run check
```

The real-browser suite is separate and needs the complete matching library `dist/`
directory (UMD, render.js and its ESM chunks), an installed Playwright module and
its Chromium browser. Supply absolute paths. In the current sibling workspace,
for example:

```sh
MODELER_TEST_BUNDLE="$(realpath ../modeler-v2/dist/modeler.umd.cjs)" \
MODELER_PLAYWRIGHT_MODULE="$(realpath ../modeler-v2/node_modules/playwright/index.mjs)" \
npm run test:browser
```

The tests verify the supplied UMD fixture's exported version rather than assuming
which release @latest resolves to. They substitute those local files for the hosted URLs and use software
WebGPU and WebGL2 under a representative CSP allowing inline and jsDelivr scripts.
They exercise backend selection, initialization rejection/timeouts, isolated
canvas fallback, late resource cleanup, compilation/rendering, malformed-source diagnostics,
orbit/pan/zoom, inline and pane layouts, auto-sizing host feedback, DPR capping, resizing, cleanup, source
escaping and failed/late script loading for both templates. This does
not verify the deployed URL, native GPU behavior or a ChatGPT client's policies.
The sample suite also compiles/renders all seven models and four recipes on both
backends, checks repeatable nonzero animated seeks, and exercises opt-in playback,
duration stopping, editor recompilation, errors and teardown with a deterministic
scheduler. Default package checks validate the catalog links and static-safe JSON
options without a sibling checkout.
The controls suite also exercises mouse/keyboard/touch disclosure, actual MDG,
binary STL and PNG downloads, playback actions and rejection/late cleanup on
both backends. Owner-confirmed desktop rendering remains established; these new
download/control checks provide local browser evidence for the added actions.
The library checkout/build and Playwright installation are external test
prerequisites, not dependencies of the plugin package.

## Privacy

See [the privacy policy](PRIVACY.md) for the supplied viewers' browser processing,
CDN requests, platform boundaries, downloads and retention. The repository draft
uses the Modeler plugin GitHub repository for privacy contact; confirm public
accessibility and the policy hosting URL before submission. The manifest's
`privacyPolicyURL` points to `https://github.com/longknot/modeler-plugin/blob/main/PRIVACY.md`;
publish the file there and verify access without signing in before submission. Publishing this
document does not resolve the portal's skills-only submission restriction.

## Terms of use

See [the terms of use](TERMS.md) for plugin scope, user-content rights, model
validation, third-party services, qualified warranty/liability provisions and
support. These terms are separate from the software license, which remains a
release decision. Review the repository draft and publish it before submission;
`termsOfServiceURL` points to
`https://github.com/longknot/modeler-plugin/blob/main/TERMS.md`.

## Packaging and release

The manifest includes initial Modeler listing copy under
`extensions.com.openai.interface`, with Mattias Andersson as the developer, Creativity
as the category and three starter prompts. Confirm the publisher identity during
submission; this metadata does not establish directory approval.

Both `logo` and `composerIcon` use [assets/icon.svg](assets/icon.svg), the
documentation site's cube artwork uniformly scaled to a 512-by-512 SVG.
[Asset provenance](assets/README.md) records its source.

Use a ZIP with `plugin.json`, `skills/` and `assets/` at its root (not an extra
enclosing folder). For example, from this folder:

```sh
zip -r ../modeler-plugin.zip plugin.json skills assets
```

No marketplace or plugin installation is created by this scaffold. For local
installation follow the current host instructions; a marketplace can point to
this folder. The owner confirmed successful embedded SPA rendering in the
intended **ChatGPT desktop** client on **2026-12-11**. Embedded preview compatibility
is verified for that tested setup and is no longer an outstanding blocker.
This owner confirmation is separate from the local browser tests. Public
submission remains **unverified**.

Before public plugin release, verify the examples and API references, choose a
license, finalize branding and validate the plugin package with the target host. The template is adapted
from the supplied chatgpt-sample-app.html shape; local browser tests do not
establish actual plugin installation or every host's preview/network behavior.

Format sources checked 2026-12-10:

- [OpenAI plugin packaging](https://developers.openai.com/plugins/build/plugins)
- [Agent Plugins specification](https://agent-plugins.org/specification)
- [Manifest schema](https://agent-plugins.org/schemas/1.0.0/plugin.schema.json)


A bottom playback overlay exposes Play/Pause, a seek slider and elapsed/total
time on hover or keyboard focus, with touch access. Keep it outside the menu.
For initial paused seeking, provide viewer-options duration in seconds and keep
it synchronized with the MDG duration. See [API playback guidance](skills/modeler/references/api.md).

The [track composition guide](skills/modeler/references/track-composition.md)
uses the small static spring to teach synchronized `*`/`:` clauses, ALINETO
and scope-sensitive helper reuse. It needs no animation playback.


The Modeler actions menu has one **Ray-tracing** checkbox. It starts unchecked.
Leave it off for automatic raster rendering (WebGPU with WebGL2 fallback).
Check it to request WebGPU ray tracing. A failed switch restores the previous
checkbox state and renderer and shows an error. Ray tracing uses native
CSS-size × devicePixelRatio canvas pixels (no DPR cap/downsampling), progressive
shadows, neutral environment lighting, and 256 samples for preview and PNG capture. A stable scene refines
progressively; camera movement or animation restarts accumulation. Switching
recompiles current source, resets camera/time and pauses playback. Invalid source
or initialization failure keeps the old renderer; editor text is preserved.
Menu acquisition timeouts also keep the current renderer; automatic startup retains its original WebGL2 timeout fallback.
Cold ray-tracing shader acquisition may take up to 60 seconds; raster acquisition
has a 10-second budget. Selection is session-local. Restart animation is removed
from the menu; seek to the beginning and press Play instead. Preserve these
quality settings and native ray-tracing sizing when adapting generated HTML.
