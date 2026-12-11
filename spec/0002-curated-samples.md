---
id: SPEC-0002
title: Curated modeling samples and playback
status: Verified
created: 2026-12-11
updated: 2026-12-11
---

# Curated modeling samples and playback

## Summary

Bundle seven self-contained MDG samples and guide model generation toward reusable
profiles, LINETO paths and hierarchical rule calls. Add explicit opt-in playback
without changing the library dependency or renderer selection.

## Motivation

The existing two sphere examples do not teach substantial procedural modeling.
The owner selected Aurora, jellyfish, mushroom colony, tendrils and solar system;
a small ring introduces their profile/path construction techniques.

## Goals and Non-goals

Provide a focused offline sample catalog, modeling recipes, DRY guidance and
playback for animated output. No library, webapp or legacy edits, general DSL
parser in the viewer, automatic looping or publication. SPEC-0003 subsequently
adds the owner-requested animation controls.

## Terminology

A profile defines a cross-section; a path connects frames with MOVETO/LINETO.
Hierarchical rules are calls between named component/assembly rules. DRY means
reusing meaningful geometry and assemblies, while retaining independent motion.

## Requirements

- **PLG-R006** (MUST) The distributable skill MUST include exactly seven standalone MDG sample assets: ring, mushroom-colony, jellyfish-medusa, tendrils, solar-system, aurora-humanoid and spring. The original six are copied from the current webapp samples; spring is the authored example defined by PLG-R015. All MUST have no runtime external resource dependencies. A linked local catalog MUST describe each sample's intended use, useful rules/techniques, relative complexity, and animation duration when applicable. It MUST identify mushroom colony as the general assembly reference, Aurora as an advanced articulation reference, tendrils as bounded recursion, and solar system as hierarchy/animation with isosurface bodies. It MUST instruct readers to select only relevant samples. Thumbnail sidecars MUST NOT be bundled. All samples MUST compile, produce geometry and render against the library fixture behind the @latest test routes on both supported backends; animated samples MUST also accept deterministic nonzero seek.
- **PLG-R007** (MUST) The skill and language reference MUST guide generation toward reusable profile/path/assembly rules, LINETO-based sweeps for suitable geometry, shared component geometry, bounded repetition/recursion, and a final duplication review. VERTEX remains appropriate in profiles and special mesh helpers. Distinct motion rules MUST remain possible; abstraction MUST favor readable semantic parts. The language reference MUST include standalone compiling recipes for straight extrusion, curved sweep, repeated assembly and a parent/child hierarchy. Existing sphere examples MAY remain as smoke tests, with routing to the catalog for substantial models.
- **PLG-R008** (MUST) Both HTML templates MUST expose safe JSON viewer-options metadata with boolean autoplay defaulting to false. After a successful compile, autoplay strictly equal to true MUST call view.play(); false MUST retain the initial pose. A failed compile MUST NOT start playback. Recompilation MUST stop prior playback before compiling, and pagehide MUST dispose/cancel active playback through the view without resuming initialization. Documentation MUST explain setting autoplay true only for models with a finite positive duration and retaining false for static output, that playback runs once for the DSL duration, and how to preserve viewer implementation/options during subsequent model edits. Missing/invalid animation with autoplay requested MUST remain a visible error, without backend switching. Existing CDN selectors, fallback, source encoding and compact UI behavior remain unchanged.

- **PLG-R015** (MUST) The skill MUST bundle a small static spring.mdg demonstrating synchronized `* TURN : RISE`, a reusable ROUND profile and ALINETO, with 48 turn frames of 15 degrees and scoped UP frames supplying constant .06 rise. Guidance MUST explain iteration, matching-index attachment (not Cartesian products), source-order transform composition, additive path displacements, the scope-sensitive UP helper, and that this static construction requires no duration/autoplay. The catalog/skill MUST route track-composition requests to this focused reference/sample. The example MUST compile/render on both supported backends and have 2.88 units of axial span within .001 units, detecting accidental cumulative rise.

## Grammar and Interface

No new engine grammar. Use existing MOVETO, LINETO(PROFILE), VERTEX, CLOSE, CAP,
bounded repeat, rule calls and animation tracks. viewer-options is application/json
with {"autoplay":false}; generated animated output changes it to true. Use the
existing public pause(), play(), seek(), onProgress() and dispose() API.

## Semantics

Catalog sources are static vendored copies, deliberately refreshed and revalidated
with dependency upgrades. Viewer options are explicit metadata, not DSL text
matching. The model remains safely JSON encoded. Static templates retain their
current presentation. Playback stops at duration; this task adds no loop.

## IR Mapping

No IR changes. Outputs are plugin assets, references, metadata and rendered frames.

## Errors and Edge Cases

Invalid MDG retains visible diagnostics and never starts playback. A static model
with autoplay mistakenly enabled yields the existing public API error as text.
Viewer teardown uses existing idempotent cleanup and the engine's dispose contract.

## Acceptance Criteria

Given a natural-form assembly request, the catalog points to mushroom colony and
relevant path/profile examples. Given articulated character work, it points to
Aurora. Every catalog link resolves inside the package and each sample renders.
Given a static default viewer, no play call occurs. Given a valid animated model
and autoplay true, successful compilation starts playback; an invalid compile
never does. Given pagehide during playback, no scheduled frames remain active.
Given editor recompile, old playback stops and only successful new compilation
starts it again. Generated recipes compile and produce nonempty geometry.

## Test Plan

| Requirement | Tasks and evidence |
| --- | --- |
| PLG-R015 | test/samples.test.mjs validates seventh asset/catalog closure; test/samples.browser.test.mjs validates compile, rendering and spring axial span on both backends; independent guidance review |
| PLG-R006 | Copy six MDG assets; write catalog with focused routing and provenance; test/samples.test.mjs checks package-local catalog/sample closure; test/samples.browser.test.mjs compiles/renders each with both backends and repeatable seeks for timed models. |
| PLG-R007 | Update skill/language/examples with modeling guidance and four recipes; independent skill review; samples browser suite compiles/renders each recipe. |
| PLG-R008 | Add explicit JSON option and compile/play/pause integration; package checks parse metadata; samples browser suite tests static/animated output and autoplay requested without a positive duration, editor recompile, cleanup and backend preservation with deterministic scheduler; existing browser regressions remain. |

## Parity Notes

No legacy changes. The tendrils source is the current webapp adaptation, not a
migration of the read-only legacy project.

## Open Questions

None blocking implementation. The owner confirmed embedded SPA rendering in
ChatGPT desktop on 2026-12-11; preview compatibility is verified for that tested
setup. This is separate manual evidence from local software browser checks.

## Changelog

- 2026-12-11 — Approved under ADR-0009 after authoring/spec checklist self-review: owner authorized the proposed six-sample catalog, DRY/profile/path recipes and playback guidance. Explicit opt-in metadata avoids embedding a partial DSL parser or attempting playback for static models. Stable local IDs and behavioral verification mapped above. Independent review precedes implementation.

- 2026-12-11 — Independent spec reviewer approved with no blockers; clarified strict boolean opt-in and missing-duration playback error coverage. Package tests first fail on missing catalog/recipes/options (/tmp/modeler-samples-red.log).

- 2026-12-11 — Implemented: vendored six byte-identical MDG copies with local catalog/provenance, four complete language recipes, focused DRY/profile/path guidance, and strict opt-in JSON autoplay in both templates. Package checks 8 passed and skill validation valid. Browser suite 6 passed, 0 skipped: all six models/four recipes compile and render on both software backends, animated seeks repeat byte-identical STL, and 24 deterministic playback scenarios cover opt-in/static/errors/recompile/duration/cleanup. Existing renderer fallback and viewer regressions pass. Independent conformance/skill review PASS, including three realistic sample-routing exercises. Full workspace check is completing.

- 2026-12-11 — Verified after all required checks completed: plugin package checks, skill validation, independent conformance/skill review, and browser suite pass. Full modeler-v2 npm run check also passes (1033 tests passed, 17 existing skips; typecheck, lint, spec/traceability and build successful), with a clean library tree. Evidence: /tmp/modeler-samples-package.log, /tmp/modeler-samples-browser.log and /tmp/modeler-samples-library-check.log. No remote writes or publication; installed-client/native-GPU/live-CDN behavior remains unverified.

- 2026-12-11 — Record owner-confirmed ChatGPT desktop embedded rendering as verified, consistent with the PLG-R003 evidence amendment. Earlier changelog entries describe evidence available at their time; they do not make current desktop preview compatibility unresolved. No runtime or sample changes.

- 2026-12-11 — SPEC-0003 refines the former no-new-animation-controls non-goal and adds optional explicit animation metadata for paused previews; existing autoplay/default/failed-compile guarantees remain required.

- 2026-12-11 — PLG-R006 seven-sample amendment and PLG-R015 approved under ADR-0009 after self-review: owner authorized bundling the demonstrated spring. Add authored static track-composition sample alongside the six unchanged vendored examples, with scoped rise guidance and geometry regression; no library/webapp/legacy changes. Independent review precedes implementation.

- 2026-12-11 — PLG-R015 and seven-sample amendment Verified after independent spec/conformance/skill review PASS, package checks and valid skill validation. Tagged catalog check first failed without spring. Sample browser integration passes all seven models/four recipes on both software backends, including axial span 2.88±.001. A warm-color SCENE wrapper fixes standalone visibility caught by the nonblank capture assertion. Evidence /tmp/modeler-spring-{red,browser,package}.log. Existing library/templates are unchanged at their validated revisions; no publication or dependency change.

- 2026-12-11 — Latest-tag CDN amendment Approved under ADR-0009 after self-review and explicit owner authorization: use @latest for UMD core and ESM renderer together; future package releases may change existing generated viewers. Preserve startup/fallback, geometry and lifecycle coverage. Browser fixtures remain explicit and version-checked independently of mutable CDN aliases. Historical pinned-version evidence is retained. Plan: update active URLs/docs and tagged checks before template edits, then run package and browser suites; no engine changes or new requirement IDs.

- 2026-12-11 — Independent latest-tag spec and implementation conformance reviews PASS. npm run check passes; both live @latest endpoints returned HTTP200 application/javascript and CDN metadata/live UMD VERSION resolve to 0.1.1. Local fixture VERSION also0.1.1. Browser aggregate /tmp/modeler-latest-browser.log passed13 of14; sample test failed on a newly introduced callback-scope ReferenceError, corrected by explicitly passing fixtureVersion from the harness. Targeted sample suite rerun pending; no browser assertion removed. Other source changes after aggregate are documentation/comment cleanup and fixture-version prerelease/build parsing.

- 2026-12-11 — Latest-tag amendment Verified: corrected targeted samples suite passes2/2 with zero skips (/tmp/modeler-latest-samples-browser.log), covering all seven models/four recipes on both backends plus deterministic seeking/playback. Together with the13 passing aggregate cases, all14 browser cases have passing evidence across these runs; the initial aggregate itself remains13/14. Final package/diff checks pass; independent conformance review approves the fixture-version scope fix. No engine changes, dependency publication or installed-client verification claims.
