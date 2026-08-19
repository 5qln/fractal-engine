# PATCH SPEC — `packages/session/session-projection-centrifuge/src/index.ts`

One hunk: refine the close rule to per-ref (commission rule 2). The fold's L3
predicate, the enter rule, and the dominated rule are untouched. Anchor copied
verbatim from the checkout at `e86602a`.

---

## HUNK C1 — the per-ref close rule (MODIFY, commission-required)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 237-243):
```
      // Close rule (the ONLY close path): an attested gate-x in a human-claim
      // turn closes the open x-holds. The machine never emits 'attested'.
      // Step 5 holds only gate-x, so a close removes every open hold; the
      // per-gate filter widens when other gates hold.
      if (isAttested && claimIsHuman) {
        nextState = { ...nextState, held: [] }
      }
```

REPLACE with:
```ts
      // Close rule (the ONLY close path): an attested gate-x in a human-claim
      // turn closes the open x-holds. The machine never emits 'attested'.
      // Per-ref (step 6): a correction targets ONE open HeldEntry.ref and closes
      // EXACTLY that entry; a target-less attested gate (the step-5 shape, or a
      // machine-attested corrupt log) keeps the step-5 gate-matching close.
      if (isAttested && claimIsHuman) {
        nextState = {
          ...nextState,
          held: event.data.targetRef === undefined
            ? []
            : nextState.held.filter(entry => entry.ref !== event.data.targetRef),
        }
      }
```

WHY: step 5's close matched by gate (`held: []`); step 6 refines it to per-ref
(`entry.ref !== targetRef`). The backward-compatible `targetRef === undefined →
[]` arm keeps the step-5 close tests green (their hand-crafted attested gate-x
carries no `targetRef`), while the closure (which always carries `targetRef`)
closes exactly the targeted entry — other open refs stay open (test b). The L3
predicate (`event.data.source === 'mechanical' && event.data.state ===
'attested'`, `:207`) is untouched, so the human-word closure (`source:
'emergent'`) does not increment L3 and a machine-attested gate still does.
