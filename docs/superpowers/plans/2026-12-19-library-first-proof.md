# Library First Proof Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** One HEA family, one window frame and one cost item as IFCX, recalculable for other sizes, findable through a static API and a first library page.

**Architecture:** `family.ifcx` and the cost files are the authored sources. A dependency-free JavaScript core resolves values and geometry; the same modules run in Node (build) and in the browser (page). `build.mjs` writes the 2D and 3D representations next to each family and everything served to `dist/`.

**Tech Stack:** Node 24, ES modules, `node:test`, WebGL; no npm packages.

**Spec:** `docs/design/2026-12-18-centrale-bibliotheek.md`

## Global Constraints

- Add files only; no existing Ocondat file is changed, moved or deleted. No push or publication.
- All prices and norms in the proof have status `example`, visibly marked wherever an amount is shown.
- No code or schema copied from private repositories. No names of commercial calculation software.
- Parameters and 2D in mm, mass in kg, 3D in m.
- Unknown node types, constraints, functions and parameters are errors.
- Files under `library/` use LF, because hashes cover their exact bytes.

## Review Focus

- Window too narrow for its number of bays: an error that names the parameter, no inverted geometry (Task 2).
- Formulas that depend on each other in a circle: an error naming the cycle (Task 1).
- Missing price, or only a price for another country: incomplete total with a message, never zero (Task 4).
- Source changed without rebuilding: `check` fails on the stale representation (Task 3).
- Family text containing HTML: shown as text on the page (Task 5).

## Files

| Path | Responsibility |
|---|---|
| `tools/library/src/formula.mjs` | `evaluate(text, lookup)` and `references(text)` |
| `tools/library/src/engine.mjs` | `readFamily(doc)`, `resolve(family, typePath, overrides)` |
| `tools/library/src/geometry.mjs` | outlines, triangulation, meshes, 2D linework |
| `tools/library/src/cost.mjs` | `priceAssembly({assembly, resources, prices, values, country})` |
| `tools/library/src/ifcx.mjs` | documents, hashes, 2D and 3D representation |
| `tools/library/src/validate.mjs` | own checks on rights, units, IDs, references, costs |
| `tools/library/import-hea.mjs` | one-time conversion of the HEA rows |
| `tools/library/build.mjs` | `build`, `--check`; writes representations and `dist/` |
| `tools/library/package.mjs` | project package for the IFCX Explorer check |
| `tools/library/site/` | page, style, viewer |
| `library/schemas/openaec-library.ifcx` | attribute schemas |
| `library/shared/profiles/hea/`, `library/nl/31-kozijnen/vast-kozijn/`, `library/nl/costs/` | content |

## Tasks

Each task: write the tests, see them fail, implement, see them pass (`node --test "tools/library/test/*.test.mjs"`).

- [x] **Task 1: Formulas.** `evaluate("2+3*4")` is 14; supports `+ - * /`, brackets, comparisons, `if min max round sqrt`, `pi`. Division by zero, unknown names and property access such as `a.constructor` throw.
- [x] **Task 2: Engine and geometry.** HEA 200 resolves to area 5383 mm² and 42.26 kg/m; the mesh volume matches area × length within 0.5%. A 1800 mm frame with 2 bays and 67 mm members has panes of 799.5 mm; changing width to 2400 gives 1099.5. Meshes are closed with outward normals.
- [x] **Task 3: IFCX content and build.** 24 HEA types equal to `steelprofile.json`; four frame types. Each derived document stores the SHA-256 of its `family.ifcx`; `--check` fails when it differs.
- [x] **Task 4: Costs.** With example prices of 1.50 EUR/kg and 60 EUR/hour, 5% loss and 0.25 hour/m, HEA 200 costs 81.56 EUR/m. Missing price gives `complete: false` and a message. The derived price file for Open Calc Studio holds no example amounts.
- [x] **Task 5: API and page.** Versioned paths as in the spec, SHA-256 per item. The page searches, filters, shows 2D and 3D, recalculates on input and marks example prices.
- [x] **Task 6: Verification.** The package loads in the IFCX Explorer validator without unknown attributes. Page checked in a browser, also at phone width. Price file read by Open Calc Studio's own parser.
