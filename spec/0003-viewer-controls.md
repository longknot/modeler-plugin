---
id: SPEC-0003
title: Discoverable viewer controls and exports
status: Approved
created: 2026-12-11
updated: 2026-12-16
---

# Discoverable viewer controls and exports

## Summary

Add a compact Modeler actions disclosure inside each viewer's canvas viewport,
with small original SVG icons, playback/camera actions and MDG/STL/PNG exports.

The original-icon amendment is not yet implemented. Earlier Verified evidence
applies to the previous Lucide-based revision; current templates/tests retain
that artwork and its notices until the replacement is complete.

## Motivation

Keep standalone HTML compact by avoiding the third-party icon-pack dependency
and its repeated license text. Original geometric artwork preserves symbolic
controls without adding a webfont or runtime dependency.

The owner authorized controls that are concealed at rest, revealed by pointer
hover or keyboard focus, and available by a persistent menu button on touch.
The host ChatGPT preview menu is not part of this application.

## Goals and Non-goals

Keep both templates single-file and preserve renderer selection, CDN selectors, source
encoding, resizing, diagnostics and the owner's desktop compatibility evidence.
No host menu modification, server, clipboard access, publication, automatic
looping, icon font/runtime dependency or library API change.

## Terminology

Viewport is the region containing the canvas. The controls are an ordinary
button-operated disclosure with native tab navigation, not an ARIA menu widget.
An animated model has viewer-options animation strictly true or autoplay
strictly true. The optional animation flag allows a paused animated preview;
existing {"autoplay":false} remains the static default.

## Requirements

- **PLG-R009** (MUST) Both viewers MUST contain one Modeler actions trigger and an initially closed action panel inside the viewport. On a fine pointer with hover, controls MUST fade out and ignore pointer hits at rest, reveal on viewport hover or control keyboard focus, and remain visible while open/focused. On non-hover/coarse pointer devices the trigger MUST remain visible and tappable. Buttons MUST have accessible names, decorative inline SVG icons and focus indicators; panel actions MUST include visible labels and at least 44px targets. Disclosure MUST update aria-expanded/aria-controls, support Enter/Space/native Tab, close on Escape with focus returned to the trigger, and close on outside pointer press or focus leaving the controls. Control interaction MUST NOT orbit/pan/zoom the model, viewport layout MUST remain unchanged, and the panel MUST fit/scroll within small viewports. Reduced-motion preference MUST disable fading. Successful compact output may show these interaction-revealed controls and the persistent touch trigger; no permanent editor or expanded toolbar is added.
- **PLG-R010** (MUST) The viewer MUST offer Play/Pause animation in the bottom overlay (PLG-R013), with Reset camera in the panel. Restart animation is removed by the owner's later request in SPEC-0004. Playback buttons MUST be disabled until a successful compile of an explicitly animated model; reset MUST require a successfully compiled view. animation true with autoplay false MUST enable manual playback without starting it. Existing autoplay true behavior MUST remain compatible. Play/pause state MUST update its label/icon/pressed state, reflect duration completion through public onProgress, and reset on recompile. Playback still stops once at duration; users may seek to zero and play to restart. Runtime action failures MUST appear as nonfatal readable feedback and MUST NOT switch renderer. Documentation/skill MUST preserve these controls, metadata and source-only revision conventions.
- **PLG-R011** (MUST) The panel MUST download current MDG source, binary STL of the current compiled pose and a PNG at current canvas pixel dimensions. MDG MUST remain available before/after compilation failure while the page is active; the editor MUST export its latest text. STL/PNG MUST remain disabled until a successful compile and after compile failure, and use only compiled view data. Downloads MUST use fixed safe names model.mdg/model.stl/model.png, correct content MIME, temporary object URLs and a DOM download link. URLs/links MUST be released after use or teardown. Duplicate concurrent PNG exports MUST be prevented; failed exports MUST produce nonfatal readable feedback and permit retry. After pagehide or recompilation, late async export results MUST NOT start downloads or mutate new state. Teardown MUST abort listeners, unsubscribe progress, disable actions, close the panel and release pending download timers/URLs without duplicate disposal. No export automatically publishes or sends data externally.
- **PLG-R012** (MUST) Viewer control icons MUST be small original SVG drawings authored for this plugin using basic geometric primitives, rather than copied or adapted third-party icon-pack artwork. Only the used drawings MUST be bundled, with their origin recorded in the plugin. Icons MUST use consistent 24-unit viewBoxes and currentColor, require no external requests and be hidden from assistive technology. Distributable viewer HTML MUST contain no Lucide/Feather artwork or icon-pack license/attribution block; removing notices while retaining that third-party artwork MUST NOT be used to satisfy this requirement. Once the original drawings replace all vendored icons, obsolete icon-pack assets and notices MUST be removed from the distributable plugin. Default package checks MUST validate standalone syntax, resolvable local icon references, the original icon inventory and absence of obsolete icon-pack artwork/notices; provenance MUST also receive independent review. Browser checks MUST preserve observable controls/export behavior on WebGPU and WebGL2 plus touch/keyboard/hover behavior. This amendment removes only the third-party icon dependency and its embedded notices; it does not remove any other dependency license obligations or select a license for the plugin.

- **PLG-R013** (MUST) Both viewers MUST put Play/Pause and a labeled native seek range in a bottom viewport overlay, outside the action panel. It MUST follow hover/focus/touch/reduced-motion reveal rules without intercepting canvas input in empty overlay space. Static/failed scenes MUST disable playback/seeking. Optional finite positive viewer-options duration (seconds, matching DSL duration) initializes the seek range for paused animations; public onProgress totals MUST override it once available. Without duration metadata, seeking MUST stay disabled until a positive total is observed. Input MUST seek proportionally within [0,duration] and preserve playback/paused state before the endpoint, including keyboard range input; seeking to duration MUST pause and restore Play. Progress MUST update range/time labels, completion MUST restore Play, recompilation MUST reset progress and teardown MUST disable/unsubscribe controls. The menu retains camera and export actions (SPEC-0004 removes Restart).

- **PLG-R019** (MUST) The compact template MUST render declared MDG parameters as a bounded, scrollable overlay inside the existing controls, absent for models without parameters. Follow PLG-R009 hover, focus and input isolation rules with tap access on touch. Label native controls for int, float, bool and enum using text, respect bounds and show slider values. Changes MUST recompile the unchanged source with merged overrides, preserve camera, playback time and play state for valid edits, invalidate stale exports, and carry overrides through renderer changes. Report rejected edits and restore prior values. Disable interaction after teardown.
- **PLG-R020** (MUST) Compact controls, native inputs and diagnostics MUST follow light/dark host theme and updates when available, otherwise follow the browser color scheme. Do not require a host API or change the rendered model.

## Grammar and Interface

Reuse public ModelerView play, pause, seek, resetCamera, onProgress, exportSTL,
exportPNG, dispose. No new DSL. viewer-options optionally adds animation:true
when MDG has a finite positive duration and manual playback is desired.

## Semantics

The editor retains Compile/source and its existing Reset camera button; both
reset paths share behavior. Export errors use a dedicated status inside the
controls and do not dispose a valid renderer. Changing editor text alone leaves
the last compiled pose available for STL/PNG, labeled as the compiled pose;
compiling invalid text disables pose exports. MDG always uses current text.
Actions are owned by the page and disabled after teardown. Async exports carry
a compile-generation token so old results cannot download after recompile.

## IR Mapping

No IR changes; outputs are local DOM controls and downloaded files.

## Errors and Edge Cases

Missing library still allows source download. Missing duration with mistakenly
enabled animation yields the existing play error as nonfatal feedback. Existing
autoplay configuration errors retain initialization/compile diagnostics. Export
errors do not hide the source or break controls. Host download permissions remain
a client concern; local browser evidence is not a new claim of client export tests.

## Acceptance Criteria

Given either completed viewer template, all seven used control icons resolve to
original local SVG symbols; no Lucide/Feather geometry, vendored icon SVGs or
icon-pack notice remains in the distributable package. A provenance record
identifies the drawings as original plugin assets. Play/Pause continues to
switch symbols correctly, all controls retain their accessible names, and
existing hover/focus/touch/export/backend checks pass. Provenance review verifies
that the migration replaces drawings rather than merely deleting notices.

Given a resting mouse outside a viewport, no controls are painted or intercept
pointer events. Hover or keyboard focus reveals them. An opened panel remains
visible after mouse leave; Escape closes it and restores trigger focus. On touch,
a visible trigger opens/closes the panel. At narrow/short dimensions, actions
remain reachable without overflowing the viewport.
Given animation:true/autoplay:false, no playback starts until Play. Pause and
seeking change time through the API; completion shows Play again. Static or
invalid compilations disable animation/pose exports while source download works.
Downloaded MDG equals source, STL is nonempty binary geometry and PNG decodes
with requested dimensions. Rejected/late exports produce no unhandled errors,
no wrong-generation download, and release owned resources. Existing regressions pass.

## Test Plan

| Requirement | Tasks and evidence |
| --- | --- |
| PLG-R019, PLG-R020 | test/controls.browser.test.mjs — controls, playback, input isolation, rejection, touch, theme and cleanup. test/selection.browser.test.mjs — overrides across renderer changes. |
| PLG-R013 | Extend controls browser tests on both backends/templates: overlay independence, range input/keyboard, paused/playing seek, progress, static/teardown, existing hover/touch/isolation checks. |
| PLG-R009 | Add disclosure/CSS/listeners to both templates; test/controls.browser.test.mjs tests hover/focus/Escape/outside/touch, sizing, reduced motion and canvas event isolation. |
| PLG-R010 | Track compile/playback UI via explicit metadata and progress subscription; browser suite injects deterministic scheduler for play/pause/restart/completion/recompile/error checks on both backends. |
| PLG-R011 | Add export/download lifecycle with generation/teardown guards; browser suite reads downloaded bytes and tests rejection, duplicate clicks, late completion and URL cleanup. |
| PLG-R012 | Author seven original geometric SVGs and record provenance; replace both sprites, then remove obsolete vendor assets/notices and update skill/README guidance. Amend test/controls.test.mjs to verify inventory, local references, original asset consistency, absence of obsolete assets/notices and single-file syntax; retain tagged controls/browser behavior checks. Independent artwork provenance and conformance review required. |

## Parity Notes

No engine or legacy changes. Refines SPEC-0001 PLG-R004's formerly chrome-free
compact display to permit interaction-revealed controls, and SPEC-0002's former
no-new-controls non-goal. Existing behavior and evidence remain required.

## Open Questions

None blocking implementation. Desktop embedded rendering is owner verified;
new export controls require their own eventual client check after local validation.

## Changelog

- 2026-12-11 — Approved under ADR-0009 after authoring/spec checklist self-review: owner authorized the proposed Modeler actions, inline SVGs and hover/focus/touch disclosure. Stable local IDs map to observable browser evidence; lifecycle/export ownership explicit. Optional animation metadata avoids guessing DSL duration from text while preserving existing defaults. Independent review precedes implementation.

- 2026-12-11 — Independent spec review approved without blockers. Clarified implementation/test emphasis: source download survives actual library-load failure; MDG text/plain;charset=utf-8, STL model/stl and PNG image/png; compact old no-button checks now assert no editor and a concealed disclosure under the approved display refinement.

- 2026-12-11 — Implemented after tagged package check failed on missing icon resources (/tmp/modeler-controls-red.log). Both templates include the disclosure, seven used vendored SVGs/notices, explicit paused-animation metadata, public playback/camera actions and generation-guarded exports. Nine tagged package checks and skill validation pass. Full browser suite 12 passed, 0 skipped (/tmp/modeler-controls-browser-full.log); controls checks validate real download contents, hover/keyboard/touch, both backends, playback/errors/late resources. Independent conformance/skill review PASS after fixing focused PNG-button disabling closing its panel and routing legacy reset errors through the same safe dispatcher; dedicated rejection checks retained. Desktop/rest/touch screenshots inspected at /tmp/modeler-controls-{desktop,rest,touch}.png. Workspace check is completing.

- 2026-12-11 — Verified: completed the interrupted workspace check after resuming; full modeler-v2 npm run check passes (1033 tests passed, 17 existing skips, production/declaration/package build successful). Plugin package checks and skill validation pass. The complete 12-test browser run and independent conformance review passed before interruption with no subsequent runtime changes. Temporary browser logs/screenshots from that run may not survive executor restarts; results and reproduction commands are recorded here and in README. No library source edits or npm publication.

- 2026-12-11 — PLG-R013 approved under ADR-0009 after self-review: owner requests YouTube-inspired hover playback overlay and seek slider. Explicit optional duration metadata enables seeking before first playback tick without parsing DSL or changing library API; public progress remains authoritative. Independent review precedes implementation.

- 2026-12-11 — Independent review approved the API approach; clarified seek-to-end pauses playback and corrected test table formatting.

- 2026-12-11 — PLG-R013 Implemented and Verified after independent conformance PASS, package/skill validation and 12 passing browser tests with zero skips. Tests cover keyboard/paused/playing/end seek, authoritative duration correction, initial missing total, teardown, input isolation and prior exports/rendering. Bottom overlay screenshot /tmp/modeler-slider.png inspected. Library validation stages pass: typecheck/lint/spec/traceability, 1033 tests passed with 17 existing skips; aggregate process terminated with signal 15 after UMD build, so npm run build was rerun separately and completed successfully (including declarations/package preparation). Evidence /tmp/modeler-slider-{browser,library,build,package}.log. No engine/API/dependency changes.

- 2026-12-11 — Owner explicitly requests removing Restart animation from menu during SPEC-0004 work; playback bar seek-to-zero plus Play retains the operation. Tests exercise that path instead.

- 2026-12-11 — PLG-R012 conformance repair planned: package checks reproduce missing complete upstream notices in both standalone templates. Restore the unchanged bundled LICENSE text inside inert text/plain script elements so exported/generated HTML retains attribution. Existing approved requirement and assertions remain unchanged; no controls, shaders or dependency changes.

- 2026-12-11 — Independent spec review PASS before repair implementation; no blockers or new requirement IDs.

- 2026-12-11 — Repairs Verified: npm run check passes all three package test files; full browser suite passes all 14 tests with zero skips (/tmp/modeler-publication-check-browser.log). Independent conformance review PASS and independently repeated package check. Both viewer diffs contain only the inert license block; no engine changes or public submission. Supersedes earlier open local-check failure notes.

- 2026-12-11 — Original-icon amendment In review at owner request to reduce repeated HTML attribution overhead. PLG-R012 replaces the Lucide-specific mandate with original geometric SVGs; removal of notices is conditional on replacing/removing all corresponding third-party artwork. Requirement ID and accessibility/no-network/behavior guarantees retained. Existing templates and license-presence tests deliberately remain unchanged for this specification-only task; implementation and new conformance evidence are pending. Earlier Verified entries describe the prior revision.

- 2026-12-11 — Original-icon amendment Approved under ADR-0009 after authoring checklist self-review and independent spec review PASS. The migration is bounded and testable, preserves control behavior/accessibility and requires replacement artwork rather than removal of required notices. npm run check and git diff --check pass against the unchanged current implementation; these checks do not establish conformance to the pending original-icon amendment. Browser verification is deferred until implementation.

- 2026-12-11 — Owner-authorized latest-tag amendment in SPEC-0001 replaces the active CDN pin wording here with CDN selectors. Controls/accessibility/lifecycle requirements remain unchanged.

- 2026-12-16 — Approved PLG-R019 and PLG-R020 after self-review. The screenshot shows a generated full-width parameter row outside the preview. Use Modeler metadata and existing interaction rules so generated controls stay within the canvas bounds in either compact layout. Source editor behavior is unchanged.

- 2026-12-16 — PLG-R019 and PLG-R020 verified locally in the 17-test browser suite with software Chromium, including live edits, rollback, touch, theme changes and renderer switching. Host theme signals were simulated. The separate icon amendment remains pending.
