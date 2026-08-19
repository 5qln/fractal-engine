#!/usr/bin/env python3
"""Apply commission #8 (D7 ∞0′ inheritance) to the checkout at 44f6660.

Exact-string operations only; every replacement is asserted to happen exactly
once, and the file content is asserted to change where expected. Backups with
sha256 already exist at /home/deploy/fractal-engine/backup-44f6660/.
"""
import sys

AGENT = "/home/deploy/deepseek-harness/packages/core/agent-loop/src/agent.ts"
AXIS_SPEC = "/home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/axis-enforcement.spec.ts"
INHERITANCE_SRC = "/home/deploy/fractal-engine/build/inheritance/inheritance.spec.ts"
INHERITANCE_DST = "/home/deploy/deepseek-harness/packages/session/session-axis-enforcement/tests/inheritance.spec.ts"

ops = []


def rep(path, old, new, label):
    ops.append((path, old, new, label))


def apply(path, old, new, label):
    with open(path, "r", encoding="utf-8") as f:
        src = f.read()
    count = src.count(old)
    if count != 1:
        print(f"ABORT {label}: expected 1 occurrence of anchor, found {count}")
        sys.exit(1)
    if old == new:
        print(f"ABORT {label}: old == new")
        sys.exit(1)
    src = src.replace(old, new, 1)
    with open(path, "w", encoding="utf-8") as f:
        f.write(src)
    print(f"OK   {label}")


# ---------- D1: turnGate storage fields + initializer ----------
rep(AGENT,
    "    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>\n",
    "    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>\n"
    "    /** The axis field this turn DECLARED at its gate-x — re-handed byte-exact at gate-b. */\n"
    "    declaredField: { mode?: 'inherited' | 'anchored'; anchor: number }\n"
    "    /** The surface delta this turn DECLARED at its gate-x — re-handed at gate-b. */\n"
    "    declaredDelta: number[]\n",
    "D1a turnGate declaredField/declaredDelta fields")
rep(AGENT,
    "  } = { turnRef: -1, claimRef: -1, emitted: new Set() }",
    "  } = { turnRef: -1, claimRef: -1, emitted: new Set(), declaredField: { anchor: -1 }, declaredDelta: [] }",
    "D1b turnGate initializer")

# ---------- D2: per-turn reset ----------
rep(AGENT,
    "    this.turnGate.emitted.clear()\n",
    "    this.turnGate.emitted.clear()\n"
    "    this.turnGate.declaredField = { anchor: -1 }\n"
    "    this.turnGate.declaredDelta = []\n",
    "D2 per-turn reset of the declared axis")

# ---------- D3: inheritance selection + declared-axis store ----------
rep(AGENT,
    "            this.turnGate.emitted.add('x')\n",
    "            // ∞0′ INHERITANCE (DESIGN.md §7 line 48 + the ∞0′ resolution): at\n"
    "            // gate-x the current turn's gate-b does not exist yet (it emits only\n"
    "            // in the turn's `finally`), so the last `fractal/gate-b` in the log\n"
    "            // IS the parent's handoff — the fork seed's parent handoff for a\n"
    "            // seeded first turn, the previous turn's handoff for a later turn.\n"
    "            // A continuation copies the handed field BYTE-EXACT (inheritance,\n"
    "            // never accumulation); a true fresh start anchors at the claim's own\n"
    "            // seq (the §7 fallback's first rung — always ≥ 0, see design note §3).\n"
    "            const parentHandoff = this.session.events.findLast(event => event.type === 'fractal/gate-b')\n"
    "            this.turnGate.declaredField = parentHandoff === undefined\n"
    "              ? { anchor: this.turnGate.claimRef }\n"
    "              : { ...parentHandoff.data.nextAxis.field }\n"
    "            // The declared delta (DESIGN.md §7 line 49): the new surface's birth\n"
    "            // event reference — this turn's claimRef, an event ref. Declared\n"
    "            // fresh at each x-gate; it never enters the equality test.\n"
    "            this.turnGate.declaredDelta = [this.turnGate.claimRef]\n"
    "            this.turnGate.emitted.add('x')\n",
    "D3 inheritance selection + store")

# ---------- D4: gate-x field/delta emission ----------
rep(AGENT,
    "              field: { anchor: this.turnGate.claimRef },\n"
    "              delta: [],\n",
    "              field: this.turnGate.declaredField,\n"
    "              delta: this.turnGate.declaredDelta,\n",
    "D4 gate-x emits the declared field/delta")

# ---------- D5: gate-b re-hand ----------
rep(AGENT,
    "            nextAxis: { field: { anchor: this.turnGate.claimRef }, delta: [] },",
    "            nextAxis: { field: this.turnGate.declaredField, delta: this.turnGate.declaredDelta },",
    "D5 gate-b re-hand")

# ---------- C1/C2: stale comment corrections (comment-only, A17c style) ----------
rep(AGENT,
    "          // `anchor` is emitted; `delta` starts empty (the host declares nothing).",
    "          // `anchor` is emitted; `delta` declares the new surface's birth event ref (`[claimRef]`).",
    "C1 gate-x comment delta clause")
rep(AGENT,
    "        // message). `nextAxis`/`nextClaimRef` are the fractal layer's handoff,\n"
    "        // not the loop driver's — emitted in minimal form.",
    "        // message). `nextAxis` re-hands the turn's declared axis byte-exact (D7\n"
    "        // ∞0′ inheritance); `nextClaimRef` (the ∞0′) has no mechanical source and stays ''.",
    "C2 gate-b comment nextAxis clause")

# ---------- FLIP: axis-enforcement real-fork-descent test (a) ----------
old_flip = """  it('(a) a MOVING child aborts its return and lands the structure-only surface event', async () => {
    const { ctx, parent } = await descentHarness()

    parent.followup(createUserMessage({ content: [{ type: 'text', text: 'parent q1' }], source: { kind: 'user' } }))
    await parent.whenIdle()

    const forkRun = await start(ctx, 'fork', { prompt: [{ type: 'text', text: 'fork task' }], parent })
    const forkResult = await forkRun.result
    const forkChild = ctx.agents.get(forkRun.id)!

    // The child's return was refused: the run stops aborted, never completed.
    expect(forkResult.stopReason).toBe('aborted')

    // The surface event landed, structure-only, inside the child's log.
    const axisEvents = forkChild.session.events.filter(event => event.type === 'fractal/axis-moved')
    expect(axisEvents).toHaveLength(1)
    const surface = axisEvents[0]!
    expect(Object.keys(surface.data).sort()).toEqual(['source', 'state', 'turnRef', 'verdict'])
    expect(surface.data).toMatchObject({ state: 'mechanical', source: 'mechanical', verdict: 'MOVING' })
    expect(Number.isSafeInteger(surface.data.turnRef)).toBe(true)

    // The child's turn refused the return: aborted, with the fixed hook cause.
    const turnEnd = forkChild.session.events.findLast(event => event.type === 'turn/end')
    expect(turnEnd?.data.reason).toEqual({ kind: 'aborted', reason: { kind: 'hook', reason: AXIS_DRIFT_REASON } })

    // (d) fail-closed: the aborted turn yields no attested artifact.
    const attestation = forkChild.session.events.filter(event =>
      event.type.startsWith('approval/') || event.type.startsWith('command/') || event.type.startsWith('permission/'))
    expect(attestation).toHaveLength(0)

    await forkRun.dispose()
  })"""

new_flip = """  it('(a) a STASIS child completes its return: no surface event, no abort (D7)', async () => {
    const { ctx, parent } = await descentHarness()

    parent.followup(createUserMessage({ content: [{ type: 'text', text: 'parent q1' }], source: { kind: 'user' } }))
    await parent.whenIdle()

    const forkRun = await start(ctx, 'fork', { prompt: [{ type: 'text', text: 'fork task' }], parent })
    const forkResult = await forkRun.result
    const forkChild = ctx.agents.get(forkRun.id)!

    // The child inherited the handed field: the run completes, never aborted.
    expect(forkResult.stopReason).toBe('completed')

    // No drift surface event: the return was NOT refused.
    const axisEvents = forkChild.session.events.filter(event => event.type === 'fractal/axis-moved')
    expect(axisEvents).toHaveLength(0)

    // The fold verdict on the seeded child is STASIS (fields equal, surfaces differ).
    const card = ctx.sessionProjections.snapshot(forkChild.session).values['fractal/fold'] as FractalCard
    expect(card.verdict).toBe('STASIS')

    // The child's turn closed completed.
    const turnEnd = forkChild.session.events.findLast(event => event.type === 'turn/end')
    expect(turnEnd?.data.reason).toEqual({ kind: 'completed' })

    // (d) fail-closed sanity: the machine still never attests.
    const attestation = forkChild.session.events.filter(event =>
      event.type.startsWith('approval/') || event.type.startsWith('command/') || event.type.startsWith('permission/'))
    expect(attestation).toHaveLength(0)

    await forkRun.dispose()
  })"""

rep(AXIS_SPEC, old_flip, new_flip, "FLIP: real-fork-descent test (a) → STASIS completion")

# FractalCard type import for the flipped assertion
rep(AXIS_SPEC,
    "import type { Session } from '@deepseek-ai/dsh-session'",
    "import type { Session, FractalCard } from '@deepseek-ai/dsh-session'",
    "FLIP: FractalCard type import")

# Header comment correction (comment-only; the battery's real-fork arm is now STASIS-completion)
rep(AXIS_SPEC,
    " *   (a) enforcement-fires — a real fork descent with a MOVING child refuses the\n"
    " *       child's return (aborted, not completed) and lands the structure-only\n"
    " *       `fractal/axis-moved` surface event in the child's log;",
    " *   (a) enforcement-fires — a MOVING child (hand-built tampered log) refuses the\n"
    " *       return (aborted) and lands the structure-only `fractal/axis-moved`\n"
    " *       surface event; since D7, the REAL fork descent inherits the handed\n"
    " *       field and completes (STASIS, no surface event);",
    "FLIP: spec header comment")

# ---------- T1: place the inheritance spec ----------
with open(INHERITANCE_SRC, "r", encoding="utf-8") as f:
    inh_src = f.read()
with open(INHERITANCE_DST, "w", encoding="utf-8") as f:
    f.write(inh_src)
print("OK   T1 inheritance.spec.ts placed")

# ---------- execute ----------
for path, old, new, label in ops:
    apply(path, old, new, label)

print("---")
print("ALL HUNKS APPLIED")
