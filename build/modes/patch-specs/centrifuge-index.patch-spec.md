# PATCH SPEC — `packages/session/session-projection-centrifuge/src/index.ts`

Additive only. No existing line is modified or deleted. One hunk: the pure
`coverableRefs` predicate (the standing-policy coverage rule's one home,
DESIGN.md §6 line 41). No `applyFold` change, no card change — the fold's
`coverable` flag (`index.ts:233`) and dominated rule (`:253-258`) are untouched;
this hunk only EXPORTS the read a standing policy will consult.

---

## HUNK C1 — `coverableRefs` (after `heldEntrySchema`)

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/src/index.ts

ANCHOR (verbatim, lines 112-117):
```
export const heldEntrySchema: ZodType<HeldEntry> = zod.object({
  ref: zod.string(),
  gate: zod.literal('x'),
  class: zod.union([zod.literal('STASIS'), zod.literal('MOVING'), zod.literal('recast'), zod.null()]),
  coverable: zod.boolean(),
})
```

INSERT AFTER line 117:
```ts

/**
 * The open held refs a standing policy may auto-cover (STASIS/null only —
 * never MOVING/recast/dominated; DESIGN.md §6 line 41). A pure READ over the
 * fold ledger: it returns refs and NEVER mutates the ledger, never appends an
 * event, and never emits `state: 'attested'` — coverage is an
 * operation-permission, never an attestation (coverage ≠ attestation). The
 * dominated rule (`applyFold`, `verdict === 'MOVING'`) already flips every open
 * entry to `coverable: false`, so a drift that ran through a held STASIS/null
 * gate is excluded here ("never the gap a drift ran through"). MOVING dominates.
 */
export function coverableRefs(held: readonly HeldEntry[]): string[] {
  return held.filter(entry => entry.coverable).map(entry => entry.ref)
}
```

WHY: the coverage rule's exact predicate has ONE home, is pure (testable at the
fold level without a live approval surface), and stays a read — the close
transition (`isAttested && claimIsHuman`, `index.ts:242-249`) and the machine's
attestation path are untouched.
