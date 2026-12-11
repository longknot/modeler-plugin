# Sample selection

Use this catalog to select the closest construction technique, then read only
one or two relevant MDG files. Start with **mushroom colony** for substantial
assemblies and **ring** for a small profile/path example. Use **Aurora** when
articulated character structure is relevant. The files are complete models to
adapt, not modules to import or syntax to combine indiscriminately.

| Sample | Use for / techniques | Rules worth reading | Complexity / playback |
| --- | --- | --- | --- |
| [Spring](../assets/samples/spring.mdg) | Synchronized frame-track composition and additive tube construction; read [track composition](track-composition.md) | SPRING, TURN, RISE, UP, ROUND | Small; static |
| [Ring](../assets/samples/ring.mdg) | Introductory circular profile swept along a circular path; bounded repetition | RING_PROFILE, RING_CENTERLINE, RING | Small; static |
| [Mushroom colony](../assets/samples/mushroom-colony.mdg) | Default reference for organic assemblies; shared fruiting bodies, curved stems, revolved caps and radial gills | SCENE, MUSHROOM, STIPE, CAP_SURFACE, CAP_MERIDIAN, GILL | Intermediate; static |
| [Jellyfish medusa](../assets/samples/jellyfish-medusa.mdg) | Hollow shells, curved tubes, ribbon sweeps and radial repetition | MEDUSA, BELL, BELL_MERIDIAN, TENTACLE, ORAL_ARM, RIBBON_PROFILE | Intermediate; static |
| [Tendrils](../assets/samples/tendrils.mdg) | Advanced recursive branching, weighted rule alternatives and shared line profile; retain minsize/maxiter bounds and shrinking growth | ROUND_PROFILE, TENDRILS, ARM, RARM, CAMERA | Advanced; 16 seconds, orbiting camera |
| [Solar system](../assets/samples/solar-system.mdg) | Nested orbit/spin hierarchies and reuse of animation tracks; bodies are isosurfaces, not LINETO sweeps | BODY, PLANET_A, A_POSITION, A_SPIN, A_MOON, ORBIT_A, SPIN | Intermediate animation; 12 seconds |
| [Aurora humanoid](../assets/samples/aurora-humanoid.mdg) | Advanced articulated assemblies; scoped mesh helpers, joint chains, reusable fingers/toes, independent motion | STANCE, CHEST, UPPER_DETAILS, FOREARM, PALM, DIGIT_LINK, ROD, ROUND, POSE_KEY | Advanced / most expensive; 8 seconds |

For extrusion, curved sweep, repeated assembly and parent/child construction,
start with the shorter [language recipes](language.md). For animation output,
read [api.md](api.md) and set the viewer's JSON autoplay option to true only when
the generated MDG has a finite positive duration. Otherwise retain false.

## Adapting the models

- Extract the relevant technique and component rules; avoid copying a whole
  character or scene for a small detail.
- Define a cross-section in a profile rule and build suitable surfaces with
  MOVETO/LINETO. VERTEX is useful inside profiles and focused mesh helpers;
  avoid expanding regular surfaces into long lists of explicit triangles.
- Reuse semantic parts such as MUSHROOM, TENTACLE or DIGIT_LINK. Change their
  placement, scale, orientation and color at call sites. Use repetitions for
  regular arrays and explicit placements for intentionally irregular groups.
- Preserve meaningful motion boundaries. Solar system places each moon beside
  the planet's spin branch so it inherits the orbit without inheriting spin.
  Aurora separates mesh helpers from child joint placement so drawing a shell
  does not advance the next pivot.
- Keep recursive growth bounded. The tendrils example is an advanced reference;
  prefer a fixed-count sweep when it achieves the requested form more clearly.
- Review repeated geometry and adjustment sequences before finishing. Share
  geometry even when animation wrappers need distinct rules. Do not factor
  every one-off line into a helper at the expense of clarity.

## Provenance and maintenance

Spring is the authored minimal example from this plugin's track-composition
guidance; its scoped UP helper is intentional. The other six samples follow.

Vendored from the current webapp/public/samples collection: ring.mdg,
biology/05-mushroom-colony.mdg, biology/10-jellyfish-medusa.mdg,
legacy/tendrils.mdg, solar-system.mdg and bones/04-aurora-humanoid.mdg.
The legacy/ path names the current webapp adaptation; it is not the read-only
legacy library. No thumbnails, scene sidecars or runtime external assets are
needed. Copies are intentionally self-contained and do not auto-sync.

Verified locally with library 0.1.1 on software WebGPU and WebGL2. Separately,
the owner confirmed embedded SPA rendering in ChatGPT desktop on 2026-12-11;
preview compatibility is verified for that tested setup. Refresh copies and
rerun sample/recipe compilation, rendering and animated seek checks when
upgrading the library.
