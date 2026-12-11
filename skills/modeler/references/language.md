# MDG modeling patterns

A complete model declares startshape and its named rules. Rule names are case
sensitive. Calls put the adjustment block after the drawable/rule name.
x/y/z translate, rx/ry/rz rotate in degrees, s scales uniformly, and uppercase
R/G/B/A adjust color/alpha. Transform order matters. N*{adjustments} CALL repeats
a call with cumulative adjustments.

Prefer reusable **profile -> path -> component -> assembly** rules for suitable
geometry. MOVETO starts a contour path; LINETO(PROFILE) connects successive
frames using the named cross-section. LINETO is not an independent line segment
primitive. VERTEX defines profile points (and their normals through rotations)
or focused special mesh geometry. CLOSE closes the profile; CAP requests end
caps. Start from the tested profiles below rather than guessing point normals.

Hierarchical construction means named rules calling other rules. A normal rule
call scopes its adjustments, so drawing a reusable mesh helper does not move a
sibling's frame or advance the next joint pivot. Keep a continuous sweep's
MOVETO and repeated LINETO calls together in its path rule. Positive local Z is
the forward direction in these recipes.

## Straight extrusion

Define a cross-section once, then connect it between two frames. Scaling a call
to the component reuses the same geometry definition at a different size.

```text
startshape SCENE
rule ROUND {
  8*{rz 45} VERTEX {x .15 ry 90}
  CLOSE CAP
}
rule ROD {
  MOVETO {}
  LINETO(ROUND) {z 1}
}
rule SCENE { ROD {R .95 G .55 B .2} }
```

## Curved sweep

The LINETO steps advance and turn the current path frame. The fixed count and
small taper keep this example bounded; change the shared profile for another
cross-section. Each step must translate, not only rotate at the same point.

```text
startshape SCENE
rule ROUND {
  8*{rz 45} VERTEX {x .08 ry 90}
  CLOSE CAP
}
rule STEM {
  MOVETO {}
  18*{} LINETO(ROUND) {z .12 ry 8 s .98}
}
rule SCENE { STEM {R .2 G .75 B .45} }
```

## Repeated assembly

Use one component rule and repeat its placement instead of duplicating its
geometry. Keep count and angle consistent for a full circular arrangement.

```text
startshape SCENE
rule ROUND {
  8*{rz 45} VERTEX {x .1 ry 90}
  CLOSE CAP
}
rule COLUMN {
  MOVETO {}
  LINETO(ROUND) {z 1}
}
rule CROWN { 6*{rz 60} COLUMN {x .6} }
rule SCENE { CROWN {R .9 G .45 B .2} }
```

## Parent/child hierarchy

The parent places child assemblies in its local frame. Both branches share ROD
geometry; their placements remain distinct. The ROD helper does not advance the
PARENT frame, so the child offsets explicitly place its branches at the top.

```text
startshape SCENE
rule ROUND {
  8*{rz 45} VERTEX {x .09 ry 90}
  CLOSE CAP
}
rule ROD { MOVETO {} LINETO(ROUND) {z 1} }
rule BRANCH { ROD {s .65} }
rule PARENT {
  ROD {}
  BRANCH {z 1 ry 50}
  BRANCH {z 1 ry -50}
}
rule SCENE { PARENT {R .3 G .65 B .95} }
```

## Reuse and bounds

Before finishing, review the model for duplication. Extract repeated geometry,
profiles and meaningful assemblies into shared rules; vary placement, scale,
orientation and color at call sites. Use bounded repetitions for regular
patterns. Keep separate motion wrappers when parts need independent animation,
while sharing their mesh helpers. Favor clear semantic parts over excessive
abstraction. A few explicit VERTEX definitions for a custom profile are normal.

Prefer fixed-count growth for initial previews. Recursive designs need explicit
termination bounds such as shrinking scale with minsize and a maxiter budget;
read the [tendrils example](../assets/samples/tendrils.mdg) before adapting it.
There is no implicit DSL t and no text preprocessor; do not emit @ directives.
For animation, read [api.md](api.md) and the [sample catalog](samples.md).

These are focused supported patterns, not the full grammar. For parameters,
materials or other geometry, consult https://longknot.github.io/modeler-docs/
instead of inventing syntax.

For synchronized `* TRACK : TRACK` construction and ALINETO, read
[track composition](track-composition.md) and its small spring sample. FRAME
tracks can build static geometry; their presence alone does not imply animation.
