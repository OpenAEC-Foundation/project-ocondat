# Details database, first proof

## Why

Building details are now drawn as loose lines in many files. Here a detail is a
list of references to components of the library, so there is one source for
every plate, stud and slab. From the same data follow the drawing, the build-ups,
the linear thermal transmittance (psi) and the fire data.

## Goals of the proof

- Five details of an apartment building in CLT and timber frame.
- Every part points at a type in the library. A part without one is an error.
- One detail, several views: architectural engineering, timber frame,
  structure, architecture, heat and fire.
- Psi values and surface temperatures, worked out in the browser.
- From a detail to a component, and from a component to the details that use it.

Not in the proof: an editor, dimensions and texts in the IFCCAD file, studs in
the third dimension, sound, and a statement on compliance with regulations.

## Approaches

1. **References, worked out when shown (chosen).** The detail holds type path,
   sizes, position and rotation. Needs the engine in the browser; that is there.
2. Copy the geometry into the detail. Any viewer can read it, but it goes stale.
3. One block per type in a shared IFCCAD file. Lengths vary per detail, so each
   length would need its own block.

## Data

`library/nl/details/<id>/detail.ifcx` is the source. The root node has
`openaec::detail` (id, version, subject, frame, heat model). Each child has
`openaec::detail::component`:

| field | meaning |
|---|---|
| `type` | Reference to a type in the library |
| `values` | sizes of this instance, such as the length L |
| `position` | mm, y up |
| `rotation` | degrees, counter-clockwise |
| `mirror` | mirrored in its own y axis, before the rotation |
| `group` | what it is in the building; the views switch on this |

A later component lies over an earlier one. `2d.ifcx` beside it is a derived
IFCCAD drawing with the hash of its source, as for a family.

Materials keep their file. Conductivity, reaction to fire and charring are in
`materials/properties.ifcx`, each with its source; a product value is marked as
an assumption.

## Heat

`src/heat.mjs` solves steady heat flow in two dimensions with finite volumes on
a grid along the edges of the parts. It is checked against cases 1 and 2 of ISO
10211. `cuts` of a detail say which edges run on, and how far.

- psi = L2D - sum(U x l), with U from a line through the same model.
- Outer and inner lengths give two values; both are shown, with their name.
- Psi of an installed window: the frame with its glass is solved alone and
  taken off.
- Ground: the soil is part of the model, U of the floor follows ISO 13370.
- The f factor comes from a second run with 0.25 m2K/W inside.
- Cladding with a ventilated cavity is left out, with 0.13 outside (ISO 6946).
- Studs are not in the section, so U is that of the insulated part.

## Fire

Per material the class for reaction to fire, and for wood the charring rate of
EN 1995-1-2. Per build-up the start of charring behind gypsum board, also of EN
1995-1-2. A fire resistance in minutes needs a test or a calculation of the
whole element and is not given.
