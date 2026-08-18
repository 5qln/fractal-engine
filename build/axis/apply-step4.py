#!/usr/bin/env python3
"""Apply build step 4 (axis check enforcement) to the dsh checkout at 7a7c424.
Additive only. Every anchor asserted verbatim before insertion; aborts loudly on mismatch."""
import sys, pathlib

H = pathlib.Path("/home/deploy/deepseek-harness")
ok = True

def apply(path, anchor, insert, where="after"):
    """Insert `insert` after (or before) the LAST occurrence-free unique anchor; assert single occurrence."""
    global ok
    p = H / path
    text = p.read_text()
    n = text.count(anchor)
    if n != 1:
        print(f"FAIL ANCHOR ({n} matches) in {path}:\n{anchor[:120]!r}")
        ok = False
        return
    if where == "after":
        text = text.replace(anchor, anchor + insert, 1)
    else:
        text = text.replace(anchor, insert + anchor, 1)
    p.write_text(text)
    print(f"APPLIED {path}")

# 1. session types — fractal/axis-moved member after the fractal/card member close.
apply("packages/core/session/src/types.ts",
"""  'fractal/card': FractalCard & {
    state: 'mechanical'
    source: 'mechanical'
    /** Seq of the enclosing `turn/start` — pins the card inside the bracket. */
    turnRef: number
  }
}""",
"""
  /**
   * The axis-check surface event (DESIGN.md §5 "surfaces the drift", §7
   * "stop-and-surface", build step 4). Emitted by the enforcement listener —
   * the single sanctioned reader of the fold verdict — when a child's return
   * is refused for a MOVING verdict. Log-only, no `SurfaceOp`, never model
   * history (exactly like the gates and the card). Structure-only: `turnRef`
   * is a seq (a ref), `verdict` is a fixed literal, the envelope is
   * mechanical. The drift's exact field anchors live in the log itself
   * (the parent's `fractal/gate-b.nextAxis.field` and the child's
   * `fractal/gate-x.field`); this event marks the moment and the verdict.
   */
  'fractal/axis-moved': {
    state: 'mechanical'
    source: 'mechanical'
    /** Seq of the child's enclosing `turn/start` — pins the drift inside the child's bracket. */
    turnRef: number
    /** The verdict that fired — always 'MOVING' (this event exists only on drift). */
    verdict: 'MOVING'
  }
}""")

# 2. known-event-types — add the string between feedback/record and fractal/card.
apply("packages/core/session/src/known-event-types.ts",
"""  'feedback/record',
  'fractal/card',""",
"""
  'fractal/axis-moved',""")

# 3. tsconfig.host.json — composite reference after the centrifuge entry.
apply("tsconfig.host.json",
'    { "path": "./packages/session/session-projection-centrifuge" },',
'\n    { "path": "./packages/session/session-axis-enforcement" },')

# 4. tsconfig.base.json — package-root paths facade after the centrifuge/types entry.
apply("tsconfig.base.json",
'      "@deepseek-ai/dsh-session-projection-centrifuge/types": ["./packages/session/session-projection-centrifuge/src/types.ts"],',
'\n      "@deepseek-ai/dsh-session-axis-enforcement": ["./packages/session/session-axis-enforcement/src/index.ts"],')

# 5. base bundle — mount row after the centrifuge mount.
apply("packages/bundle/base/cordis.patch.yml",
"""    - id: session-projection-centrifuge
      name: '@deepseek-ai/dsh-session-projection-centrifuge'""",
"""
    # The axis-check enforcement seam (fractal-engine DESIGN.md §5 + §7, build
    # step 4): the single listener that reads the fold verdict at
    # agent/turn-stopping and, on MOVING, stops the descent and surfaces the
    # drift. Mounts only under the projection registry (ctx.inject) and reads
    # the fold the centrifuge above registers.
    - id: session-axis-enforcement
      name: '@deepseek-ai/dsh-session-axis-enforcement'""")

print("ALL ANCHORS OK" if ok else "ANCHOR FAILURES — ABORT")
sys.exit(0 if ok else 1)
