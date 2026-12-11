# Composing frame tracks into geometry

Read [spring.mdg](../assets/samples/spring.mdg) for the smallest bundled example:
a static two-turn tube whose turning and rising are described independently.
Use this pattern when independently authored frame sequences need to drive one
path, instead of duplicating geometry or expanding it into VERTEX triangles.

The spring header is `rule SPRING * TURN : RISE`:

- `* TURN` iterates the remaining clauses and body once per TURN frame.
- Inside that iteration, `: RISE` applies the RISE frame at the matching index.
  This synchronizes the tracks; it does not form all combinations of their frames.
- Clauses compose in source order. Rotation/translation order matters. Each
  iteration begins from a copy of the frame at its clause boundary.
- `ALINETO {x .25}` adds the resulting frame displacement to the accumulated
  path endpoint. It connects the steps into a tube using the shared ROUND
  profile. Ordinary rule-call frame scoping still applies; ALINETO carries its
  additive path endpoint across these expansions. Do not substitute LINETO
  blindly: the local frame position and accumulated endpoint are distinct.

TURN has 48 frames, advancing rotation by 15 degrees per frame. RISE has 48
calls to the scoped UP helper; each emits the same .06 height offset. Together
these generate two revolutions with about 2.88 units of axial span.

**Keep UP scoped.** Rewriting RISE as `48*{} FRAME {z .06}` accumulates height
inside the track. ALINETO then adds those increasing offsets again, changing
constant pitch into increasing pitch. Extracting/reusing rules must preserve
frame scope as well as geometry: DRY transformations are not always equivalent.

For this regular spring, a simple repeat could be shorter. Composition becomes
useful when turning and rising follow independent patterns or are reused across
several paths. A header such as `rule RING * ZPATH : YPATH : XPATH` extends the
same synchronized-index pattern to three tracks; keep lengths aligned. Missing
attached indices apply no transform, so mismatched lengths may change the form.

Outside an iterator, `: TRACK` samples at animation time instead of iterator
index. FRAME tracks can therefore serve geometry construction and animation.
The spring constructs its complete static path immediately: keep autoplay false
and do not add duration or enable animation controls merely because FRAME or
iterator clauses appear in the model. Default rotation values here are degrees;
`angle orbits` changes them to turns and requires corresponding numeric values.
