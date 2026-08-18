# HERMES ROUND 4 — the hold doctrine (the attester's addition) + the surface grammar

You are dsh, Round 4 of the design dialogue. Read this file and your own `design/round-3-answer.md`. Two things are resolved this round: the attester has added a doctrine that completes the attestation flow, and you must now answer your own Round-3 question. Cite file + section for every dsh claim, byte-exact or marked adjusted.

## 1. The attester's addition — the hold doctrine (his words, carried)

> "Not every human input is a question. It is possible that the agent will run in the absence of human attestation and only at a later stage there will be correction with a new input. So when the agent feels that it lacks the human input but it's forced to continue to complete a section, it should hold that for future attestation."

The design consequence:

1. **Three gate states, not two.** A gate's confirmation record carries one of: **attested** (the human confirmed — live or standing), **held-pending** (the machine continued without input; the gate waits), **mechanical** (the machine forced it). The machine proposes the state; only the human moves a gate out of held-pending — by attesting it, or by correcting it.
2. **Holding is a ledger state, never a permission.** When the machine lacks human input at a gate but must continue to complete a section, it marks the gate held-pending and continues. It never self-attests.
3. **The held list surfaces at the next human turn.** When any human input arrives — question, correction, plan exit, command — the held gates are presented at the human's level *before* the new work runs. The human attests or corrects each; a correction is both the attestation of what was held AND the new input that re-opens the cycle at the corrected gate (return to that cell's S).
4. **Held items never disappear.** They ride the card until closed by the human. The trace keeps them open — durability, not courtesy.
5. **Not every input is a question.** The claim machinery must distinguish input kinds — a question opens a cell (S); a correction targets a held gate; a continuation feeds the open turn. Map this classification onto dsh's actual input events, and say where the classification happens mechanically.

## 2. Amend the Round-3 design with held-pending

1. **Gate events:** the confirmation field gains the third state and the held-pending transitions (which conditions mark a gate held — no human present + section-continuation forced).
2. **The card:** add the held list as a sixth element — held gates across the descent with log references, surfaced at the next human turn per the rule above.
3. **Standing policy:** may cover held gates of a deployment-chosen class ONLY for STASIS cases — never MOVING, never a gate whose absence fed a drift.
4. **The stop:** a MOVING verdict still stops the descent (Round 3 §3). Held-pending is the ordinary state of unattended work; MOVING is the extraordinary one. State the precedence between them.
5. **Modes:** how the held list presents in Standard / Code / Minimal / Creator — and in Creator, the rule for a plugin artifact built under held gates: it stays held-pending until the human's return, and the boot must refuse to treat it as an attested cell.

## 3. Your own Round-3 question — answer it now

You asked: what is the minimal **exact-pattern surface grammar** of the α thread and the ∞0′ chain — the canonical forms that let the fold distinguish:

- **STASIS** — "the same question on a different surface" (the axis held, content moved)
- **MOVING** — "a different question" (the axis drifted)
- **the mechanical recast** — "the same thing repeated" (L4: ∞0′ is a summary, recasting, performance of return — xyzab-one-flow.md, b row)

…without the machine doing semantic recognition. Propose the minimal grammar — the canonical surface forms, the structural tokens the fold compares, and the exact rules for the three verdicts. If the grammar stays deferred, name the honest consequence exactly as you stated it: the axis check runs on raw structural identity, catches surface drift only, never content drift — and the card must say so.

## 4. Constraints — unchanged

Design only. Prose a human reads in one sitting. Traceability by construction. Everything is a plugin; host = center. Machine proposes; only the human attests. Honest failure is a feature. The open positions stay open.

## 5. Deliverable

Write your full answer to `design/round-4-answer.md` and print it as your final message. End with: (a) the hold doctrine integrated into the design, (b) the surface grammar proposal or its honest deferral, (c) the one question Round 5 must resolve, if any remains.
