---
id: SPEC-0001
title: Modeler plugin scaffold
status: Verified
created: 2026-12-10
updated: 2026-12-16
---

# Modeler plugin scaffold

## Summary

An independent skills-only plugin starter in modeler-plugin/. This repository
owns its packaging and viewer; modeler-v2/spec remains authoritative for engine
behavior. PLG is the local plugin requirement area; IDs are stable.

## Motivation

Package Modeler knowledge and a reusable browser viewer independently of engine
and playground releases.

## Goals and Non-goals

Provide a portable manifest, focused skill/references, working editable viewer,
and local verification. Public submission, remote repository creation, plugin
installation, a marketplace, MCP and immutable hosting are outside scope.

## Terminology

The latest-tag bundle endpoint is
https://cdn.jsdelivr.net/npm/@longknot/modeler@latest/dist/modeler.umd.js.
The viewers retain the classic-script Modeler core and try the same-selector
ESM render.js factory for WebGPU raster before falling back to WebGL2.

## Requirements

- **PLG-R001** (MUST) The package MUST contain a portable v1 plugin.json and a discoverable skills/modeler/SKILL.md with local references and viewer assets; it MUST have no MCP dependency or paths outside the package. The plugin.json and package.json versions MUST match. The manifest MUST include OpenAI listing metadata under extensions.com.openai.interface: displayName Modeler, developerName Mattias Andersson, category Creativity, a nonempty shortDescription of at most 30 characters, a nonempty longDescription of at most 4,000 characters, and three unique starter prompts of at most 128 characters each. Listing metadata MUST describe existing capabilities without claiming marketplace approval. The logo and composerIcon fields MUST both reference ./assets/icon.svg: a self-contained square SVG with explicit 512-by-512 dimensions and viewBox, preserving the owner-selected modeler-docs cube artwork by uniform scaling. The icon and its provenance MUST be bundled inside the plugin; release ZIP instructions MUST include assets/. Package checks MUST verify both references resolve inside the package and validate the square dimensions.
- **PLG-R002** (MUST) The editable viewer MUST load the latest-tag UMD URL, compile editable MDG with Modeler.createModeler, display compiler or load errors as text, render its initial isolated example, support orbit controls and container resizing, and detach/dispose on pagehide. Source embedded in the viewer MUST be JSON with less-than characters escaped so model text cannot terminate a script element.
- **PLG-R003** (MUST) Documentation and skill instructions MUST use the latest-tag CDN endpoints and explain that @latest/branch URLs are mutable, preserve editable model source during revisions, provide the playground fallback, and report client compatibility from recorded evidence: the owner confirmed embedded SPA rendering in ChatGPT desktop on 2026-12-11. That tested preview compatibility MUST be treated as verified, not an outstanding blocker. Installation/public release status MUST remain separate from this rendering confirmation; local browser tests alone MUST NOT imply client verification. Local checks MUST run without a sibling checkout; real-browser integration MAY use separately supplied Playwright and library paths. The repository MUST include a README-linked PRIVACY.md identifying the publisher and scope, browser-local processing and exports, external library/CDN requests, host-platform processing, retention and user controls. Claims MUST distinguish plugin behavior from host and third-party policies; unknown contact details and publication URLs MUST NOT be invented. A public privacyPolicyURL MUST only be set after the policy location is known. The repository MUST also include a README-linked TERMS.md covering publisher/scope, permitted use, input/output rights, software-license separation, output validation, third-party services, qualified warranty/liability terms preserving mandatory rights, support and changes. The manifest MUST point termsOfServiceURL to its intended public repository location without claiming verified publication.

- **PLG-R004** (MUST) The skill MUST default to a compact single-file embedded SPA using assets/embedded-viewer.html, while retaining assets/viewer.html for requests needing an editor. The embedded template MUST use a responsive full-width container with a default fixed CSS height of 480px independent of the iframe/document viewport height, and an absolutely positioned canvas filling that container. Root html/body styles MUST NOT impose viewport-relative heights. It MUST measure and observe the container rather than the canvas, and skip view.resize calls when the current view, positive CSS width/height and effective DPR are unchanged. Window resize events MUST also check DPR changes; observer/listeners MUST be removed on teardown. Backend switching MUST measure the same container and invalidate the resize cache for the new view. Inline height customization MUST use a deliberate CSS length independent of iframe height. PLG-R018 defines a separate, explicit pane layout. The embedded template MUST use the latest-tag classic-script bundle, safely embed JSON MDG, compile an isolated bounded model with studio lighting, and provide orbit/right-drag pan/zoom. It MUST resize to positive CSS dimensions with raster DPR capped at2 (SPEC-0004 uses native DPR for ray tracing), show compiler/load failures as visible text with a playground fallback, and detach/disconnect/dispose exactly once for each acquired resource on pagehide or initialization failure, including when loading finishes after pagehide. Successful rendering MUST show no editor/error panel; SPEC-0003 permits controls revealed on interaction and a persistent touch trigger, without an always-expanded toolbar. Local tests MUST exercise both templates, source escaping, compact sizing, rendering, controls, errors and cleanup under a representative CSP allowing jsDelivr scripts but excluding the custom hosting domain. This is local browser evidence, not proof of installed ChatGPT compatibility.

- **PLG-R005** (MUST) Automatic startup in both viewers MUST prefer WebGPU raster (explicit selection follows SPEC-0004): if navigator.gpu exists, dynamically import the same @latest CDN selector's dist/render.js and await createWebGPUBackend on an isolated candidate canvas, then inject that backend into Modeler.createModeler. Absent WebGPU, module-load rejection, backend initialization rejection, view-construction failure, or a 10-second initialization timeout MUST select the default WebGL2 view on a canvas never bound to WebGPU. A successful GPU canvas is adopted before sizing/controls. Acquired backend/view resources MUST be disposed exactly once if creation is abandoned or finishes after pagehide/timeout; pagehide MUST prevent further initialization/controls. Both-backend failure MUST retain visible error/fallback behavior. Model compile/validation failures and device loss after startup MUST NOT trigger backend switching. Skill/API docs MUST preserve this startup policy during generated model edits.

- **PLG-R014** (MUST) Both viewer templates MUST attach orbit controls with invertY:true to match the webapp's vertical drag preference. Rightward/downward primary-pointer drags MUST deliver positive horizontal and negative vertical orbit deltas; the option MUST NOT alter right-drag pan or wheel zoom. Skill/API guidance MUST preserve this option on generated model revisions. No backend-dependent or browser-specific axis correction is added.

- **PLG-R018** (MUST) The skill MUST prefer a real inline preview when available and use the same compact template with `viewer-options.layout` set to `"pane"` for a separate HTML file link, including when both outputs are requested. The host chooses presentation. Only explicit pane mode MUST fill the available viewport in both dimensions, including on resize inside a fixed-size iframe. Missing or unknown layout MUST retain PLG-R004 inline sizing. Neither layout may guess from frame dimensions or nesting. Both MUST share the container observer, DPR limits, resize deduplication and cleanup.

## Grammar and Interface

Reuse createWebGPUBackend(canvas) from the latest-tag ESM render entrypoint,
createModeler({backend}) for WebGPU, createModeler({element: canvas}) for WebGL2, compile(source), resize(width,height,dpr),
resetCamera(), dispose(), and attachOrbitControls(view,canvas) returning a detach
function. No new engine API or DSL behavior. Both core and renderer URLs use @latest;
this mutable tag follows npm releases and is not an immutable version guarantee.
Existing generated HTML may load newer code on a later visit. Local browser
checks use a matching external dist fixture and assert its exported version;
they do not establish compatibility with all future releases or CDN propagation.

## Semantics

The initial example is bounded and deterministic. The editable template retains source
in a textarea; compile replaces the accepted scene through the public API.
Both templates use the @latest CDN selector. The skill replaces only the
model-source payload and viewer-options metadata for playback and layout, preserves
the viewer implementation during revisions, and selects the
editable variant when requested. Preview support
is host dependent; source and the playground link remain the fallback.

## IR Mapping

No IR changes. Outputs are package files and the viewer's canvas/status/source.

## Errors and Edge Cases

Missing bundle or incompatible global produces a readable error and retains
source/fallback access. Invalid MDG displays diagnostic codes/messages. Resize
uses positive dimensions. Cleanup is idempotent, including after load failure.

## Acceptance Criteria

Given a usable WebGPU adapter and render module, when either template starts,
then it renders through WebGPU. Given no API or an initialization/module failure
or timeout, then it renders through WebGL2 on an untouched canvas. Given pagehide
during GPU initialization, then late resources are disposed and no view starts.
Given both backends fail, then visible errors/source fallback remain available.

Given a generated compact SPA, when its model renders successfully, then the
canvas fills its responsive-width, default 480px-high container with no editor/error panel, controls following
SPEC-0003, and raster DPR is at
most2; ray tracing follows SPEC-0004 native sizing. When library loading or compilation fails, then visible text and the
playground fallback appear. When pagehide occurs before or after loading, then
acquired resources are cleaned exactly once and initialization does not resume.
Given an auto-sizing parent that repeatedly sets iframe height to measured content height plus a 10px gutter, the compiled compact viewer MUST remain 480px tall, keep its drawing buffer stable at the effective DPR and settle resize calls. Parent height-only changes and repeated unchanged resize events MUST NOT trigger view.resize or camera reset/orbit/zoom. Real width changes and DPR changes MUST resize correctly; observer/cache behavior MUST remain valid after backend changes and teardown.
The representative CSP includes unsafe-inline and allows jsDelivr script URLs.

Given the scaffold, when local checks run without sibling projects, then the
manifest, skill resource paths and template syntax/source encoding pass.
Given a built UMD and a software browser, when the viewer loads, then its example
compiles and produces visible geometry; invalid input reports a diagnostic;
orbit/resize and repeated cleanup work; a failed script load shows a fallback.

## Test Plan

| Requirement | Evidence |
| --- | --- |
| PLG-R018 | test/resize.browser.test.mjs — pane resizing inside a frame, inline gutter and DPR regression. test/scaffold.test.mjs — skill delivery instructions. |
| PLG-R014 | test/controls.browser.test.mjs — real downward/rightward mouse drag checks signed public orbit deltas on both templates/backends; retained pan/zoom regressions; independent skill review |
| PLG-R005 | test/scaffold.test.mjs — template syntax and matching core/render selector checks; test/backend.test.mjs — real software WebGPU/GL rendering and absence/rejection/module-failure/context-lock/late/timeout/both-failure cases for both templates |
| PLG-R001 | test/scaffold.test.mjs — manifest and all skill-local links |
| PLG-R002 | test/scaffold.test.mjs — template script syntax and JSON source; test/viewer.test.mjs — optional real UMD/browser lifecycle, geometry, malformed source and load failure |
| PLG-R004 | test/scaffold.test.mjs — compact asset syntax/latest-tag dependency; test/viewer.test.mjs — fixed-height studio model and content-autosizing/gutter regression, capped DPR, controls, diagnostics/load failure, encoded source and exactly-once/late cleanup under representative CSP |
| PLG-R003 | test/scaffold.test.mjs — documented release/fallback boundaries and standalone package check; independent skill review |

## Parity Notes

No legacy edits or engine changes. The viewer uses the v2 API.

## Open Questions

Release license and branding remain owner decisions before public plugin
distribution. Initial listing copy is approved by the owner; public submission
and publisher identity verification remain separate release steps. The mutable @latest npm/CDN selector is now selected.

## Changelog

- 2026-12-10 — Approved under ADR-0009 after authoring/spec checklist self-review: observable package/runtime requirements, bounded example, explicit errors and local test plan. Separate repository requested by owner; no engine changes. Independent review precedes implementation.

- 2026-12-10 — Independent spec-reviewer approved with no blockers. Include load-before-pagehide cleanup coverage so asynchronous loading cannot recreate a disposed view.

- 2026-12-10 — Implemented after tagged package checks failed on missing files. Added portable manifest, focused skill/resources, editable UMD viewer and separate browser tests. Local package checks and skill-creator validation pass.
- 2026-12-10 — Verified after independent conformance PASS. Software Chromium compiles/renders the initial model and both reference examples, reports malformed-source diagnostics, exercises orbit/right-drag pan/resize, verifies exactly-once detach/disposal, prevents initialization after pagehide, preserves encoded source as data and retains fallback on network failure. Review corrected pan hints to match the actual API. No engine/library changes; actual installed ChatGPT preview, public submission and immutable hosting remain unverified.

- 2026-12-10 — Embedded-SPA amendment approved under ADR-0009 after authoring self-review: owner supplied a full-canvas sample and asked for plugin adaptation. PLG-R004 defines default compact rendering with the existing editor retained, exact0.1.1 CDN dependency, safe model insertion, errors and lifecycle checks; existing editable requirements remain. Independent review precedes implementation.

- 2026-12-10 — Independent spec-reviewer approved without blockers; clarified per-acquired-resource cleanup and explicit compact sizing/error/DPR acceptance criteria.

- 2026-12-10 — Embedded-SPA amendment Implemented then Verified after independent conformance/skill-design PASS. Default compact template derives its bounded studio-lit model from the owner sample; editor remains opt-in. Both templates pin jsDelivr npm0.1.1 and browser tests assert runtime VERSION matches. Package4pass, skill-creator validation valid, and browser2pass0skip under representative CDN CSP. Compact tests verify real geometry, full viewport at640/390/667, DPR3 capped2, orbit/pan/zoom, errors/JSON escaping, observer disconnection, exactly-once disposal and late loading. Screenshot /tmp/modeler-embedded-viewer.png inspected. No user sample, library, installation or publishing changes; actual installed-client preview remains unverified.

- 2026-12-11 — WebGPU-first startup amendment approved under ADR-0009 after authoring self-review: use the existing0.1.1 ESM render factory, preserve UMD core/pins, isolate candidate canvases, bound initialization and clean late resources. Fallback covers startup failures; compile errors and later device loss retain engine semantics. Independent review precedes implementation.

- 2026-12-11 — Independent spec-reviewer approved without blockers. The 10-second budget begins after UMD loading and covers the complete module-import/backend/view startup attempt. Backend ownership transfers to the successful view; cleanup releases through exactly one owner.

- 2026-12-11 — WebGPU-first amendment Implemented then Verified after independent conformance/skill review PASS. Both templates inject the pinned ESM raster backend and fall back on isolated canvases, with a 10-second startup budget and late-resource disposal. Tagged package checks: 5 passed; skill-creator validation: valid; software browser integration: 4 passed, 0 skipped, including 11 backend scenarios per template. Existing geometry, diagnostics, controls, resizing, escaping and lifecycle checks remain. Full modeler-v2 check passes (1033 tests passed, 17 existing skips, build successful). No engine change or npm publication required; installed ChatGPT and native GPU compatibility remain unverified.

- 2026-12-11 — Cross-reference the explicit autoplay metadata refinement approved in SPEC-0002/PLG-R008 before implementation. Generated revisions may change source and this option while preserving viewer code; the existing rendering and cleanup contracts remain applicable.

- 2026-12-11 — PLG-R003 documentation amendment approved under ADR-0009 after self-review, based on the owner's explicit confirmation that embedded preview works in the intended ChatGPT desktop client. Replace the stale unverified-preview claim with dated owner-confirmed evidence in the skill, README, catalog and current handover. Preserve historical test boundaries and separate release status. Verification plan: existing tagged package checks, skill validation and independent documentation conformance review; runtime/templates unchanged.

- 2026-12-11 — Documentation amendment Verified after independent spec/conformance review PASS, passing package checks and valid skill-creator validation. Owner-confirmed desktop rendering is current evidence; historical uncertainty is explicitly superseded. No runtime/template changes or additional runtime verification claims.

- 2026-12-11 — PLG-R004 display refinement approved alongside SPEC-0003 before implementation: permit the owner-requested hover/focus/touch controls while retaining full canvas layout and error/source behavior.

- 2026-12-11 — PLG-R014 amendment approved under ADR-0009 after self-review: owner reports vertical orbit mismatch; webapp explicitly opts into invertY:true (main.ts) while plugin templates omit it. Apply the existing public preference, preserve API/defaults and verify actual signed pointer deltas. Independent review precedes implementation.

- 2026-12-11 — Independent spec review approved: verified existing controls-only vertical inversion contract and webapp preference; API example includes the explicit third argument. Tagged browser test reproduced the old positive vertical delta before correction (/tmp/modeler-orbit-red.log).

- 2026-12-11 — PLG-R014 Implemented and Verified: both template call sites and API/skill guidance use invertY:true. Real pointer direction regression first failed with positive vertical input, then full browser suite passed 12 tests/0 skips across templates/backends; pan/zoom and other viewer regressions retained. Package checks and skill validation pass. Library source/API/published version unchanged at its validated head. Evidence /tmp/modeler-orbit-{red,browser,package}.log.

- 2026-12-11 — Independent final conformance/skill review PASS, including inspection of all four signed drag cases and retained pan/zoom evidence; no blockers.

- 2026-12-11 — SPEC-0004 adds owner-requested ray tracing, native DPR in that mode, and explicit backend selection; existing WebGPU-first fallback applies to Automatic mode.

- 2026-12-11 — Clarify PLG-R005 applies to startup: its GPU timeout falls back to WebGL2. Menu Auto rejection probes WebGL2, while menu acquisition timeout retains the already working renderer under PLG-R017.

- 2026-12-11 — Listing metadata amendment approved under ADR-0009 after authoring self-review and owner authorization of the proposed copy. PLG-R001 adds bounded OpenAI interface metadata for existing capabilities; identity, skills-only architecture, dependency pins and publication status remain unchanged. Plan: extend the existing manifest check, add agreed metadata, run package checks. No new requirement IDs or engine changes.

- 2026-12-11 — Independent listing spec review PASS with no blockers before manifest implementation.

- 2026-12-11 — Listing metadata implemented and targeted PLG-R001 manifest/scaffold checks pass. Full package check: scaffold and samples pass; controls fails the pre-existing PLG-R012 embedded icon notice assertion in both unchanged HEAD templates. Listing verification is scoped to metadata; this does not assert a green full suite or publication.

- 2026-12-11 — Independent final metadata conformance review PASS; reviewer independently reran the five scaffold checks successfully. Full-check limitation above remains open.

- 2026-12-11 — Publisher identity amendment approved under ADR-0009 after self-review: the owner completed individual verification and selected Mattias Andersson. Update PLG-R001 and its existing exact-value assertion to that identity; retain all field bounds and other listing checks. Plan: align current documentation and tests, restore existing PLG-R012 icon notice conformance, and rerun npm run check. No new requirement IDs or engine changes.

- 2026-12-11 — Independent spec review PASS before repair implementation; no blockers or new requirement IDs.

- 2026-12-11 — Repairs Verified: npm run check passes all three package test files; full browser suite passes all 14 tests with zero skips (/tmp/modeler-publication-check-browser.log). Independent conformance review PASS and independently repeated package check. Both viewer diffs contain only the inert license block; no engine changes or public submission. Supersedes earlier open local-check failure notes.

- 2026-12-11 — Privacy documentation amendment Approved under ADR-0009 after authoring self-review and owner request. Extend PLG-R003 with a repository privacy document describing observed viewer behavior, hosting/CDN/AI-platform boundaries, retention and controls. Plan: audit templates, author policy, link from README, manually review factual scope and run package checks. No new requirement IDs, runtime behavior or public URL assumed.

- 2026-12-11 — Independent privacy-documentation spec review PASS. PRIVACY.md added with observed template/CDN/host boundaries and a README link. No git remote or confirmed privacy contact is configured; the document explicitly remains a repository draft pending contact, support-retention details and publication URL. No fabricated manifest URL or runtime changes. Manual conformance review and package checks follow.

- 2026-12-11 — Privacy documentation Verified for the repository-draft scope: npm run check passes all three files, README policy link resolves, diff checks pass, and independent factual conformance review PASS. Contact/support retention and public URL remain publication tasks; review is technical evidence, not legal sufficiency or directory eligibility. Browser tests were not repeated for prose-only changes.

- 2026-12-11 — Owner supplied the repository as privacy contact using github.org. Normalized the apparent hostname typo to github.com/longknot/modeler-plugin and documented GitHub public-inquiry visibility/retention. Neither supplied nor normalized URL could be verified by the web tool, so the policy remains a repository draft pending public accessibility checks and no privacyPolicyURL is claimed in the manifest. Earlier missing-contact notes are superseded by this owner-supplied contact.

- 2026-12-11 — Owner authorized configuring the intended repository privacy-policy URL. Approved under ADR-0009 after self-review: use the supplied repository and current main branch at https://github.com/longknot/modeler-plugin/blob/main/PRIVACY.md under extensions.com.openai.interface.privacyPolicyURL. This names the intended policy location, not proof it is published or publicly accessible; draft/accessibility caveats remain. Existing PLG-R001/003 apply; no runtime or new requirement IDs.

- 2026-12-11 — Terms-documentation amendment Approved under ADR-0009 after authoring self-review and owner authorization. Extend PLG-R003 with separate TERMS.md, README link and manifest termsOfServiceURL at the supplied repository/main path. Preserve software-license and user-content rights; avoid invented jurisdiction, arbitration, blanket rights waivers or publication claims. Plan: draft concise terms, independent scope/conformance review and npm run check; no new requirement IDs or runtime changes.

- 2026-12-11 — Independent terms-documentation spec review PASS before implementation. Added TERMS.md and README link, and configured intended main-branch termsOfServiceURL; public accessibility and publisher review remain release tasks. Existing licenses and mandatory rights remain separate; no runtime changes.

- 2026-12-11 — Terms documentation Verified for repository-draft scope: npm run check passes all three package files; README/manifest/local policy references resolve; git diff --check passes; independent final documentation conformance review PASS. No legal sufficiency, publication or marketplace eligibility is asserted. No browser tests repeated for prose/metadata-only changes.

- 2026-12-11 — Branding amendment Approved under ADR-0009 after authoring self-review and owner authorization. PLG-R001 adds the docs cube icon uniformly scaled from 32 to 512 units, both manifest branding references, provenance and assets-inclusive ZIP instructions. Align spec category with owner-selected Creativity already in manifest/tests. Plan: extend tagged manifest assertions, add asset/references, run package checks, validate SVG XML/dimensions and inspect rendered artwork. No viewer or engine changes; no new requirement IDs.

- 2026-12-11 — Independent branding spec review PASS. Existing PLG-R001 check first failed on absent branding fields before implementation; added the self-contained scaled asset, provenance, both references and packaging instructions.

- 2026-12-11 — Branding verification: npm run check passes all three test files; XML parser confirms 512-by-512 SVG dimensions/viewBox; a temporary release ZIP includes both manifest-referenced assets; Chromium rendered the SVG and /tmp/modeler-plugin-icon.png was visually inspected successfully. No viewer code changed, so full rendering/backend regressions were not repeated. Public submission and original viewer-control-icon migration remain separate.

- 2026-12-11 — Branding amendment Verified after independent final conformance PASS (source geometry/hash, both references, dimensions, provenance, ZIP instructions and tagged checks); rendered screenshot inspection completed separately.

- 2026-12-11 — Latest-tag CDN amendment Approved under ADR-0009 after self-review and explicit owner authorization: use @latest for UMD core and ESM renderer together; future package releases may change existing generated viewers. Preserve startup/fallback, geometry and lifecycle coverage. Browser fixtures remain explicit and version-checked independently of mutable CDN aliases. Historical pinned-version evidence is retained. Plan: update active URLs/docs and tagged checks before template edits, then run package and browser suites; no engine changes or new requirement IDs.

- 2026-12-11 — Independent latest-tag spec and implementation conformance reviews PASS. npm run check passes; both live @latest endpoints returned HTTP200 application/javascript and CDN metadata/live UMD VERSION resolve to 0.1.1. Local fixture VERSION also0.1.1. Browser aggregate /tmp/modeler-latest-browser.log passed13 of14; sample test failed on a newly introduced callback-scope ReferenceError, corrected by explicitly passing fixtureVersion from the harness. Targeted sample suite rerun pending; no browser assertion removed. Other source changes after aggregate are documentation/comment cleanup and fixture-version prerelease/build parsing.

- 2026-12-11 — Latest-tag amendment Verified: corrected targeted samples suite passes2/2 with zero skips (/tmp/modeler-latest-samples-browser.log), covering all seven models/four recipes on both backends plus deterministic seeking/playback. Together with the13 passing aggregate cases, all14 browser cases have passing evidence across these runs; the initial aggregate itself remains13/14. Final package/diff checks pass; independent conformance review approves the fixture-version scope fix. No engine changes, dependency publication or installed-client verification claims.

- 2026-12-13 — Fixed-height amendment Approved under ADR-0009 after self-review and owner authorization to implement/commit: replace viewport-height dependency in PLG-R004 with a responsive-width 480px container, absolute canvas, parent observation and view/size/DPR deduplication. Reproduced feedback with a compiled model under a simulated content-plus-10px-gutter host; captured host code also contains loop guards, so this is robustness evidence rather than a claim of exact live-host reproduction. Plan: tagged browser regression first, update existing layout expectations to the approved 480px behavior while retaining rendering/lifecycle/control coverage, implement, run package/full browser checks and independent conformance review, then commit locally. No new IDs, dependency or engine changes.

- 2026-12-13 — Independent fixed-height spec review PASS. New PLG-R004 browser test reproduces pre-fix growth from360 to950px under60 content-plus-gutter cycles (/tmp/modeler-fixed-height-red.log). Implementation follows the approved fixed480px/container/cache plan; existing layout assertions now expect fixed content height rather than viewport fill. All other rendering/lifecycle/control coverage retained.

- 2026-12-13 — Fixed-height amendment Verified: npm run check passes all3 package files; full browser suite passes15/15 with zero skips (/tmp/modeler-fixed-height-browser.log), including compiled-model gutter feedback stability, unchanged-event dedup, real width/DPR changes, camera stability, cleanup, raster/native256-sample tracing, source/error/controls/sample regressions. Independent conformance review PASS and independently repeated package check; rendered screenshot inspected. Tests/spec were committed separately as2ed8085 during this run; implementation/docs follow in a separate local commit. Existing generated previews require regeneration/refresh; no claim of live ChatGPT host revalidation. No engine/dependency changes, push or publication.

- 2026-12-16 — Approved PLG-R018 after self-review of the owner's side-pane screenshot. Explicit output selection keeps content-driven inline sizing independent of viewport height while letting a bounded file preview use the available space. No new host integration.

- 2026-12-16 — PLG-R018 verified locally with the inline gutter regression, unknown layout fallback and pane resize checks. The host still controls placement. Approved the requested plugin version bump to 0.2.0 for the new viewer features and a PLG-R001 consistency check across both manifests. No change to the library selector.
