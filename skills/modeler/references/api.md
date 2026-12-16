# Browser API used by this starter

Latest-tag script: https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js

Load as a classic script, then use the global Modeler. This UMD resource is not
an ES module. Both templates use the npm @latest selector. Preserve matching selectors
across model edits. This tag is mutable: existing viewers can load newer
releases later, and CDN propagation can temporarily differ between requests.
Use matching explicit versions when reproducibility is required.

The compact embedded-viewer.html is the default output template; its responsive
preview is 480 CSS pixels high, independent of iframe height. An absolute canvas
fills the preview. Measure/observe the preview, not canvas intrinsic dimensions;
preserve view/width/height/effective-DPR resize deduplication and window-resize
DPR checks, with observer/listener cleanup. Use an explicit CSS length to change
preview height; avoid html/body height:100%, vh and viewport-height chains in
content-sized hosts.

For a separate HTML file, set `viewer-options` to e.g.
`{"autoplay":false,"layout":"pane"}`. Keep any animation and duration fields.
This fixes the preview edges to the available viewport, including inside a
fixed-size frame. Inline output omits `layout` even when delivering both.
This setting controls the viewer dimensions. The client controls placement.

The viewer.html template provides the optional source editor. Dimensions are positive CSS pixels and the
compact template caps raster DPR at 2 to bound embedded/mobile rendering cost. Both
retain the detach function returned by attachOrbitControls and disconnect their
ResizeObserver/dispose the view on teardown. Compiler/load errors are visible
text; compact mode hides its error panel during successful rendering.

```js
const view = Modeler.createModeler({ element: canvas });
view.resize(cssWidth, cssHeight, devicePixelRatio);
const result = view.compile(source);
if (!result.ok) {
  // diagnostics are objects with code and message fields
  status.textContent = result.diagnostics.map(d => `${d.code}: ${d.message}`).join('\n');
}
const detach = Modeler.attachOrbitControls(view, canvas, { invertY: true });
view.resetCamera();
// On teardown:
detach();
view.dispose();
```

Dimensions are CSS pixels; supply DPR separately. The library's default backend
in the example above is WebGL2. Both plugin templates explicitly prefer WebGPU:

```js
const { createWebGPUBackend } = await import(
  'https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/render.js'
);
const backend = await createWebGPUBackend(candidateCanvas);
const view = Modeler.createModeler({ backend });
// The successful view owns the backend and disposes it on view.dispose().
```

The UMD global does not export the WebGPU factory. Its ESM entrypoint imports
sibling module chunks. Preserve the full template startup helper: it
tries an isolated canvas only when navigator.gpu exists, adopts it after success,
and falls back to `createModeler({ element: canvas })` on the untouched original
canvas if import/backend/view creation fails or exceeds 10 seconds after the core
loads. It disposes abandoned/late resources and prevents startup after pagehide.
Compiler/validation errors and device loss after startup do not switch backends.

The UMD global has no legacy createView method. The templates use seek(t),
play(), pause(), exportSTL() and asynchronous exportPNG(width,height) for their
built-in actions. The compact template builds its parameter overlay from
`view.getParams()`. For example, use the following MDG to vary a repeat count.

```text
startshape FLOWER
param int Petals = 12 [3, 18]
rule FLOWER { $Petals/$Petals*[rz 360] BALL { x 1 s .18 } }
```

Declare meaningful bounds for int/float sliders. Unbounded numbers get numeric
fields, bool gets a checkbox and enum gets a selection list. Choose readable
parameter names. Keep the built-in panel inside the preview. It uses host
light/dark hints when exposed and otherwise follows the browser. The viewer
merges edits with `getParamValues()` because `setParams()` replaces overrides,
then recompiles the same source and restores playback. Changes affect the
rendered pose. Download MDG retains the authored defaults.

The viewer is a browser application. No automatic compiler-diagnostic or camera
bridge back into the conversation is implemented by this skill.

## Animated output

Both templates contain separate safe JSON metadata:

```html
<script id="viewer-options" type="application/json">{"autoplay":false}</script>
```

Set autoplay to the boolean true only when the generated MDG declares a finite
positive duration. Keep false for static output or an intentionally paused
preview. The templates pause previous playback before compiling and call play()
only after successful compilation with autoplay strictly true. Failed compilation
never starts playback. Disposal cancels active playback on pagehide.

Playback runs once and stops at the DSL duration; there is no automatic loop.
For a paused animated preview use `{"autoplay":false,"animation":true}` in
viewer-options. The controls enable Play/Pause when animation or
autoplay is strictly true and compilation succeeds. Keep both false/absent for
static models; the default metadata remains `{"autoplay":false}`. Do not infer
duration with text matching or use private view fields.

Enabling autoplay for a model lacking a valid duration
shows the public API error as text, without changing backends. If editing the
HTML viewer's MDG to remove duration, also set autoplay false and remove or
disable animation in its metadata.
On conversational revisions, preserve the viewer implementation and update only
model-source plus this option when animation intent changes.

Read the [sample catalog](samples.md) for animated examples: Aurora (8 seconds),
solar system (12 seconds) and tendrils' camera orbit (16 seconds). Use seek(t) for
a deterministic pose preview and pause() to hold it. Animation uses explicit
tracks/keyframes; do not invent an implicit DSL t variable.

## Modeler actions

Both templates provide their own button-operated actions panel inside the canvas
viewport. It is concealed on a resting mouse and appears on hover or keyboard
focus; an open panel stays visible. On touch/coarse pointers the trigger stays
visible. Escape closes and restores trigger focus; outside presses or focus
leaving the controls close it. Native buttons retain normal Tab/Enter/Space
behavior, visible focus, labels and 44px targets. The panel scrolls within small
viewports. Inline Lucide SVGs need no icon font or runtime fetch; retain their
embedded license notice when generating HTML.

- Play/Pause and seeking use the public playback API; completion restores Play.
- Reset camera restores the compiled scene's authored/default view.
- Download MDG saves current source as model.mdg (text/plain), including unsaved
  editor text. It remains available when the library or compilation fails.
- Export STL saves model.stl (model/stl), the last compiled pose, as binary STL.
- Export PNG saves model.png (image/png) at current canvas pixel dimensions,
  including the compact viewer's raster DPR cap. It captures the model without UI chrome.

STL/PNG require successful compilation and remain tied to that compiled scene
until recompilation; editing text alone does not change it. Export failures are
shown inside the panel and do not dispose a working view. Pending PNG captures
cannot download after recompilation or pagehide; duplicate captures are disabled
while busy. Teardown unsubscribes progress, aborts listeners and releases download
URLs. Downloads use ordinary browser download links; client download permissions
still apply. No action publishes data or extends ChatGPT's host-owned menu.


The viewport also has a bottom playback overlay, revealed on hover or control
focus and available on touch. Play/Pause is outside the menu, next to a native
seek slider and elapsed/total time. Camera and exports remain in the
menu. Scrubbing preserves running/paused state; seeking to the end pauses.
For paused animated output, set viewer-options to
`{"animation":true,"autoplay":false,"duration":8}` (replace 8 with the MDG duration
in seconds). Update this metadata whenever the MDG duration changes. The optional
duration initializes seeking before the first tick;
public progress totals take precedence. Without it, the slider enables after
playback reports a positive total. Static/failed scenes disable playback and
seeking. Preserve the overlay, subscriptions and event isolation during revisions.

Both templates explicitly use invertY:true to match the webapp's vertical
mouse-orbit preference. Preserve this option when adapting generated viewers.
It reverses only vertical orbit input; horizontal rotation, pan and zoom keep
the library mapping. This is a host preference, independent of browser/backend.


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
