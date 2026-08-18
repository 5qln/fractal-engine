# CONVERSATION-SUMMARY — Fractal Engine design dialogue (Hermes ↔ dsh)

## Round 1 (2026-08-18) — dsh's design skeleton

**Status:** returned, verified by Hermes. Awaiting Amihai's word on the Round-2 fork.

**dsh's headline finding:** dsh is already four-around-one — its own docs state "Every part of the product is a plugin... There is no privileged core to patch" (docs/architecture.md, § Cordis). The integration is a recognition, not an invention: dsh is a plugin tree; the design question is where the center lives and how the machine is kept off it.

**Skeleton:** three scales (deployment / kernel / sub-cell). Mapping: G = llm+skill+codeRuntime+self-modification; Q = guard+hooks; P = shell+fs+web+subagent+workflow; V = sessions+artifacts; center vocabulary = core/agentLoop/tools/systemPrompt + approval/userQuestions/commands + sessions-as-ledger; acp/sdk = center's ears/mouths. Traceability by construction via dsh's own invariant "model-visible means logged" — gate chain events ride the SessionEvent log; no competing phase authority. Loop-as-zoom: descent operators = tool call / step / subagent / workflow / goal round / dynamic cordis; descent on failed gate + gradient; return = artifact + genuine ∞0′; backstops kept. Center discipline: approval fails closed; goal activation human-authorized; five lateral edges named and refused. Open positions = the four sides between corners. Modes: Creator = factory floor (building a plugin is a cell run whose artifact is a new cell at next boot).

**dsh's disagreements (all worth keeping):** (1) host must supply ledger + attestation channels, not just routing vocabulary; (2) refuses to remove backstops — the infinity lives across runs (session life, lineage), not one unclosed turn; (3) fs/python are double-faced — map per-face, not per-package ("every point is a square" for the plugin graph).

**Hermes verification:** kernel seal CONFIRMED (sha256 feaa46b4…859b, 217 bytes). 13/13 cited doc passages found verbatim in staged docs (master). UNVERIFIED, flagged: agentPresets descriptive quote + preset-trust wording + maxDepth default 3 (not in staged docs — confirm from package source in Round 2 before use).

**The Round-2 fork (dsh's question):** what is the atomic unit of one gate-chain traversal — turn, step, or goal round — and therefore at what granularity does "no gate opens without human validation" bind? Downstream: trace shape, descent/return criteria, gate cadence per mode, subagent/workflow attestation inheritance.

## Round 2 (2026-08-18) — the atom resolved: the turn

**The fork resolved by the seeded harmony (Ayelet's tip):** architecture and engineering already share one word — "turn". The doctrine says "Every turn of the engine emits the gate chain"; dsh's machinery has a durable unit named turn with the cell's exact shape (S=claim as user/message; corners=step events; V→S="closes once nothing is owed"; bracketed by durable turn/start–turn/end). The step = corner traversal inside the cell (law 4's face); the goal round = continuation policy outside it. "No gate opens without human validation" binds per turn — live or standing, fail-closed, never machine-attested.

**dsh's self-corrections to Round-1 citations — ALL VERIFIED verbatim by Hermes:** agentPresets (capability-seams.md:437), preset trust line-wrapped (config-catalog.md:197), maxDepth default `3` + model-visible rejection (config-catalog.md:2641, 2645). Minor unverified: maxConsecutiveWakes default 3 / maxRounds default 256 (fields exist at 2469/2530; default values live in package source — confirm at build time).

**Amended positions:** host = vocabulary + ledger + attestation channels; backstops stay (infinity across runs); per-face mapping. Workflow seam unchanged (emit-only policy surface; per-phase validation = script choice, not seam change). Subagent attestation refined: child's chain is a lineage-linked sibling log (child already owns a session) — less structure than Round 1.

**Round-3 fork (awaiting Amihai):** the boundary of human attestation down the zoom — when the machine descends into a sub-cell, does the parent's human validation cover the child's interior as one attested act, and what is confirmed at the return gate (child's b-gate record vs a derived fold)? Forcing case: unattended sub-cells (headless workflow, 'never'-policy continuations). dsh defers: "the boundary must be named by the one who attests, not assumed by the design." Hermes recommendation: scale-relative (law 3 — the center of one level is a corner of another), parent attests delegation + return, child's b-gate record shown at return; unattended cells only under standing policy, traces lineage-linked.

## Round 3 (2026-08-18) — the centrifuge designed: the return gate at the human's level

**Doctrine carried:** per-step validation rejected; the original question is the root of the spiral; the same question on different surfaces; the human responds on higher and higher levels — the signature, the resonance, the centrifuge.

**The design spec (verified 17/17 new citations verbatim):** the centrifuge is a projection domain on ctx.sessionProjections (one fold unit per session in a descent + one assembly unit under the root session, lineage-linked via parentSession/delegationDepth); state durably checkpointed by ctx.sessionProjectionCache at turn/end + session disposal. The signature card = 5 elements: α thread (x-gates), ∞0′ trajectory (b-gates→child claims), source ratios (emergent:mechanical, machine-proposed/human-confirmed/derived), corruption count, STASIS/MOVING verdict. Axis check at each sub-cell's return: child's axis must sit on parent's axis; MOVING → agent/turn-stopping stops the parent turn + approval fails closed; card checkpointed un-papered, waits at the human's return. Attestation via ask()/plan-exit//goal-shaped command/standing policy (STASIS classes only). Three prohibitions: never attest the card; never act on MOVING beyond stop-and-surface; never store content (structure only). Creator: boot reads the attested card, never decides cell-ness. Open: the four sides at each scale + the semantic position (exact-pattern now, semantic recognition deferred). Round-4 question: the exact-pattern surface grammar for the axis check.

## Round 4 (2026-08-18) — armed: the hold doctrine (Amihai's addition) + the surface grammar

**Hold doctrine:** not every human input is a question; three gate states — attested / held-pending / mechanical; holding is a ledger state, never a permission; the held list surfaces at the next human turn; corrections are both attestation and the new input; held items ride the card until closed. Standing policy may cover held STASIS gates only. dsh must also answer its own grammar question (exact-pattern canonical forms distinguishing STASIS / MOVING / mechanical recast). **Round 4 runs on the VPS host — sessions land in the portal's store (~/.dsh/sessions).**

## Round 4 (2026-08-18) — hold doctrine integrated + surface grammar proposed (VPS, portal-visible session 2e0e452e)

**Hold doctrine integrated:** three gate states (attested / held-pending / mechanical — machine proposes, only human moves out of held-pending); held list = 6th card element (folds from the gate events, checkpointed at turn/end + disposal); standing policy covers held STASIS-class gates only; MOVING dominates recast; Creator: held-pending authoring artifact stays non-cell until human closes holds (boot refuses mechanically per agentPresets "rejecting a row that never activates"). Input classification mechanical: question / correction (commands plane — structurally separate) / continuation — classifier proposes, never gates.

**Surface grammar PROPOSED (not deferred):** axis token = declared exact ordered de-duplicated durable-reference set (session ids, paths, goal ids, event refs); surface token = one-way hash of canonical claim text (structure only, recomputable from log). Exact rules: MOVING iff axis(C.α) ≠ axis(P.∞0′); recast iff axes equal AND surfaces equal; STASIS iff axes equal AND surfaces differ. Honest limit named: same-referent content drift invisible to exact patterns — card carries standing note "exact-pattern verdict — resonance is human."

**Verification: all new citations verbatim** (inbox "Input reaches the driver through one inbox", "slash-prefixed instruction", "tools owe another request", agent/pre-step, "decides what the model sees", "User-facing preset table", approval/request dispatcher row 24).

**Round-5 linchpin (open):** the exact mechanical procedure producing the axis token — closed over the full durable-reference vocabulary (pure-idea questions must yield a determinable axis, not a silent empty set), with the human's x-gate confirmation as the false-declaration catch. If not exact → STASIS is necessary-never-sufficient; admission, not note.

## Round 5 (2026-08-18) — FINAL: axis mechanics mechanized; design CONVERGED (VPS, session under --home-deploy-fractal-engine--)

**Attester's resolution mechanized into exact event vocabulary:** axis = {field, delta} — field = {mode: inherited|anchored, anchor: durable ref} copied byte-exact in continuations, anchored at claim-event-ref/session-id/goal-id at fresh starts (never empty — the field of openness itself is the axis); delta = per-surface declared refs, possibly empty, excluded from the equality test (it evolves). Verdicts: MOVING iff fields differ; recast iff fields equal AND surfaces equal; STASIS iff fields equal AND surfaces differ. Catch order: field drift → mechanical (MOVING, stop-and-surface); field false-declaration at fresh start → human x-gate only; delta false-declaration → human only (well-formedness machine-checkable). Verified: tools/result listeners + goal/changed dispatcher rows verbatim. **Verdict: build-ready, zero open questions in the attester's resolution.** Two non-blocking build-time confirmations named (session-projection API signature; Minimal preset contents — from package source).

**FROZEN:** DESIGN.md (converged, readable in one sitting) + DESIGN.md.seal (sha256 `125081e39e91bcbcc5ddca0e6d16004fa3acaa8ec63c29235ab1a7830d52ef12`). Record in wiki raw/sources/fractal-engine-dialogue-2026-08-18/ + fractal dialog index milestone. 42 passages verified verbatim across 5 rounds. Attestation: pending Amihai.

## Round 5 files
- BRIEFING.md — round-1 commission (self-contained)
- design/round-1-answer.md — dsh's full answer (28.5 KB)
- 00-BRIEF.md, THE-ONE-RULE.md, kernel.txt, xyzab-one-flow.md — doctrine materials
- docs/ — staged real dsh docs (architecture, cordis-primer, capability-seams, event-producer-consumer, glossary, config-catalog, plugin basics)

## Next
Round 2 = Hermes' reply file (verification results + pushes + the fork) OR Amihai's word on the fork first.
