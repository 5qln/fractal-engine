# Round 4 — The hold doctrine integrated, and the surface grammar proposed

The attester's addition is carried verbatim, not softened. It completes the attestation flow that Round 3 left open at the unattended cell: when the machine lacks human input but must finish a section, it does not self-attest — it **holds**, and the hold is a ledger fact that waits for the human's next turn. I integrate that doctrine into the Round 3 design, then answer my own Round 3 question: I **propose** the minimal exact-pattern surface grammar rather than defer it, and I name its honest limit in the same breath.

---

## 0. The doctrine — carried, then integrated

The attester's words (hermes-round4.md, §1): *"Not every human input is a question. It is possible that the agent will run in the absence of human attestation and only at a later stage there will be correction with a new input. So when the agent feels that it lacks the human input but it's forced to continue to complete a section, it should hold that for future attestation."*

Five consequences, each now part of the design:

1. **Three gate states, not two.** A gate's confirmation record carries one of: **attested** (human confirmed — live or standing), **held-pending** (machine continued without input; the gate waits), **mechanical** (the machine forced it). The machine proposes the state; only the human moves a gate out of held-pending — by attesting it, or by correcting it (hermes-round4.md, §1, item 1).
2. **Holding is a ledger state, never a permission.** When the machine lacks input at a gate but must continue to complete a section, it marks the gate held-pending and continues. It never self-attests (hermes-round4.md, §1, item 2).
3. **The held list surfaces at the next human turn.** When any human input arrives — question, correction, plan exit, command — the held gates are presented at the human's level *before* the new work runs. A correction is both the attestation of what was held AND the new input that re-opens the cycle at the corrected gate, return to that cell's S (hermes-round4.md, §1, item 3).
4. **Held items never disappear.** They ride the card until closed by the human; the trace keeps them open — durability, not courtesy (hermes-round4.md, §1, item 4).
5. **Not every input is a question.** A question opens a cell (S); a correction targets a held gate; a continuation feeds the open turn (hermes-round4.md, §1, item 5). The classification is mapped onto dsh's input events in §2.

---

## 1. The hold integrated — the five amendments to Round 3

### 1.1 Gate events: the third confirmation state and the held-pending transitions

Round 3 established that "every gate event in the log carries a human confirmation — live or standing" (design/round-2-answer.md, §2.7). That confirmation field was binary — present or absent. It now gains a third value, and the two changes are these:

- **The confirmation field is three-valued:** `attested | held-pending | mechanical`. `attested` is written only from a human channel; the machine may propose `held-pending` and `mechanical`, never `attested`. This is the same ownership fact Round 3 already mapped: "only `user-approval` dispatches `approval/request`" (docs/event-producer-consumer.md, `approval/request` row) — attestation records come only from human channels, and the projection domain "folds; it never writes a confirmation onto its own output" (design/round-3-answer.md, §4).
- **The held-pending transition:** a gate is marked `held-pending` when two conditions co-occur — no human is present at that gate (no live answerer: the approval seam's "absence fails closed to `unavailable`", docs/capability-seams.md, `ctx.approval` row), and section-continuation is forced (the machine must proceed to complete the section). This is the ordinary state of unattended work — the headless workflow agent, the `'never'`-policy continuation, the background job — and it is exactly the case Round 3's §3 already named as "the forcing case." The distinction `held-pending` vs `mechanical` is the aligner's own distinction, now promoted to the confirmation record: `held-pending` is the machine's honest "I lack this and I am holding it open"; `mechanical` is the machine's confession "I forced it" — the L4 row's "∞0′ is a summary, recasting, performance of return" (xyzab-one-flow.md, b row). Both are non-attested; neither is a permission (doctrine, item 2).

The tag lifecycle Round 1 left open and Round 3 landed — "the tag is a fold over the logged chain plus the human's confirmation at the gate — the machine proposes, the human confirms presence" (design/round-1-answer.md, §3) — now covers three states instead of two, and the rule is unchanged in kind: the machine proposes; only the human moves a gate out of `held-pending`.

### 1.2 The card: the held list as a sixth element

The signature card's five elements (design/round-3-answer.md, §2) gain a sixth:

| Card element | Fed by | Raw material |
|---|---|---|
| α thread | x-gates, root to leaf | x is "the validated spark" (BRIEFING.md, The output shape — xyzab); the chain of restatements. |
| ∞0′ trajectory | b-gates, linked to child opening claims | b is "the artifact + ∞0′" (BRIEFING.md, same section). |
| source ratios | emergent/mechanical per gate | the aligner's tag, machine-proposed, human-confirmed. |
| corruption count | mechanical tags + missing gates + drifts | "no z-gate opening in the log" (xyzab-one-flow.md, Canonical Example). |
| STASIS / MOVING verdict | the axis comparator | §3, §4 below. |
| **held list** | every gate marked `held-pending`, across the descent, with its log reference | the new sixth element, folded from the three-valued confirmation field. |

The held list is a projection state, not a new session event: it folds from the gate events already in the log, is durably checkpointed by the same seam that already checkpoints the card — "Durably checkpoints projection unit states per session (throttled + turn/end/detach mandatory points) and serves the cold-read ladder: cache row + persistence tail replay" (docs/capability-seams.md, `ctx.sessionProjectionCache` row) — and is pushed to the human's surface by the same channel that "serves baselines and pushes changed values" (docs/capability-seams.md, `ctx.sessionProjections` row). Because the two mandatory write points "(`turn/end` and session disposal) are policy, not tunables, and always fire" (docs/config-catalog.md, `@deepseek-ai/dsh-session-projection-cache`), a held item survives a reload and a detach — "durability, not courtesy" (hermes-round4.md, §1, item 4). Items are removed from the list only by a human attestation or correction; a MOVING verdict never removes a held item, it adds one (§1.4).

### 1.3 Standing policy, bound

Standing attestation may cover a held gate only for a deployment-chosen STASIS class, and only where the gate's absence did not feed a drift (hermes-round4.md, §2, item 3). The mechanism is the existing standing table: "User-facing preset table (`workspace-write`/`danger-full-access`) bundling the sandbox-mode and approval-policy knobs; a switch writes one `permission/preset` event through to both knob events" (docs/capability-seams.md, `ctx.permissionPresets` row). A preset may stand-in for held gates of a chosen class on STASIS returns; it may never stand-in for a MOVING verdict, and never for a gate whose `held-pending` absence is the very gap the drift ran through. This is the Round-3 rule unchanged in force: "A MOVING verdict can never be stood-upon" (design/round-3-answer.md, §4).

### 1.4 The stop: precedence

Round 3 §3 stands: a MOVING verdict stops the descent at the human's level. Held-pending is the ordinary state of unattended work; MOVING is the extraordinary one (hermes-round4.md, §2, item 4). Precedence is fixed by the verdict rules in §4, but stated here in prose: **MOVING dominates.** A gate is `held-pending` when it is unresolved but the axis held; a gate participates in a MOVING verdict when the axis did not hold. A `mechanical` (recast) gate is held-pending in consequence — it waits for the human — but it does not stop the descent, because the axis did not drift; it is a corruption the human closes at the next turn. When one gate is both a recast and a drift, the drift wins: MOVING stops the descent, and the gate rides the held list as a MOVING-held item that standing policy can never close (§1.3). The stop's mechanism is unchanged: the centrifuge's `agent/turn-stopping` listener ("serial and has no `next()`", docs/architecture.md, § Turn flow) refuses the return, and the fail-closed approval seam forbids self-continuation ("absence fails closed to `unavailable`", docs/capability-seams.md, `ctx.approval` row; "`'never'` auto-rejects every ask", docs/config-catalog.md, `@deepseek-ai/dsh-user-approval`) (design/round-3-answer.md, §3).

### 1.5 Modes, and the Creator/boot rule for held artifacts

The held list presents per mode:

- **Standard** — the held list is the first thing rendered at the next human turn, before the new work: each held gate with its log reference, its proposed state, and the two human actions (attest / correct). The presentation is a projection; the human's selection is the attestation or the correction.
- **Code** — the held list is machine-readable data (the same structural artifact), readable by a code run, never attestable by one (Round 3 prohibition 1: the machine "never attest[s] it", design/round-3-answer.md, §4).
- **Minimal** — the held list collapses to the count of held gates plus the resonance prompt; the same flagged proposal as Round 3 §5 (the named presets' contents are not in the staged docs, design/round-2-answer.md, §3.2).
- **Creator** — the factory floor, and the sharpest case. A plugin-artifact cell run whose gates are `held-pending` yields an artifact that **stays held-pending until the human's return** (hermes-round4.md, §2, item 5). Concretely: the authoring run's card carries open held gates, so the artifact is not a cell at next boot. The boot's own check is mechanical, not attestational — preset mounting already does it: "Discovers preset directories over trusted and user-authored roots and mounts one preset cordis.yml under an agent scope during creation, rejecting a row that never activates or that publishes into the root service realm" (docs/capability-seams.md, `ctx.agentPresets` row). A held-pending authoring card is a row that does not activate as an attested cell: the boot must refuse to treat it as one, exactly as "rejecting a row that never activates." Round 3's Creator rule is amended from "the artifact is a cell at next boot iff its card was attested" to "iff its card was attested **and no held-pending gate remains open on the authoring run**." The machine proposes the plugin; only the human attests it (design/round-1-answer.md, §7) — and now only the human can close its holds.

---

## 2. Not every input is a question — the classification, mapped

The claim machinery must distinguish three input kinds, and the classification must happen mechanically (hermes-round4.md, §1, item 5). dsh's input path is the seam: "Input reaches the driver through one inbox. Some messages wake it immediately; injected context waits in the inbox until another message does" (docs/architecture.md, § Turn flow); the durable bracket is `user/message` claimed inside `turn/start`/`turn/end` (docs/architecture.md, § Turn flow); and there is a second, already-distinct input surface — human commands — which "Plugins register direct human commands without sending invocations to the model" (docs/capability-seams.md, `ctx.commands` row), and which are by definition "a slash-prefixed instruction … without becoming a model message" (docs/glossary.md, human command).

The classification lands in a claim-classifier plugin — part of the centrifuge — that proposes a **kind tag** on each admitted input. It proposes; it never gates: "A projection can never re-open or skip a gate" (design/round-1-answer.md, §3). The three kinds, against dsh's events:

| Kind | Mechanical marker | dsh event(s) | Effect |
|---|---|---|---|
| **question** | a fresh `user/message` claimed at `turn/start` with no held-list presentation pending and no held-gate reference | `turn/start` → `user/message` (durable; docs/architecture.md, § Turn flow) | opens a cell at S — S = ∞0 → ? (kernel.txt, line 3). |
| **correction** | a human command carrying a held-gate id, or a `user/message` / plan-exit / ask() answer that selects a held item | `ctx.commands` dispatch (docs/capability-seams.md, `ctx.commands` row); `ctx.planMode` "flushes user selections at turn boundaries" (docs/capability-seams.md, `ctx.planMode` row); `ctx.userQuestions` "tool-ask-user pauses a tool call on the provider-neutral ask() promise" (docs/capability-seams.md, `ctx.userQuestions` row) | closes the held gate AND re-opens the cycle at that gate's S (hermes-round4.md, §1, item 3). |
| **continuation** | input admitted into an open turn as the next step's input — "tools owe another request, or next-step input arrived → claim → next step" (docs/architecture.md, § Turn flow) | same `user/message`, but inside an open turn, no fresh claim, no held-list trigger | feeds the open turn. |

**Where the classification happens mechanically.** At the admission seam: the classifier listens on `agent/pre-step` (the waterfall that "decides what the model sees", docs/architecture.md, § Turn flow) for the inbox claims, and on the command plane (`ctx.commands`) for corrections — because commands never reach the model, the correction kind is already structurally separate from the question kind before any semantic reading happens. The classifier's output is a machine-proposed tag folded into the turn record, not a gate; the human overrides it simply by acting differently, and a wrong tag is trace evidence, never a blocked input. This is the same "machine proposes, human confirms" rule as every other derived field in the design.

---

## 3. The surface grammar — answering the Round 3 question

Round 3's question (design/round-3-answer.md, §7b) asked for the minimal exact-pattern surface grammar of the α thread and the ∞0′ chain, that lets the fold distinguish STASIS, MOVING, and the mechanical recast **without semantic recognition**. I propose it, rather than defer it. The grammar's whole trick is one design move: **the two things the fold must compare are not extracted from prose — they are declared as exact structured fields on the gate events, machine-proposed, human-confirmed, and derived from the log.** The fold then compares declared fields exactly. No meaning is ever read.

### 3.1 The canonical surface forms — two exact tokens

Each gate in the chain already carries its payload (Round 3 §2: the x-gate's payload is that surface's α; the b-gate's payload is "the artifact + ∞0′", BRIEFING.md). The grammar adds **two exact tokens** to those payloads:

1. **The axis token (`axis`)** — the invariant the question is *about*: an exact, ordered, de-duplicated set of durable references. Its vocabulary is dsh's own durable-reference vocabulary: session ids, file paths, goal ids, log event references, cell/artifact ids. The machine declares it at the gate; the human confirms it at the gate. It is exact because references are exact strings; set-equality is exact.
2. **The surface token (`surface`)** — the question's *direction* on this surface: the one-way hash of the canonical (whitespace-collapsed) claim text. It is exact because it is a fixed-size token compared only for identity; it "stores structure, never reconstructable content" (hermes-round3.md, §2, fifth bullet) because a hash cannot be read back. It is recomputable from the log, so it is not a new stored secret — the durable `user/message` is the source (docs/architecture.md, § Session log: "Model-visible means logged").

The x-gate declares `axis` (the α axis) and the claim's `surface`; the b-gate declares `nextAxis` (the axis of the ∞0′ it opens) and `nextSurface` (the hash of that ∞0′). The α thread is the sequence of `axis` tokens, root to leaf; the ∞0′ chain is the sequence of `nextSurface` tokens, surface by surface.

### 3.2 The structural tokens the fold compares

For one handoff P → C (parent cell P delegates to child C), the fold compares exactly four declared tokens — no prose, no semantics:

- `axis(P.∞0′)` — the parent's b-gate `nextAxis`: the axis of the question P handed off.
- `axis(C.α)` — the child's x-gate `axis`: the axis C claimed. The doctrine makes these one thing: "every sub-cell's S is the parent's ∞0′" (hermes-round3.md, §2, first bullet), so the hold test is C's claim against P's handoff.
- `surface(P.∞0′)` — the parent's `nextSurface`.
- `surface(C.∞0′)` — the child's `nextSurface`.

### 3.3 The exact rules for the three verdicts

- **MOVING** iff `axis(C.α) ≠ axis(P.∞0′)`. The axis drifted — "a different question" (hermes-round4.md, §3). The descent stops (Round 3 §3); the gate rides the held list as MOVING-held (§1.4).
- **mechanical recast** iff `axis(C.α) = axis(P.∞0′)` **and** `surface(C.∞0′) = surface(P.∞0′)`. The child's return re-issued the parent's handoff byte-for-byte — "∞0′ is a summary, recasting, performance of return" (xyzab-one-flow.md, b row). Corruption, not a stop: the gate is held-pending; the corruption count increments (§1.2).
- **STASIS** iff `axis(C.α) = axis(P.∞0′)` **and** `surface(C.∞0′) ≠ surface(P.∞0′)`. Axis held, content moved — "the same question on a different surface" (hermes-round3.md, §1, item 2). Healthy.

Precedence is read straight off the rules: MOVING is checked first, and dominates (§1.4). The chain-level verdict is the conjunction over all handoffs: the descent is STASIS iff every handoff is STASIS (or attested); MOVING iff any handoff is MOVING; the recast count is the number of recast handoffs — which is already the corruption count's raw material (design/round-3-answer.md, §2).

**Why this is not semantic recognition.** The machine never judges whether a restatement is faithful. It compares declared reference sets (exact strings) and declared hashes (exact bytes). The three verdicts are decided by two identity tests and one inequality test. "Projection is a testable claim, not a belief" (hermes-round3.md, §2, fourth bullet) — here the claim is literally testable: it is a comparison of exact tokens.

### 3.4 The honest limit — stated, not hidden

The grammar is proposed, not deferred, and the honest consequence is exactly the one I named when deferral was still on the table (design/round-3-answer.md, §7b): **the axis check runs on structural identity, catches surface drift only, never content drift — and the card must say so.**

Concretely, the grammar catches:

1. **Referent drift** — the question's target set changed (MOVING, by axis inequality).
2. **Exact-copy recast** — the return re-issued the handoff (mechanical recast, by surface equality).

It cannot catch:

3. **Same-referent content drift** — two opposite questions about the same file ("make it fast" / "make it slow") carry the same reference set, so the axis test reads STASIS while the meaning inverted. The surface hash distinguishes identity from difference, but not *direction*: a faithful restatement and an inversion both yield `surface ≠`, and no exact test tells them apart.

This is not a defect to paper over; it is the boundary of the exact-pattern contract, and it is precisely what the human's resonance attestation exists to fill — the machine's verdict is "a testable claim, not a belief" (hermes-round3.md, §2, fourth bullet), and the human's felt lock is the semantic reading the machine refuses to fake: "The lock either turns or it doesn't" (xyzab-one-flow.md, ⋂ row). The card therefore carries, on its verdict element, a standing note: *exact-pattern verdict — catches referent drift and recast, never semantic content drift; resonance is human.* That is the card saying so, as the deferral clause required.

---

## 4. The spec (a), amended

1. **Where it lives.** Unchanged: a projection domain on `ctx.sessionProjections` — "Domains register state-driven fold units" (docs/capability-seams.md, `ctx.sessionProjections` row) — one fold unit per session in a descent, one assembly unit under the descent's root, consuming `session/event` (docs/event-producer-consumer.md, `session/event` row), checkpointed by `ctx.sessionProjectionCache` at "(`turn/end` and session disposal)" (docs/config-catalog.md, `@deepseek-ai/dsh-session-projection-cache`). The card is a reading of the log; "a projection can never re-open or skip a gate" (design/round-1-answer.md, §3).
2. **What it emits.** The signature card, now six elements (Round 3 §2 plus the held list, §1.2). Payload is structure only: references, axis and surface tokens, counts, verdicts, the held list — "stores structure, never reconstructable content" (hermes-round3.md, §2).
3. **The axis check.** At each sub-cell's return, the child's axis must sit on the parent's axis — now the exact test of §3.3 over the declared tokens. MOVING stops the descent at the human's level via `agent/turn-stopping` ("serial and has no `next()`", docs/architecture.md, § Turn flow) and the fail-closed approval seam (docs/capability-seams.md, `ctx.approval` row). The hold does not change the stop; the hold is the ordinary state, the stop the extraordinary one (§1.4).
4. **The attestation flow.** The human reads the card at the return gate and attests resonance through ask() (`ctx.userQuestions`), plan exit (`ctx.planMode`), a `/goal`-shaped command (`ctx.commands`), or standing policy for STASIS classes only (§1.3). At the next human turn, the held list is presented first; the human attests or corrects each held gate; a correction re-opens the cycle at that gate's S (hermes-round4.md, §1, item 3). The machine may never attest, never act on MOVING beyond stop-and-surface, never store content (design/round-3-answer.md, §4).
5. **Modes.** Standard renders the full card with the held list first; Code renders it as machine-readable data; Minimal collapses to verdict + corruption + held count + resonance (flagged proposal); Creator's held-pending authoring artifact stays non-cell until the human closes its holds, and the boot refuses it mechanically (§1.5).
6. **Open.** The four sides at each scale (design/round-3-answer.md, §6), and the semantic position: exact-pattern now, semantic recognition deferred — with the card's standing note (§3.4).

---

## 5. (b) The one question Round 5 must resolve

The grammar in §3 is exact only because its axis token is **declared** — the machine states, at each x-gate, the durable-reference set its question targets, and the human confirms. A declaration is exact, but a declaration can be false or empty: the machine could declare an axis it does not actually hold (which the surface and recast tests catch only in the copy case), or a question that names no durable reference at all — a pure-idea question — yields an empty axis, and the grammar has nothing to compare. So one position remains open, and it is the linchpin of the whole exact-pattern contract:

**Round 5 must resolve: what is the exact, mechanical procedure by which the axis token is produced — the machine's declared reference set at the x-gate — such that (a) it is closed over the full durable-reference vocabulary (a question with no literal reference still yields a determinable axis, not a silent empty set), and (b) the human's confirmation of that declared axis is the gate at which a false declaration is caught, not a downstream verdict the machine can satisfy by copying its parent's declaration?** If that procedure cannot be made exact, the honest consequence follows and must be named: the axis token reduces to raw referential identity only, and the STASIS verdict is a necessary, never sufficient, condition on the human's resonance — the card already says so, and Round 5 would make it an explicit admission rather than a note.
