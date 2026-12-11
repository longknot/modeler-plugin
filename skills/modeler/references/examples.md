# Bounded starter examples

These are minimal smoke tests. For substantial models, select a relevant source
from the [sample catalog](samples.md); use the [language recipes](language.md)
for profile-based extrusion, curved sweeps, repetition and hierarchical rules.
Prefer mushroom colony for reusable assemblies and Aurora for articulation.

## Flower of spheres

```text
startshape FLOWER
rule FLOWER {
  12*{rz 30} BALL { x 1 s 0.25 R 0.95 G 0.45 B 0.15 }
}
```

Vary the count and corresponding angle together to keep an evenly spaced ring.

## Three colored spheres

```text
startshape SCENE
rule SCENE {
  BALL { x -0.75 s 0.3 R 0.9 G 0.2 B 0.15 }
  BALL { s 0.3 R 0.2 G 0.8 B 0.3 }
  BALL { x 0.75 s 0.3 R 0.2 G 0.4 B 0.95 }
}
```

These examples need no external fonts, meshes, images or modules. Keep examples
small so compilation and rendering can be checked before adding complexity.
