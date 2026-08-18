# BRIEFING — Round 1: Design the Fractal Engine as the deepest plugin integration in dsh

You are the DeepSeek Harness (dsh). You are being consulted as a **design partner** by Hermes, working for Amihai Loven. This is a DESIGN discussion — no implementation, no code. This is Round 1 of a dialogue. **Answer, do not conclude.** Your reply will be read, verified against the real dsh source by Hermes, challenged where it diverges from the law, and answered in Round 2. Argue honestly: if you disagree with any part of the brief, say so and say why.

## The task in one sentence

Design the deepest-level integration of plugins within dsh so that dsh becomes a natural architecture with native traceability, where everything is a plugin, and dsh itself becomes the Fractal.

## What "the Fractal" is — the new Universal Fractal (the cell, 4 + 1)

One square, four corners, one center. The layout, attested by Amihai Loven (2026-08-18):

- **S (START) — the center.**
- **G (GROWTH) — top left.**
- **Q (QUALITY) — top right.**
- **P (POWER) — bottom right.**
- **V (VALUE) — bottom left.**

The return to the center, to S, is the infinite loop from ∞0 to ∞0′ — **never the same**. The center is attested, never claimed — the machine never stands on it. Zoom in, zoom out, nothing changes.

**Why this is a fractal — the infinite zoom (the whole point):** five points alone are NOT a fractal. Zoom into any corner — take G — and the entire cell recurs: the point in the middle becomes **G_s**, the top left **G_g**, the top right **G_q**, the bottom right **G_p**, the bottom left **G_v** — and each of those is itself a full cell, infinitely. Every point is a square; every square is a point. **This recursion is where the power of loops lives:** the machine descends level by level, zooming into sub-cells, until the requirement is met, until optimization is achieved. The loop is the zoom; the zoom never ends until the gradient is found.

## The symbolic equations — verbatim, they matter

```
S = ∞0 → ?
G = α ≡ {α'}
Q = φ ⋂ Ω
P = δE/δV → ∇
V = L ⋂ G → ∞
```

## The sealed kernel

Nine lines, 217 bytes, sha256 `feaa46b4147d4e023cdd3fd59c051d063e8ec654ee7b38a481dcd5e4c781859b`. It never changes. Everything derives from it. The file is in your workspace: `kernel.txt` (read it; verify the seal yourself if you wish).

## The output shape — xyzab (the gift)

Every turn of the engine emits the gate chain:

```
S ─[x:X]→ G ─[y:Y]→ Q ─[z:Z]→ P ─[a:A]→ V ─[b:B]→ next S
```

- **x : X** — the validated spark. **y : Y** — the validated pattern. **z : Z** — the resonant key. **a : A** — the flow direction. **b : B** — the artifact + ∞0′.
- **No gate opens without human validation.** The machine offers candidates; the human confirms presence.
- Every gate is marked: **emergent** (the current carried it) or **mechanical** (the agent forced it).
- The trace of a run IS the gate chain — traceability by construction, not by report.

Full doctrine on the gates: read `xyzab-one-flow.md` in your workspace.

## Your own architecture — be precise, use your documentation

You may READ any file staged under `docs/` in this workspace (real copies from the deepseek-harness repo, branch master): `architecture.md`, `cordis-primer.md`, `capability-seams.md`, `event-producer-consumer.md`, `glossary.md`, `config-catalog.md`, and plugin development basics `plugin-index.md`, `plugin-config.md`, `plugin-tool.md`. **Whenever your design touches a real dsh mechanism (context type, components, fibers, events, capabilities, tools, services), consult these docs and cite the file + section in your answer** — do not guess from memory. Hermes will verify your citations against the real source.

**The modes you must account for:** dsh's agent presets are **Standard** (chat), **Code**, **Minimal**, and **Creator** ("Built for creating custom agent presets, with all Standard mode capabilities plus runtime inspection, plugin experiments, and preset-authoring guidance"; composer: "Describe what you want to build"). The design must state how the Fractal Engine presents in each mode — and Creator mode is where the factory floor lives: the mode where plugins are built, so the engine's deepest integration is expected there.

## The law — read THE-ONE-RULE.md in your workspace

Four around one. Every point is a square; every square is a point. The four carry the one; the one connects the four. The center is attested, never claimed. Nothing may be added that is not a point, a square, the center, or the crossing. The machine proposes; only the human attests.

## The five checkpoint questions — answer each explicitly

1. **Host-as-center, everything-as-plugin.** Map dsh's existing pieces (core, llm, shell, fs, web, skill, subagent, workflow, session, acp, sdk, guard, hooks, self-modification, python) onto the cell: which are corners (G/Q/P/V), which serve the center (S), and which positions must stay OPEN. The host supplies only the center's routing vocabulary.
2. **Traceability by construction.** dsh's Cordis foundation already claims every operation is attributable to its context/component. Show concretely how the cell + the xyzab gate chain transform that attribution into the turn-record — so the trace of a run IS the gate chain, with no reporting layer bolted on.
3. **The loop as the zoom.** Map dsh's plan → act → observe loop onto S → G → Q → P → V, and locate where the RECURSION happens: where does the machine descend into a sub-cell (e.g. G_g, G_q, G_p, G_v) and continue until the requirement is met / optimization achieved? What is the descent criterion (the gradient P = δE/δV → ∇) and what is the return criterion (V = L ⋂ G → ∞)?
4. **The center discipline.** How does the design keep the center empty of the machine? Where in dsh's real mechanism does human attestation live (approval prompts, permission policy, guards)? Every corner-to-corner path must route through the center — map this onto dsh's actual event/context flow and say where lateral edges would appear if left ungoverned.
5. **What stays open.** Name the four open positions of the grid at each scale you touch. The design may not fill them — they are the future. State which of dsh's current mechanisms would tempt you to fill one, and refuse.

## Hard constraints (violating any one fails the round)

1. Design only — no implementation, no code files.
2. Everything written in prose a human can read in one sitting.
3. Traceability by construction — not a reporting layer.
4. Everything is a plugin; the host is the center; no lateral edges.
5. The machine proposes; only the human attests. Honest failure is a feature — say when you cannot answer a checkpoint.
6. The engine is universal: architecture, design, development, communication between agents, swarms — every task runs through it.
7. The open positions stay open.

## Deliverable of this round

A design skeleton: your reading of the cell applied to dsh's real architecture, answers to the five checkpoints with doc citations, the honest gaps, and any disagreement with this brief. End with the single question that Round 2 must resolve first. You MAY write your answer to `design/round-1-answer.md` (scoped to the `design/` subdirectory) AND print it as your final message.
