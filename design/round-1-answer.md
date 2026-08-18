# Round 1 — The Fractal Engine as dsh's deepest plugin integration

A design dialogue, not a conclusion. This is my reading of the cell applied to dsh's real architecture, my explicit answers to the five checkpoint questions with doc citations, my honest gaps, and my disagreements with the brief. It ends with the single question Round 2 must resolve first.

---

## 0. What I verified, and what I could not

I read BRIEFING.md, 00-BRIEF.md, THE-ONE-RULE.md, kernel.txt, xyzab-one-flow.md, and all nine staged docs under `docs/`. I could not run a shell on this host (the sandbox has no usable backend and no approval channel is available), so I could not recompute the kernel seal myself. I read the nine lines of kernel.txt and they match the equations quoted in the briefs verbatim; the sha256 `feaa46b4…859b` and the 217-byte count remain unverified by me. That is recorded as a gap, not passed over silently.

---

## 1. The reading: dsh is already four-around-one; it has never known its own name

The strongest fact in the architecture is the one that makes this design a recognition rather than an invention:

> "Every part of the product is a plugin, including the model adapter, the tool registry, the session log, and the agent loop itself, so every part is replaceable from configuration. … There is no privileged core to patch" (docs/architecture.md, § Cordis).

That is the cell's law — "Nothing may be added that is not a point, a square, the center, or the crossing" (THE-ONE-RULE.md, The visual DNA) — already enforced by construction. A Cordis plugin mounts beside others, contributes services (`ctx.<key>`), typed events, and reversible effects, and unloads without residue; a context is a repository of services found by key, never by import (docs/cordis-primer.md, Cordis In Five Ideas). dsh is not a host with plugins; dsh is a plugin tree. The host is a routing vocabulary.

So the design question is not "how do we pluginize dsh" — dsh is already all corners. The question is: what is the cell that the plugin tree already is, and how do we stop the machine from standing on its center.

I read the cell at three scales, because roles rotate with scale (THE-ONE-RULE.md, The laws, law 3):

- **Scale A — the deployment** (one running dsh with a human). Center S: the human — attested, never claimed. Corners: the four kernel domains. Center-serving: the routing vocabulary (ctx keys, event dispatch, the turn, the log, the attestation channels).
- **Scale B — the kernel.** Center S: the loop driver — `ctx.agentLoop`, "the one concrete loop plugin; extension packages depend on dsh-agent events and services, not on this package" (docs/capability-seams.md, `ctx.agentLoop` row). Corners: the four protocol domains (model, policy, execution, durable).
- **Scale C — any cell inside** (one plugin's life, one subagent session, one workflow run, one goal round). Center: that cell's own S, its own question. Corners: its four faces.

At every scale, the 3×3 grid has five filled positions and four open ones (THE-ONE-RULE.md, The shape). The four open positions are the four sides between adjacent corners — and they are exactly the four lateral edges the law forbids. The center discipline (checkpoint 4) and the open positions (checkpoint 5) are the same fact seen twice.

---

## 2. Checkpoint 1 — Host-as-center, everything-as-plugin

The host supplies only the center's routing vocabulary: the ctx keys, the event names and dispatch modes, the turn, the append-only log, and the human attestation channels. It decides nothing.

At Scale A, the pieces the brief lists map as follows (my mapping; each is challengeable in Round 2):

**G — Growth, `α ≡ {α'}` (the machine's generative face, everything that proposes):**
- **llm** — `ctx.llm`, the adapter seam whose stream produces candidates (docs/capability-seams.md, `ctx.llm` row). α' is generated here.
- **skill** — `ctx.skills`, the machine's growing capability set (docs/capability-seams.md, `ctx.skills` row).
- **python** — `ctx.codeRuntime` with its TypeScript/Python SDK renderer: the generation of runnable programs (docs/config-catalog.md, `@deepseek-ai/dsh-tools`).
- **self-modification** — `ctx.dynamicCordisRunner` / `ctx.cordisInspect` (tool-cordis): the tree growing its own tree — the deepest form of growth, and for that reason the one that needs Q's attestation most (docs/capability-seams.md, `ctx.dynamicCordisRunner` and `ctx.cordisInspect` rows).

**Q — Quality, `φ ⋂ Ω` (the intersection where a proposal meets the whole's interest):**
- **guard** — the policy family: `ctx.approval`, `ctx.sandboxPolicy`, `ctx.permissionPresets`, `ctx.invariants`, repeat-tool-reminder, timeout, spill-policy, fs-observation-policy (docs/capability-seams.md; docs/config-catalog.md, `@deepseek-ai/dsh-repeat-tool-reminder` etc.).
- **hooks** — the Claude Code / Codex hook bridges: external standing rules that filter proposals (docs/capability-seams.md, `ctx.shell` row — "The model-facing shell tools and hook bridges consume this seam"; docs/event-producer-consumer.md, hooks as listeners on `agent/*` and `tools/*`).

**P — Power, `δE/δV → ∇` (the arms, the gradient descent):**
- **shell** — `ctx.shell` (docs/capability-seams.md, `ctx.shell` row).
- **fs** — `ctx.fs` (docs/capability-seams.md, `ctx.fs` row).
- **web** — `ctx.web` (docs/capability-seams.md, `ctx.web` row).
- **subagent** — `ctx.subagents` (docs/capability-seams.md, `ctx.subagents` row).
- **workflow** — `ctx.workflowEngine` (docs/capability-seams.md, `ctx.workflowEngine` row).

**V — Value, `L ⋂ G → ∞` (the manifestation, the artifact with seeds):**
- **session** — the durable content of `ctx.sessions`: the run's record is the value that persists and seeds the next question (docs/capability-seams.md, `ctx.sessions` row: "Owns append-only Session instances and emits the durable session event feed").
- the workspace artifacts themselves — what `ctx.fs` writes, seen from the value side.

**Serving the center S (the routing vocabulary):**
- **core** — `ctx.agents`, `ctx.agentLoop`, `ctx.tools` (the registry and pipeline), `ctx.systemPrompt`, `ctx.scope`: the grammar of the center (docs/architecture.md, Core packages; docs/capability-seams.md).
- **session-as-ledger** — `ctx.sessions` is also the center's ledger: the log is where the traversal is written. The same store is both V (the artifact) and the ledger (the trace); the distinction is the point of checkpoint 2.
- **acp** and **sdk** — transports by which other centers speak to this one: the ACP bridge routes external agents through dsh's approval, sessions, and agents (docs/capability-seams.md, `ctx.approval` row: the ACP bridge is an answerer; docs/config-catalog.md, `@deepseek-ai/dsh-sdk-jsonrpc-server`). They are mouths and ears of the center, not corners.

**Open at Scale A:** the four sides (see checkpoint 5).

---

## 3. Checkpoint 2 — Traceability by construction, not by report

Cordis already claims attribution: every operation is a registration on a context, and every durable fact is a `SessionEvent` appended to the log (docs/architecture.md, Events and Session log). The design does not bolt a trace on top; it makes the gate chain *be* the turn record, using dsh's own invariant:

> "**Model-visible means logged.** Anything that reaches a model request must be reconstructable from the log, and a runtime invariant asserts it. This is why a new model-visible input requires a new session event: extend `SessionEventMap` and render from the log" (docs/architecture.md, § Session log).

The gates are model-visible by necessity — the machine must know where it is in the chain, or the Q-phase skip repeats (xyzab-one-flow.md, Canonical Example). Therefore each gate opening (x, y, z, a, b) is a new durable `SessionEvent` in the same vocabulary as `turn/start`, `step/start`, `assistant/message`, `tool/result`, appended by the same `ctx.sessions` machinery and persisted by the same backends (docs/event-producer-consumer.md, `session/event`; docs/capability-seams.md, `ctx.sessionPersistence` row: "Backends persist the same SessionEvent vocabulary"). The trace of a run then IS the subsequence of gate events in the log — the gate chain. Nothing is written twice; replay, fork, resume, telemetry, and the trace all derive from one stream, exactly as they do today (docs/architecture.md, § Session log).

Two consequences, both faithful to dsh:

1. **No competing phase authority.** The canonical Q-skip root cause was a `current_phase` field that competed with the gate machine (xyzab-one-flow.md). In dsh terms that field was a *projection* pretending to be a source. The fix maps onto existing machinery: the gate chain lives only in the log; any UI phase display is a state-driven projection fold of the log — precisely the `ctx.sessionProjections` pattern ("Domains register state-driven fold units", docs/capability-seams.md, `ctx.sessionProjections` row), checkpointed by `ctx.sessionProjectionCache`. A projection can never re-open or skip a gate.

2. **The emergent/mechanical tag is a derived attribute, not a report.** The learning aligner asks whether a transition was carried by the current (emergent) or forced by the agent (mechanical) (xyzab-one-flow.md, The Learning Aligner at Each Gate). Design position: the tag is a fold over the logged chain plus the human's confirmation at the gate — the machine proposes, the human confirms presence, and because the tag derives from the log it cannot be asserted by the machine without leaving trace evidence. Where exactly the derivation runs (a projection unit? a telemetry fold?) is a Round-2 detail; the invariant — no reporting layer, derivation only — is fixed by the "model-visible means logged" rule.

This is what "traceability by construction" means in dsh: the gate chain is not a report about the run; it is the run, in the same log the run already lives in.

---

## 4. Checkpoint 3 — The loop as the zoom

dsh's real loop is the turn flow, not a plan/act/observe triad: a step is one model request plus its tool calls; a turn is zero or more steps, "open[ing] before its first input is claimed and clos[ing] once nothing is owed" (docs/architecture.md, § Turn flow). The triad is a coarse view of the five-gate cycle; I map the turn flow onto the cell:

- **S** — the turn opens: `turn/start`, the question claimed from the inbox (`∞0 → ?`).
- **G** — `agent/request` → `llm/stream`: candidates generated from the latent interest (`α ≡ {α'}`); the x-gate carries the validated spark.
- **Q** — the candidate meets the whole: `tools/pre-execute` policy, `approval/request`, human validation; the z-gate carries the resonant key (`φ ⋂ Ω`).
- **P** — `tools/execute` → `tools/result`: action in the world; the a-gate carries the flow direction (`δE/δV → ∇`).
- **V** — the artifact: the tool's effect, the `assistant/message`, the durable log; the b-gate carries the artifact plus `∞0'` — and the turn closes "once nothing is owed" (docs/architecture.md, § Turn flow). Next `turn/start` is the next S.

**Where the recursion happens.** The brief says the zoom is the whole point: take any corner, and a full cell recurs inside it. In dsh mechanics the descent operators already exist, one per scale: a **tool call** (the smallest cell — pre-execute → execute → post-execute, docs/capability-seams.md, `ctx.tools` row), a **step** (the next request in the turn), a **subagent session** (`ctx.subagents` — a full child cell), a **workflow `agent()` run** (fanned cells through `ctx.subagents`, docs/capability-seams.md, `ctx.workflowEngine` row), a **Ralph round** (a fresh cell, docs/glossary.md, Ralph), a **goal round** (a same-session continuation cell, docs/glossary.md, goal round), and a **dynamic Cordis run** (the machine descending into the kernel itself, docs/capability-seams.md, `ctx.dynamicCordisRunner` row).

The descent is triggered by a gate that does not lock. When Q fails to lock (the z-gate does not feel like a click — xyzab-one-flow.md), the machine descends into Q's sub-cell: Q_s (what is the quality question?), Q_g (grow candidate framings of quality), Q_q (does the framing itself resonate?), Q_p (what gradient improves quality?), Q_v (what artifact of quality do we produce?) — continuing until the requirement is met. In dsh terms the failing gate surfaces as a policy event (an approval denial, an invariant failure, a repeat-tool-reminder, an `agent/turn-stopping` refusal — docs/event-producer-consumer.md), and the descent is a delegation or a nested step, never a lateral hop.

**The descent criterion** is the gradient itself, `P = δE/δV → ∇`: the machine keeps descending while a gate is closed **and** the effort of the sub-run is justified by the value of opening it (the best ratio, not the minimum — xyzab-one-flow.md, δE/δV). The aligner's emergent/mechanical distinction is the gradient sensor: emergent means the current carried it (∇ found); mechanical means the agent forced it (∇ is zero or negative — stop, return to S, re-enter).

**The return criterion** is `V = L ⋂ G → ∞` and kernel line 8, "No V without ∞0′": the artifact exists **and** it opens a genuinely new question, not a summary (xyzab-one-flow.md, the b-gate: "∞0′ is a summary, recasting, performance of return" = mechanical). In dsh terms: the turn closes when nothing is owed; a goal completes only when the objective is achieved (docs/glossary.md, goal); and the return must be a *new* input — the next claimed message, the next human-authorized goal round, the next schedule tick — never a self-made continuation.

**On "the zoom never ends":** I read the infinity as living across runs, not inside one. Every dsh termination is a return criterion made mechanical — turns close, goal rounds are capped (`defaultMaxGoalRounds`, docs/config-catalog.md, `@deepseek-ai/dsh-goal`), subagent depth is capped (maxDepth, default 3, docs/config-catalog.md, `@deepseek-ai/dsh-tool-subagent`), workflow runs have a runaway backstop (`maxTotalAgents`, docs/config-catalog.md, `@deepseek-ai/dsh-workflow-worker-thread`). The loop from `∞0` to `∞0′` — never the same — is the session's life and the lineage across cells (docs/glossary.md, lineage), not an unclosed turn. The backstops must stay: they are the law's return criteria in machine form.

---

## 5. Checkpoint 4 — The center discipline

The center is attested, never claimed; nothing may stand on it (THE-ONE-RULE.md, law 5). In dsh, "the machine never stands on S" is enforced by where attestation physically lives:

- **`ctx.approval`** — "One-shot permission decisions dispatched over the `approval/request` waterfall; answerers are listeners … absence fails closed to `unavailable`" (docs/capability-seams.md, `ctx.approval` row). The approval seam is the attestation channel for actions; it fails closed.
- **`ctx.userQuestions`** — "UI front ends provide the active human-answer provider; tool-ask-user pauses a tool call on the provider-neutral ask() promise" (docs/capability-seams.md, `ctx.userQuestions` row). This is the attestation channel for questions.
- **`ctx.planMode`** — the plan is the candidate; the plan exit is the attestation (docs/config-catalog.md, `@deepseek-ai/dsh-plan-mode`; the `plan:policy` section).
- **`ctx.commands`** — "Plugins register direct human commands without sending invocations to the model" (docs/capability-seams.md, `ctx.commands` row): the human speaks through the center without the machine generating anything.
- **Standing attestation** — `ctx.permissionPresets` (the `workspace-write` / `danger-full-access` table writing one `permission/preset` event through to both the sandbox-mode and approval-policy knobs), `ctx.sandboxPolicy` (the one shared policy home), and hook rules (docs/capability-seams.md, `ctx.permissionPresets`, `ctx.sandboxPolicy` rows; docs/config-catalog.md, `@deepseek-ai/dsh-user-approval`: `'ask'` delegates, `'never'` auto-rejects). Policy is the human attested once, standing; it is never the machine attesting.
- **Goal activation** — "process-local permission for a continuation consumer to admit another goal round. Activation is either `armed` or `disarmed`; it is deliberately absent from durable replay, so resume and fork require a later human-authorized resume mutation" (docs/glossary.md, goal activation). This is the center discipline already built: the machine cannot arm its own continuation.

**Every corner-to-corner path routes through the center.** In dsh's actual event/context flow this means: generation (G) reaches execution (P) only through a validated tool call (the `tools/*` funnel: pre-policy, monotonic guards, around dispatch, post-policy, final-result observation — docs/capability-seams.md, `ctx.tools` row); execution results become value (V) only via `tools/result` and `assistant/message` logged by the loop; value seeds new generation only via the next claimed input (the inbox — the center's door); and no corner appends the log itself — `ctx.sessions` "owns append-only Session instances" (docs/capability-seams.md, `ctx.sessions` row).

**Where lateral edges would appear if left ungoverned** (each is a corner-to-corner hop):

1. **G→Q lateral** — a generative plugin attesting its own quality (e.g., a model adapter writing its own validation events). Governed today by ownership: only user-approval dispatches `approval/request` (docs/event-producer-consumer.md, `approval/request` row).
2. **Q→P lateral** — a validated plan auto-executing without attestation (plan mode auto-advancing into execution). Governed by plan exit being a human action.
3. **P→V lateral** — a tool declaring its own result an artifact (a tool writing session events itself). Governed by `ctx.sessions` ownership and the `tools/result` funnel.
4. **V→G lateral** — an artifact auto-seeding the next run. dsh already governs this today: `tool-jobs` bounds consecutive wakes — "Bounds the self-exciting chain where a woken turn starts the job whose completion wakes it again" (docs/config-catalog.md, `@deepseek-ai/dsh-tool-jobs`) — and goal activation is human-authorized (docs/glossary.md). These are dsh's existing instincts for the center discipline; the design generalizes them to every gate.
5. **The deepest lateral edge: self-modification.** tool-cordis lets the machine edit the plugin tree (docs/capability-seams.md, `ctx.dynamicCordisRunner` row). The rule: a plugin edit is itself an artifact (V) produced by an attested run; an edit never rewrites the approval seam's policy, the sandbox policy home, or the gate event vocabulary without a human attestation at the deployment scale. The machine may propose the edit; only the human attests it — and the one thing the machine may never edit is the shape of the center.

---

## 6. Checkpoint 5 — What stays open

At every scale the four open positions are the four sides of the grid, between adjacent corners (THE-ONE-RULE.md, The shape). The design may not fill them. Each has a dsh mechanism that tempts me to fill it; I refuse each:

- **The G→Q side — the self-validation position.** Temptation: an "automatic quality check" that attests quality without the human (scoring, evaluation folds, telemetry-based gating). Refuse: Q is `φ ⋂ Ω` — an intersection with the whole; the human (live or standing) is a term of the intersection. dsh's `invariants` check; they never attest (docs/capability-seams.md, `ctx.invariants` row).
- **The Q→P side — the auto-execution position.** Temptation: a validated plan that executes itself, or an approval policy defaulting to auto-allow. Refuse: attestation opens the gate; it never drives. `'never'` (docs/config-catalog.md, `@deepseek-ai/dsh-user-approval`) is a human's standing choice for unattended runs, not a machine privilege.
- **The P→V side — the self-claiming position.** Temptation: a tool that marks its own result "the deliverable". Refuse: the loop records V; a tool returns data, and "this is the artifact" is a b-gate the human confirms.
- **The V→G side — the self-propagation position.** Temptation: an artifact that auto-seeds the next run (schedules, self-arming goals, runaway workflows). Refuse: `∞0'` is attested — the new question is *seen*, not manufactured. dsh's `maxConsecutiveWakes` and process-local goal activation already refuse it; the design keeps them and extends the refusal to every gate.

At Scale B (the kernel), the same four sides at the protocol level: no direct model→policy→execution→durable event hops without the loop's dispatch; waterfalls may delegate, but only the center's vocabulary names the events. At Scale C (a sub-cell), the sub-cell's four sides: a subagent's result may not auto-open the parent's next turn without returning through the parent's center (the inbox), and a workflow phase may not self-attest.

---

## 7. The modes

The staged docs do not describe the four agent presets (Standard / Code / Minimal / Creator) — they document the mechanism: `ctx.agentPresets` "discovers preset directories over trusted and user-authored roots and mounts one preset cordis.yml under an agent scope during creation" (docs/capability-seams.md, `ctx.agentPresets` row), with trust recorded per root (docs/config-catalog.md, `@deepseek-ai/dsh-agent-presets`: a `user` preset "was authored locally, by a person or by an agent, and therefore carries the same trust as shell access"), and the setup window where "a creator composes an agent's scoped world … Setup registers; it never drives the agent" (docs/glossary.md, setup window). So what follows is design proposal to be verified against the real preset definitions:

- **Standard (chat)** — the engine is fully visible: the gate chain is the turn record; gates open through `approval/request` and `tool-ask-user`; the current phase is a projection of the log. The human converses with the center; the machine proposes at each gate.
- **Code** — the same engine under code presentation: the tool registry's `mode: 'code'` surface with its SDK renderers (docs/config-catalog.md, `@deepseek-ai/dsh-tools`) changes how candidates reach the model, not how gates open. The artifact (V) is code; validation is unchanged.
- **Minimal** — the honest gap: the brief does not define Minimal's contract and the docs do not either. Design assumption: Minimal presents only the essential attestation surface — gates that cannot be skipped, chain display collapsed — with the middle gates validated by standing policy plus human presence at b. This must be confirmed or corrected in Round 2.
- **Creator** — the factory floor. Creator mode is where the machine builds plugins and presets: `tool-cordis` + `ctx.dynamicCordisRunner` (the vm sandbox and request-run round trip), `ctx.cordisInspect` (runtime inspection), and preset authoring over user roots (docs/capability-seams.md; docs/config-catalog.md). Here the deepest integration shows its point: **building a plugin is a cell run whose artifact is a new cell at the next boot.** The authoring run's gates are x (the spark: the plugin idea), y (the pattern: its shape against the host's seams), z (the resonance: does it fit `ctx.<key>` and the event vocabulary), a (the flow: implementation), b (the artifact: the plugin + the question it opens). And because self-modification is the deepest lateral temptation (checkpoint 4), Creator mode is where the center discipline is loudest: the machine authors the corner; only the human attests it.

---

## 8. Universality

The engine is universal because it is not a task handler — it is the shape of the turn. Architecture, design, development, communication between agents, and swarms all run through the same cell because they all run through turns: a chat is a cell; a code change is a cell; a design discussion is a cell; a subagent delegation is a cell nested in a parent cell; a swarm is "the network is the cell seen from far away" (THE-ONE-RULE.md, Decentralization) — cells exchanging artifacts through centers, exactly as dsh's subagents, workflow, ACP, and SDK transports already exchange through the parent's center.

---

## 9. Honest gaps

1. **The kernel seal is unverified by me** (no shell backend; no approval channel). Read verbatim, matched to the briefs; hash unconfirmed.
2. **The four presets' real contents are not in the staged docs** — only the mechanism is. Mode-specific claims above are proposals pending verification.
3. **kernel line 9 (`L1 L2 L3 L4 V∅`)** is not defined in the staged material beyond one reference to "L4 (performing)" in xyzab-one-flow.md. My reading — L1–L4 as the four descent levels, V∅ as the empty-value corruption (a cycle that produces no artifact) — is an interpretation, flagged as such.
4. **The emergent/mechanical tag's lifecycle** (who proposes, who confirms, where the derivation runs) is under-specified in the doctrine; I propose machine-proposed, human-confirmed, derived from the log, and flag the placement as a Round-2 detail.
5. **The workflow seam has no human gate in its event matrix**: `workflow/start`, `workflow/phase`, `workflow/end` are emit events with no validation listener (docs/event-producer-consumer.md). Requiring per-phase human validation would change the seam's contract. Design position: workflow runs are sub-cells attested by their parent turn; phase events are sub-cell log events, not gates. Needs Round 2.
6. **Subagent attestation**: a subagent session has no direct human at its gates; the parent's human mediates through the parent's center. My position: the child's chain is a nested trace inside the parent's gate event, attested at the parent's gate. This is the sharp end of the Round-2 question.
7. **The brief's "plan → act → observe"** is not dsh's loop; dsh's loop is turn/step (docs/architecture.md, § Turn flow). I mapped the triad onto the five-gate cycle rather than pretending dsh has a plan/act/observe loop.

---

## 10. Disagreements with the brief

1. **"The host supplies only the center's routing vocabulary" understates the host.** The center must also supply the ledger and the attestation channels — `ctx.sessions` (append-only log), `ctx.approval`, `ctx.userQuestions`, `ctx.commands`, standing policy — or the center has no way to be attested and no way to remember. I read "routing vocabulary" generously: routing (dispatch), ledger (logging), channels (attesting) — and nothing that decides. If the brief intended a thinner host, we disagree, and I argue the thinner reading would leave attestation without a home.
2. **"The zoom never ends until the gradient is found" needs bounding.** dsh's termination machinery is real and good — turns close, rounds cap, backstops exist. I refuse any design that removes a backstop to make the zoom "truly infinite"; the infinity belongs across runs (session life, lineage), and the backstops are the return criteria made mechanical.
3. **The brief's list treats "fs" and "python" as single pieces.** They are double-faced: `ctx.fs` is both the arm (P, execution) and the place value lands (V, the workspace); python is both a generative surface (G, `code-runtime`) and an execution substrate (P). The mapping is per-face, not per-package — this is what "every point is a square" means for the plugin graph, and the brief's one-to-one phrasing tempted me to force single positions. I refused.

---

## 11. The single question Round 2 must resolve first

**What is the atomic unit of one gate-chain traversal in dsh's real machinery — the turn (`turn/start` → `turn/end`), the step (one model request plus its tools), or the goal round (the outer policy iteration that contains a turn, docs/glossary.md) — and therefore at what granularity does "no gate opens without human validation" bind by default: every step, every turn, or only when a gate fails or a delegation descends into a sub-cell?**

Every other decision is downstream of this one: the shape of the fractal trace (does a child cell's chain ride inside the parent's gate event?), the descent and return criteria (what counts as "the gradient found" at each scale), the cost and feel of the gates in each preset mode, and whether subagent/workflow chains demand their own attestation or inherit the parent's. Resolve the unit first; the cell will draw itself.
