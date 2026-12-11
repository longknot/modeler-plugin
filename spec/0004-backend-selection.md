---
id: SPEC-0004
title: Viewer backend selection
status: Verified
created: 2026-12-11
updated: 2026-12-11
---

# Viewer backend selection

## Summary

Add Auto, WebGPU raster, WebGL2 and WebGPU ray tracing to both viewer menus.

## Motivation

Owner requests selectable ray tracing at native resolution and 256 samples.

## Goals and Non-goals

Keep pinned 0.1.1 and existing automatic startup fallback. No library/API changes,
remote publication, new lighting algorithms or automatic backend switching on loss.

## Requirements

- **PLG-R016** (MUST) Both menus MUST omit Restart animation and offer labeled native backend selection: Auto (WebGPU-first probe, WebGL2 on immediate GPU rejection), WebGPU raster, WebGL2 and WebGPU ray tracing. Explicit choices MUST NOT silently fall back. Ray tracing MUST use the pinned ESM createWebGPUPathTracerBackend with features shadows/progressive and previewSamples/captureSamples both 256 and neutral constant environment [.3,.3,.3] so sources without authored lights remain visible; sizing MUST use CSS dimensions times uncapped devicePixelRatio (native canvas resolution). Raster sizing retains its previous policy. View changes reset camera/time and pause playback for convergence; controls and guidance MUST explain this behavior.
- **PLG-R017** (MUST) Selection MUST build, size and compile the current source on a new isolated candidate canvas before replacing the old view. Success MUST release old orbit/view/progress resources, rebind resizing/controls with invertY:true, invalidate pending exports and keep editor text. Failure or an asynchronous acquisition timeout (60 seconds for ray-tracing shader compilation, 10 seconds for raster) MUST leave the previous working view/canvas selected and show nonfatal feedback. Failed/late candidates MUST be disposed once, and pagehide MUST prevent adoption. Selection MUST be disabled before initialization, during switching and after teardown. Existing default startup, source/export/seek/control behavior MUST remain covered. Menu choice is session-local; no reload/storage required.

## Grammar and Interface

Reuse render.js factories and public view methods. Native means backing dimensions
round(CSS size * devicePixelRatio), with no ray-tracing DPR cap/downsampling.

## Semantics

Auto is selected initially. Choosing Auto again probes WebGPU then WebGL2. An
explicit unavailable renderer reports an error and retains the old choice.
Switch attempts pause the old view; success resets to time zero/default camera.
Samples accumulate only while the scene/camera is stable; interaction resets accumulation.

## Errors and Edge Cases

Compile failure keeps the old rendered scene and source text. Devices may impose
resolution/resource limits; report rejection without reducing requested resolution.

## Acceptance Criteria

Switch both templates among supported modes. Ray-tracing factory receives 256
for preview and capture; DPR greater than 2 remains uncapped and native dimensions
are requested. Rejected/late factories and invalid source keep the old canvas;
pagehide cancels adoption. Real software WebGPU can acquire the tracer and render.

## Test Plan

| Requirement | Evidence |
| --- | --- |
| PLG-R016 | test/selection.browser.test.mjs tests native menu, all choices, actual tracer render, options and DPR; package syntax; guidance review |
| PLG-R017 | same browser test covers isolation, failed selection, timeout/late cleanup, source invalidity and disposal; existing full viewer regressions |

## IR Mapping

No changes.

## Parity Notes

No legacy changes.

## Open Questions

None blocking. New backend menu behavior has local browser verification, independently
of the owner's existing desktop embedded-rendering confirmation.

## Changelog

- 2026-12-11 — Approved under ADR-0009 after self-review: owner explicitly requests backend menu, native-resolution ray tracing and 256 samples. Transactional candidate creation and ownership guard existing output. Independent review precedes implementation.

- 2026-12-11 — Independent review clarifications: acquisition timer covers async import/factory; synchronous validation cannot be preempted. Editor Compile is disabled while switching. Candidates use live viewport dimensions, with orbit bindings acquired before releasing the old view. SPEC-0001 scope/DPR/Auto statements amended.

- 2026-12-11 — Acquisition budget refined before verification: real tracer factory exceeded the raster 10-second budget during cold shader compilation; permit 60 seconds for explicit ray tracing and retain 10 for raster. Show starting feedback and preserve rollback/late cleanup.

- 2026-12-11 — Menu Auto timeout retains the old working renderer under PLG-R017; startup Auto timeout fallback remains unchanged. This distinction avoids replacing a working scene when a menu probe stalls.

- 2026-12-11 — Real capture testing found the editor's unlit starter source black under tracer default environment. Add neutral constant [.3,.3,.3] environment lighting alongside authored lights; retain nonblank capture assertions. No network environment resource is added.

- 2026-12-11 — Implemented and Verified after independent conformance/skill review PASS. Both templates expose native backend selection with transactional isolated preparation, mode-specific native/raster sizing, 256 preview/capture samples and neutral tracing environment; Restart removed per explicit owner follow-up. Package checks, skill validation and diff check pass. Published 0.1.1 CDN render.js confirmed to export the tracer factory; library source remains unchanged at its validated revision.
- 2026-12-11 — Evidence boundary: preceding aggregate run /tmp/modeler-selection-full.log passed all 12 existing browser cases but exposed two new-selection failures (hidden post-teardown role locator and black unlit capture). Fixed the locator without weakening its disabled-state assertion and added neutral environment while retaining capture visibility assertions. Final targeted /tmp/modeler-selection-browser.log passes both selection cases, 0 skipped: real native DPR3, convergence to 256, nonblank capture, all choices/Auto rejection fallback, explicit/source rollback, editor reset recovery, timeout/late and pagehide cleanup. No claim that the earlier aggregate itself was green. No engine/API/dependency publication changes; new menu controls have local evidence independent of earlier owner-confirmed desktop rendering.
