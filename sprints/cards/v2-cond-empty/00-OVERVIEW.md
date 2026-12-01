# Card V2CW: cond.js compares with a new empty list (step 928)

A small fix from the backlog (docs/BACKLOG.md, "Small: `core/cond.js:75` compares with `[]`"). A bug fix that keeps the documented
behaviour, so it needs no design (design-first, "Skips").

**Why.** `cond()` starts with `if (when == null || when === []) return true;`. `when === []` compares with a new array, so it is always
false, and esbuild warns about it on every build (`equals-new-object`). The behaviour is already right: an empty list reaches the list
branch, and `[].every(...)` is true. The step removes the dead comparison and says in the comment why `[]` is true. Nothing the game
does changes.

| step | files | what |
|---|---|---|
| 928 | `core/cond.js` | `cond()`: the first test becomes `if (when == null) return true;`; the comment says an empty list is true through the list branch |

**The test:** `tests/step-928.mjs` (Node, no browser), run from the build folder as `node plans/v2-cond-empty/tests/step-928.mjs`:
`cond(null)`, `cond(undefined)`, `cond([])` are true; `cond(['x'])` follows the flag `x`; a list of two needs both; the source has no
`=== []`; and esbuild bundles `core/cond.js` with no warning.
