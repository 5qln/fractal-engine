# TURN BRACKET — EXPECTATION AFTER THE HARNESS PATCH

> What `test-turn-bracket.sh` (with the Part A fixes) must see once the patch
> in `build/harness-patch/` is applied by Hermes. The builder cannot execute;
> this is the falsifiable contract Hermes verifies.

---

## 1. The run

One headless run, exactly as `build/test/test-turn-bracket.sh` drives it:

```bash
pnpm dsh --patch <cordis.patch.yml> --profile headless "Reply with the single word: ok"
```

This is a single-step, tool-less turn. The patch must emit the five gates inside
the turn bracket regardless of the fact that no tool executes (the `z`/`a` emit
sites fire on the no-tool arms — `agent-loop.patch-spec.md` HUNK A5/A6).

---

## 2. The expected durable sequence (decompressed, parsed by `type`)

The checker (`build/test/check-turn-bracket.mjs`) decompresses
`session.jsonl.zstd` (`zstd -dc`) and parses each line's `type`. After the patch,
a one-turn log MUST contain, in this relative order, **inside**
`turn/start` … `turn/end`:

```
turn/start
  step/start
  user/message           (the claim — S)
  fractal/gate-x         (S→G)
  request/header
  request/context
  assistant/chunk *      (generation — G)
  assistant/message
  fractal/gate-y         (G→Q)
  fractal/gate-z         (Q→P)
  fractal/gate-a         (P→V, before step/end)
  step/end
  fractal/gate-b         (V→next S)
turn/end
```

(The exact interleaving of `session/title*`, `request/header`, `request/context`
around `assistant/chunk` is the harness's own and is not asserted; only the five
gates' presence, order, and bracket position are asserted.)

---

## 3. Pass criteria (what `check-turn-bracket.mjs` asserts)

A PASS requires **all** of:

1. `turn/start` and `turn/end` both present in the parsed log.
2. All five types present exactly once each:
   `fractal/gate-x`, `fractal/gate-y`, `fractal/gate-z`, `fractal/gate-a`,
   `fractal/gate-b` (none skippable).
3. Strict order `x < y < z < a < b` (by parsed event position).
4. All five positions fall between `turn/start` and `turn/end` (inside the
   bracket).
5. Each gate appears exactly once inside the bracket (none re-openable).

`test-turn-bracket.sh` must exit 0 and print
`TURN BRACKET TEST: PASS — x→y→z→a→b emitted in order, once each, inside turn/start..turn/end`.

---

## 4. What a failure looks like (and what it means)

| Failure signature | Meaning |
| --- | --- |
| `0/5 gates found`; `turn/start`/`turn/end` located | patch not applied (the pre-patch first-contact state) |
| `unknown to this harness and not marked ignorable` on load | `KNOWN_SESSION_EVENT_TYPES` edit missing (read-path refusal, `coordinator.ts:1061-1066`) |
| one gate `MISSING` | its emit site absent or on an arm the run did not take |
| `appears N times inside the bracket (re-opened)` | the per-turn `emitted` guard missing (multi-step turn) |
| `order violated` | an emit site is at the wrong anchor |
| `not all five gates are inside the turn bracket` | a site emitted before `turn/start` or after `turn/end` |
| checker exit `cannot read/decompress` | `zstd` path wrong or the log is not `session.jsonl.zstd` |

---

## 5. Honesty marker (unchanged)

The five events are emitted with `state: 'mechanical'`, `source: 'mechanical'`,
attestation pending (DESIGN.md §5–§6). The checker asserts **structure** only
(presence, order, once-each, bracket position) — never content, never
attestation. A PASS means the host's loop driver now emits the gate chain as
first-class durable session events; it does **not** attest the card, and the
machine never acts on a MOVING verdict beyond stop-and-surface.
