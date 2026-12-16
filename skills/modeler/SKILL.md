---
name: modeler
description: Generate, edit, and explain procedural 3D models in the Modeler MDG language, as compact embedded browser SPAs when supported.
---

# Modeler

Read [language.md](references/language.md) before writing MDG. For substantial
models, use the [sample catalog](references/samples.md) to choose one or two
relevant bundled sources. Mushroom colony is the general assembly reference;
Aurora teaches advanced articulation. The [small examples](references/examples.md)
are useful for smoke tests. For composed frame tracks or additive sweeps, read
[track-composition.md](references/track-composition.md) and its spring sample;
preserve scoped helper rules and keep this static construction unanimated. Use
[api.md](references/api.md) when adapting the viewer or adding interactions.

Generate or revise the user's model as editable MDG. Preserve unrelated source,
modeling intent and viewer behavior on subsequent revisions. Use reusable rules
and bounded repetitions; do not assume syntax from other modeling languages or
legacy Modeler examples is supported. Prefer reusable profile/path/component
rules and LINETO sweeps for suitable geometry; keep VERTEX in focused profiles
or special mesh helpers. Review duplication before finishing: share meaningful
parts, vary call-site adjustments and use bounded repetitions. Preserve distinct
motion wrappers while sharing their geometry. Favor readable structure over
excessive abstraction.

For a model preview, default to [embedded-viewer.html](assets/embedded-viewer.html):
a compact single-file HTML SPA with a responsive-width, 480px-high preview.
Keep this height independent of iframe height: do not replace it with 100%, vh
or a full-viewport document. The canvas fills its positioned container; observe
and measure that container, retain resize deduplication and teardown, and use
an explicit CSS length if a different height is requested. It includes
studio lighting, orbit/pan/zoom, responsive sizing and visible errors. Use
[viewer.html](assets/viewer.html) when the user requests source editing or compiler
controls alongside the canvas. Preserve the built-in Modeler actions disclosure:
hidden at rest on a mouse, revealed by hover or keyboard focus, and available
through a persistent menu button on touch. Keep its bundled SVG artwork and
icon-license notice inside generated HTML. Avoid adding further chrome unless
the user requests it. See [api.md](references/api.md) for action/export behavior.

Read the chosen template and replace its model-source JSON payload with the
generated MDG. Encode with `JSON.stringify(source).replace(/</g, '\\u003c')` before
inserting it into the application/json script element. Never interpolate raw MDG
into HTML, JavaScript template literals or executable script. Preserve viewer
implementation and unrelated model source on follow-up edits. Set the separate
viewer-options JSON autoplay field to true only for models with a finite positive
duration; otherwise retain false. For an animated preview that starts paused,
also set animation to boolean true so manual playback controls are enabled.
Autoplay true also enables those controls for existing output. Playback runs once
to the DSL duration. Preserve these options on follow-up edits unless the model's
animation intent changes, and
never call play after a failed compile. See [api.md](references/api.md). Keep the
compact template's lighting rules unless the requested scene supplies its own
lighting.

Both templates load the latest-tag classic-script bundle:
https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js
Keep the @latest selector consistent in both templates and references across
model edits. This mutable npm tag follows published releases, so an existing
viewer may load newer code on a later visit. For reproducible output, the user
may instead request matching explicit version URLs for both core and renderer.

Preserve the templates' WebGPU-first startup: they dynamically import the same
selector's `dist/render.js` ESM factory when navigator.gpu exists. An isolated
candidate canvas and 10-second startup budget allow WebGL2 fallback when the API
is absent, loading fails or backend/view initialization fails. Keep this policy
during model edits. Compiler errors and device loss after startup do not switch
backends. The UMD core alone defaults to WebGL2; retain the explicit backend
selection in the template.

Present the resulting complete HTML through the client's supported preview
mechanism when available. External script/ESM and graphics support remain host dependent;
a skill cannot itself create a preview surface or grant network permissions.
Embedded SPA rendering in ChatGPT desktop was verified by the owner on
2026-12-11. Treat embedded preview compatibility as verified for that tested
setup; do not describe it as an outstanding blocker.

If preview or library loading is unavailable, provide the MDG code and a link to
https://modeler.longknot.com/ with instructions to paste the source. Never claim
compilation/rendering succeeded without observing it.


A bottom playback overlay exposes Play/Pause, a seek slider and elapsed/total
time on hover or keyboard focus, with touch access. Keep it outside the menu.
For initial paused seeking, provide viewer-options duration in seconds and keep
it synchronized with the MDG duration. See [api.md](references/api.md) for metadata and seek behavior.

Preserve `attachOrbitControls(view, canvas, { invertY: true })` so vertical
mouse rotation matches the webapp. Do not add browser/backend-specific flips.


Keep the compact menu and its single native **Ray-tracing** checkbox. Start
unchecked for automatic WebGPU raster with WebGL2 fallback. Check to enable
ray tracing and uncheck to return to automatic raster. Restore the checkbox
on failure. Keep the 14px text, 44px targets and divider after Reset camera.
Preserve the CDN factories. Ray tracing uses uncapped
native DPR, progressive shadows, neutral environment lighting and 256 samples
for preview/capture. Switches reset camera/time and pause playback; failures
retain the previous renderer. Keep Restart out of the menu (seek to zero and
Play instead). See [api.md](references/api.md) for acquisition/quality behavior.
