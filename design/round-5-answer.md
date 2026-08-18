# Round 5 — The attester's resolution mechanized into dsh's exact event vocabulary

The linchpin Round 4 left open (design/round-4-answer.md, §5) — *what is the exact, mechanical procedure by which the axis token is produced* — has been resolved by the one who attests. This round does not add doctrine; it turns the resolution into exact event vocabulary so the build phase has zero guessing. Four items, each answered with the dsh mechanism it rides, cited file + section, byte-exact or marked adjusted. The one structural change to Round 4's grammar is named in the open (§2.4): the axis token gains a second component, and the equality test narrows to it.

---

## 0. The resolution, carried

The attester's resolution (hermes-round5.md, §The attester's resolution), in substance:

> The spiral has two movements. **Continuation** — ∞0 → ∞0′ infinitely, inherited from the overall question: the child's axis is **inherited from the parent's handoff** — the same field, re-declared on the new surface, with the new surface's own references as the **declared delta**. The field of the openness evolves; it never accumulates. The child's declared axis must sit on the parent's handed axis. **Fresh start** — a complete new beginning: the axis is **declared anew at the birth of the field**, and the human confirms it at the x-gate — that confirmation is the place a false declaration gets caught. A question never lacks an axis: **the field of openness itself is the axis**, anchored at its own birth — the session, the claim, the cell's own point.

Two movements, two procedures, one token shape. The token shape is the whole answer: **the axis is two components — a `field` (the invariant, carried or anchored) and a `delta` (the references, declared per surface).** Everything else is which dsh event carries which component and which channel confirms it.

---

## 1. The axis token's home and shape

### 1.1 Where the axis lives

The axis lives on the **x-gate event**, which is one of the five new durable `SessionEvent`s Round 2 placed inside the turn bracket (design/round-2-answer.md, §2.5), appended by the same `ctx.sessions` machinery as every other durable event. The home is mandated by dsh's own invariant, not chosen: the gates are model-visible by necessity (the machine must know where it is in the chain or the Q-skip repeats — xyzab-one-flow.md, Canonical Example), and *"Model-visible means logged. Anything that reaches a model request must be reconstructable from the log, and a runtime invariant asserts it. This is why a new model-visible input requires a new session event: extend `SessionEventMap` and render from the log"* (docs/architecture.md, § Session log). The x-gate's payload is that surface's α — *"x : X — the validated spark"* (BRIEFING.md, The output shape — xyzab); *"α was always latent in ?"* (xyzab-one-flow.md, x row). So the axis is a field on the x-gate durable event, inside the `turn/start`–`turn/end` bracket, alongside `user/message`, `step/*`, `assistant/*`, `tool/*` — the durable set dsh names: *"`turn/*`, `step/*`, `user/message`, `assistant/*`, and `tool/*` are durable session events"* (docs/architecture.md, § Turn flow). The gate event names are the design's own `SessionEventMap` extension — the "bounded, mechanical detail" Round 2 left as a build-time naming step (design/round-2-answer.md, §2.7) — not new seam contracts.

The handoff side lives on the **b-gate event**: the b-gate carries `nextAxis` (the axis of the ∞0′ it opens), because *"b : B — the artifact + ∞0′"* (BRIEFING.md, The output shape — xyzab) and *"the seed was always in the fruit, next S always pregnant in this V"* (xyzab-one-flow.md, b row).

### 1.2 The shape — two components

The x-gate event's `axis` is a record of two components:

```
x-gate (durable SessionEvent, inside turn/start–turn/end)
  axis
    field
      mode:   'inherited' | 'anchored'          // which movement produced it
      anchor: <durable reference>                // the field's birth reference
    delta: [ <durable reference>, … ]            // ordered, de-duplicated; may be empty
  surface: <one-way hash of canonical claim>      // Round 4 §3.1, unchanged
  confirmation: attested | held-pending | mechanical   // Round 4 §1.1, unchanged
```

And the b-gate's `nextAxis` has the same two-component shape, handing the field onward:

```
b-gate (durable SessionEvent)
  nextAxis
    field
      mode:   'inherited'                        // b always hands the carried field onward
      anchor: <same anchor as this cell's axis.field.anchor>
    delta: [ <durable reference>, … ]            // the references the ∞0′ proposes for the next surface
  nextSurface: <one-way hash>
  confirmation: …
```

**`field`** is the invariant the question is *about* — the "same field" the attester names. It is a single durable reference (the anchor) plus a mode tag, never content. Its vocabulary is dsh's own durable-reference vocabulary — session ids, event references, goal ids — the same vocabulary the lineage facts already use: *"parent/child facts carried as data (`parentSession`, durable `delegationDepth`, runtime `subagentDepth`); never affects visibility"* (docs/glossary.md, lineage). A reference string is exact, so the field is comparable for identity; it "stores structure, never reconstructable content" (DESIGN.md, §5, third prohibition).

**`delta`** is the "declared delta" — the new surface's own references: the concrete durable references (file paths, session ids, goal ids, log event refs, artifact ids) this surface's question actually targets. It is Round 4's original axis token — *"an exact, ordered, de-duplicated set of durable references"* (design/round-4-answer.md, §3.1, item 1) — demoted from *the* axis to *one component* of the axis. It may be empty; that is now legal, because the field anchor (never empty) is what makes the axis non-empty (§3).

Why two components and not one: Round 4's single set could not express the attester's two movements. *"The field of the openness evolves; it never accumulates"* requires a carried invariant (the field) that persists across surfaces, and a per-surface declaration (the delta) that is re-declared, not accumulated. A flat set cannot distinguish "the same field at a new surface" from "a new field" — the field/delta split is what makes that distinction mechanical.

---

## 2. The handoff — inheritance mechanics (b → S)

### 2.1 What is copied, what is declared

Parent b-gate `nextAxis` → child x-gate `axis`:

- **Copied (byte-exact): the `field` component.** `child.axis.field := parent.nextAxis.field` — the anchor and the mode are copied verbatim. This *is* the inheritance: the child does not re-derive the field; it receives it. The mechanism is the same reference carried down the lineage.
- **Declared (at the child's x-gate): the `delta` component.** `child.axis.delta` is the child's *own* reference set — "the new surface's own references as the declared delta" (hermes-round5.md, movement 1). It is not copied from the parent's `nextAxis.delta`; the parent's delta is a *proposal* of what the next surface targets, and the child re-declares on its own surface. The field binds; the delta is free to evolve.
- **The test:** *"the child's declared axis must sit on the parent's handed axis"* decomposes into one mechanical identity test and one human confirmation. Mechanical: `child.axis.field == parent.nextAxis.field` (the field is inherited unchanged). Human: the delta is *on the same field* — the child's declared references belong to the handed field's question — which is the x-gate confirmation, not a machine comparison (§2.3).

### 2.2 Mapped onto the actual events

The handoff is three events plus one fact, all already in dsh:

1. **The parent's delegation result.** The child's work returns to the parent as the delegation tool call's `tool/result` (design/round-2-answer.md, §3.4: "the return's b through `tool/result`"). In the event map, `tools/result` is dispatched by `tools` and listened to by `agent-instructions` and `subagent-in-process-driver` (docs/event-producer-consumer.md, `tools/result` row) — it is the point where the child's outcome lands back in the parent's turn, which is exactly where the parent's b-gate closes and hands `nextAxis` onward.
2. **The child's opening claim.** The child cell opens on its own `user/message`, appended inside the child's `turn/start` (docs/architecture.md, § Turn flow: "claim next-step input plus one queued message … append entered messages as user/message"). The child's x-gate, declaring `axis` (inherited field + declared delta), sits on that opening. This is the S the parent's ∞0′ became: *"every sub-cell's S is the parent's ∞0′"* (hermes-round3.md, §2, first bullet).
3. **The lineage facts that join them.** The fold finds the parent's `nextAxis` to compare against the child's `axis` through lineage data: *"`parentSession`, durable `delegationDepth`, runtime `subagentDepth`"* (docs/glossary.md, lineage). The child's lifecycle is bracketed by `subagent/start` / `subagent/end` (docs/event-producer-consumer.md, rows 48–51); a workflow descent by `workflow/agent-start` / `workflow/agent-end` (rows 60–61). These are the addresses the assembly unit walks, per Round 3 §1: one fold unit per session, one assembly unit under the root, found by lineage and consuming the durable `session/event` feed (docs/event-producer-consumer.md, `session/event` row; `session-projection` is a listener).

So the b→S handoff is not a new channel: the parent's b-gate carries `nextAxis.field`; the child's x-gate copies it and declares its delta; the assembly unit compares the two fields by walking `parentSession`/`delegationDepth` across the child's and parent's logs.

### 2.3 How the delta's confirmation rides the existing human channels

The delta is a **machine-proposed declaration**; only the human confirms presence — the standing rule *"No gate opens without human validation. The agent offers candidates; the human confirms presence"* (xyzab-one-flow.md, Invariant). The confirmation rides the four channels Round 3 §4 already mapped, unchanged:

- **ask()** — `ctx.userQuestions`: *"UI front ends provide the active human-answer provider; tool-ask-user pauses a tool call on the provider-neutral ask() promise"* (docs/capability-seams.md, `ctx.userQuestions` row). The x-gate can pause on an ask carrying the declared axis (field + delta) for the human's reading.
- **plan exit** — `ctx.planMode`: *"Folds logged plan/mode state, flushes user selections at turn boundaries… keeps the plan-exit schema stable"* (docs/capability-seams.md, `ctx.planMode` row). When the cell was planned, the declared axis is part of the plan-exit surface; the exit selection confirms it, flushed at the turn boundary.
- **command** — `ctx.commands`: *"Plugins register direct human commands without sending invocations to the model"* (docs/capability-seams.md, `ctx.commands` row). An axis-attestation command records the human's reading as a durable model-visible record, the `/goal` shape Round 3 §4 already used (docs/glossary.md, goal command).
- **standing policy** — the human attested once, standing, for STASIS classes only (design/round-4-answer.md, §1.3). The preset table is the human's standing table: *"User-facing preset table (`workspace-write`/`danger-full-access`) bundling the sandbox-mode and approval-policy knobs; a switch writes one `permission/preset` event through to both knob events"* (docs/capability-seams.md, `ctx.permissionPresets` row).

**When each fires.** In a **fresh start** the x-gate is live (the human is present at the birth), so the delta's confirmation is a live ask / plan exit / command. In a **continuation** the child's x-gate is unattended — *"a child needs no fresh per-gate validation because the parent's attested question IS the child's center"* (hermes-round3.md, §2, first bullet) — so the x-gate is marked `held-pending` (the Round 4 doctrine: *"when the agent feels that it lacks the human input but it's forced to continue… it should hold that for future attestation"*, hermes-round4.md, §1), the declared delta rides the held list, and it is confirmed or corrected at the next human turn, before the new work runs (hermes-round4.md, §1, item 3). Standing policy may close the delta only on a STASIS return, never MOVING, never a gate whose absence fed the drift (hermes-round4.md, §2, item 3).

---

## 3. Fresh start — the field-as-axis anchor

A fresh cell has no parent handoff to inherit, so the field must be **anchored at the field's own birth**. The attester names the anchor: *"the session, the claim, the cell's own point"* (hermes-round5.md, movement 2). The exact rule, total over every fresh cell:

> **`axis.field.anchor` is the cell's own claim event reference — the `user/message` session-event reference at this cell's S. If the cell's claim is not yet a distinct durable event (a session opened with no message claimed), fall back to the session id. If the cell is a goal round, the goal id may serve, but the claim reference takes precedence whenever it exists.**

`axis.field.mode` is `'anchored'`; `axis.delta` is whatever durable references the question literally names, possibly empty.

Why this rule is deterministic and never empty:

- **Every cell has a claim.** S = `∞0 → ?` (kernel.txt, line 3); the turn *"opens before its first input is claimed"* and the claimed question is logged durably as `user/message` (docs/architecture.md, § Turn flow). The claim event is the field's birth, and its reference is exact.
- **The reference vocabulary is already durable.** Session ids are the `ctx.sessions` store's keys — *"Owns append-only Session instances and emits the durable session event feed"* (docs/capability-seams.md, `ctx.sessions` row). Goal ids come from the goal domain, whose durable change is `goal/changed` (docs/event-producer-consumer.md, `goal/changed` row, dispatcher `goal`). Both are exact strings, comparable for identity.
- **A question naming no file, repo, or session still yields a non-empty axis.** The field anchor is the claim reference (or session id, or goal id) — never empty, because every cell is born with one of the three. The `delta` may be empty (a pure-idea question names no referent), and that is now *correct*, not a defect: the field of openness itself *is* the axis, exactly as the attester resolved. The Round 4 fear — "a question that names no durable reference at all … yields an empty axis, and the grammar has nothing to compare" (design/round-4-answer.md, §5) — is dissolved: the field component is never empty, so the comparator always has the field to test, and an empty delta is a legitimate state, not a silent hole.

The anchor is structure only: a reference string, never the claim's text. The claim's content stays in the log, from which the reference is taken — *"The session log is the source of the context the model sees"* (docs/architecture.md, § Session log).

---

## 4. The false-declaration catch

A declared axis that does not match the work is caught two ways, and they fire in different orders in different failure modes. The failure modes are two: a false **field** (the wrong invariant) and a false **delta** (references that don't match the work). The catches are: **(a)** the human's x-gate confirmation, and **(b)** the mechanical axis check.

### 4.1 Catch (a) — the human's x-gate confirmation

The x-gate is where the declared axis is proposed and the human reads it against the question. *"The lock either turns or it doesn't"* (xyzab-one-flow.md, ⋂ row). In a fresh start, the human is there: the declared field and delta are presented with the question, and the felt lock confirms or rejects. A rejection is a **correction** — *"a correction targets a held gate"* (hermes-round4.md, §1, item 5) — which re-opens the cycle at that cell's S (hermes-round4.md, §1, item 3). This is the catch the attester names for fresh starts: *"the human confirms it at the x-gate — that confirmation is the place a false declaration gets caught"* (hermes-round5.md, movement 2).

### 4.2 Catch (b) — the mechanical axis check

At each sub-cell's return, the fold compares `child.axis.field` against `parent.nextAxis.field` by reference identity. A field that fails to sit on the handed field is MOVING — *"the child's axis must sit on the parent's axis. Verdict MOVING → the machine stops the descent and surfaces the drift"* (hermes-round3.md, §2, fourth bullet). The stop is existing terminal policy, unchanged from Round 3 §3: `agent/turn-stopping` — *"serial and has no `next()`"* (docs/architecture.md, § Turn flow), *"`agent/turn-stopping` stops a turn"* (docs/architecture.md, § Where new behavior goes) — refuses the return, and the fail-closed approval seam forbids self-continuation — *"absence fails closed to `unavailable`"* (docs/capability-seams.md, `ctx.approval` row); *"`'never'` auto-rejects every ask"* (docs/config-catalog.md, `@deepseek-ai/dsh-user-approval`).

### 4.3 Which catch fires first, in each failure mode

- **Field drift in a continuation** (the child inherited a field but its work sits on a different field) → **(b) fires first.** The child's x-gate is unattended (held-pending), so (a) is structurally unavailable there; the field inequality is a pure reference-identity test the fold runs with no human. **Card shows:** verdict **MOVING**, the drift (parent field anchor vs child field anchor), corruption count incremented, and the gate on the held list as MOVING-held — standing policy can never close it (design/round-4-answer.md, §1.3). The descent stops at the human's level.
- **Field false-declaration in a fresh start** (the declared field anchor is not the question's actual field) → **(a) is the only catch.** There is no parent field to compare against, so (b) has nothing to test. **Card shows:** the x-gate `held-pending` (if unattended) or **corrected** (if the human rejects); a correction re-opens the cell at S and increments the corruption count. The human's x-gate confirmation is, for fresh starts, *the* catch — by design, not by gap.
- **Delta false-declaration, in either movement** (the child declares references that don't match what it actually works on) → **(a) is the only catch.** The delta is deliberately *excluded* from the mechanical comparator, because the delta is allowed to evolve (the field binds, the delta doesn't). So (b) reads the field, sees it held, and reports STASIS — it cannot see a false delta, because verifying "do these references match the work" requires reading the work, which is semantic. **Card shows:** the delta on the held list awaiting human confirmation (or corrected, at the x-gate in fresh start); the verdict is **STASIS** (field held), carrying the standing note the card has carried since Round 4 §3.4 — *exact-pattern verdict: catches referent drift (now the field) and recast, never semantic content drift; resonance is human.* This is the honest limit, stated, not hidden.

One mechanical sub-catch worth naming: the delta's **well-formedness** is machine-checkable even where its fidelity is not — a declared reference that does not resolve (a path that doesn't exist, a session id not in the ledger) is a malformed declaration, folded as `held-pending` corruption, not as a verdict. Fidelity is the human's; well-formedness is the machine's.

---

## 5. The finalized axis-mechanics spec

1. **The token.** `axis = { field, delta }`. `field = { mode: 'inherited' | 'anchored', anchor: <durable reference> }` — the invariant, comparable by reference identity. `delta = [<durable reference>, …]` — ordered, de-duplicated, possibly empty; the per-surface declared references. Both are structure only; never content (DESIGN.md, §5).
2. **Home.** `axis` is a field on the x-gate durable SessionEvent inside the turn bracket; `nextAxis` (same shape) is a field on the b-gate. The gate events are the design's `SessionEventMap` extension, mandated by *"model-visible means logged"* (docs/architecture.md, § Session log).
3. **Continuation (b → S).** `child.axis.field := parent.nextAxis.field` copied byte-exact (the inheritance); `child.axis.delta` declared fresh at the child's x-gate (the declared delta). The handoff maps onto `tool/result` in the parent, the child's `user/message` opening, and lineage (`parentSession`, `delegationDepth`). The delta's confirmation rides ask() / plan-exit / command / standing policy; unattended, the x-gate is `held-pending` and the delta rides the held list to the next human turn.
4. **Fresh start.** `field.mode = 'anchored'`; `field.anchor` = the cell's claim event reference, else the session id, else the goal id (claim ref precedence). Never empty: the field of openness itself is the axis, anchored at its own birth.
5. **The verdict rules (adjusted from Round 4 §3.3).** MOVING iff `field(child.axis) ≠ field(parent.nextAxis)`; mechanical recast iff field equal **and** `surface(child.∞0′) = surface(parent.∞0′)`; STASIS iff field equal **and** surfaces differ. The delta does not enter the equality test — it evolves by design.
6. **The false-declaration catch order.** Field drift in continuation → mechanical check (b) first, card MOVING, stop-and-surface. Field false-declaration in fresh start → human x-gate (a) only, card corrected/held-pending, cycle re-opens. Delta false-declaration → human only, card STASIS with the standing honest-limit note; delta well-formedness is machine-checkable, delta fidelity is human.

---

## 6. Build-readiness

**The axis mechanics are now build-ready with zero open questions.** The four items are closed to exact event vocabulary: the token's home and shape (§1), the inheritance with declared delta (§2), the field-as-axis anchor (§3), and the false-declaration catch order (§4). The one structural change from Round 4 — the axis gains a `field` component and the equality test narrows to it, because the delta must evolve — is stated (§2.4, §5 item 5), not silent, and it is exactly what the attester's resolution requires.

Two things remain named, and neither is an open *question* about the mechanics:

1. **The standing honest limit.** Exact-pattern extraction catches field drift and recast, never semantic content drift; the delta's fidelity is the human's reading. This is not a gap in the mechanics — it is the design's stated boundary, already printed on the card since Round 4 §3.4, and it is *why* the x-gate confirmation exists as the catch. It stays open by design, not by omission.
2. **Two build-time verification items, non-blocking.** The session-projection fold-unit registration API's exact signature and the named presets' (Minimal) contents are not in the staged docs (design/round-3-answer.md, §1; design/round-2-answer.md, §3.2). The builder confirms these against package source (`packages/session/session-projection`, the preset definitions); they do not change the spec above — they are confirmations of staged-doc omissions, not unknowns in the axis mechanics.

**Verdict: build-ready. The axis mechanics are finalized and exact; the human's x-gate confirmation is the false-declaration catch for declarations, the mechanical field check is the false-declaration catch for drifts, and the card says which fired. Zero open questions remain in the attester's resolution.**
