# PATCH SPEC — `packages/llm/llm/src/message.ts`

Additive only. One hunk: add the optional `correctingRef` field to the `user`
source variant of `MessageSourceMap` — the correction wire (commission rule 4).
Anchors copied verbatim from the checkout at `e86602a`.

---

## HUNK M1 — the correction target on the human source

FILE: /home/deploy/deepseek-harness/packages/llm/llm/src/message.ts

ANCHOR (verbatim, line 101):
```
  user: { kind: 'user' }
```

REPLACE line 101 with:
```ts
  user: { kind: 'user'; correctingRef?: string }
```

WHY: the correction's target must ride IN the claim mechanically
(`step-4-scope.md` — the confirmation surface is the relay; the human's word
arrives as a `user/message`). The `user` source is the natural home: it is the
provenance field, already merge-extensible (`message.ts:98-100` "plugins add
their own `kind`s"), and an optional field does not break any existing
`{ kind: 'user' }` literal. `correctingRef` is the `String(claimRef)` of the
held gate being attested — the same string the fold ledger uses
(`HeldEntry.ref`, centrifuge `src/index.ts:230`) and `deriveOpenHeldRefs()`
returns (`agent.ts:267`). A ref, never content (prohibition c).

The relay contract (Hermes): when forwarding the human's confirmation, produce
the claim as
`createUserMessage({ content: [...], source: { kind: 'user', correctingRef: String(<held claimRef>) } })`
and deliver it via the normal `followup`/`send` path.

This is a type-only change to `MessageSourceMap`; `MessageSource` derives from
it (`message.ts:126`), so `source.correctingRef` becomes readable after the
`source.kind === 'user'` narrowing. No runtime change; no catalog regeneration
(`MessageSourceMap` is not a `SessionEventMap` member).
