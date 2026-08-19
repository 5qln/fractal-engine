# PATCH SPEC — `packages/session/session-projection-centrifuge/package.json`

Extend the centrifuge package's `package.json` for the hold doctrine: (1) export
the `./invariant` subpath (the companion exists since step 3 but is not exported —
the new structure-only test imports it), (2) publish `lib/invariant.js`, (3)
declare the `@deepseek-ai/dsh-invariants` peer/dev dep the companion already
imports, and (4) add the devDeps the new test specs need. Anchors copied verbatim
from the checkout at `50b1879`.

---

## HUNK P1 — export the `./invariant` subpath

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/package.json

ANCHOR (verbatim):
```
    "./types": {
      "types": "./lib/types/types.d.ts",
      "default": "./lib/types/types.js"
    },
    "./package.json": "./package.json"
```

INSERT AFTER the `"./types"` entry (before `"./package.json"`):
```json
    "./invariant": {
      "types": "./lib/types/invariant.d.ts",
      "default": "./lib/invariant.js"
    },
```

WHY: `hold-invariant.spec.ts` imports the companion via
`@deepseek-ai/dsh-session-projection-centrifuge/invariant`; without this export
the subpath does not resolve (the axis package exports the same subpath —
`session-axis-enforcement/package.json` `./invariant`).

---

## HUNK P2 — publish `lib/invariant.js`

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/package.json

ANCHOR (verbatim):
```
  "files": [
    "lib/index.js",
    "lib/types/**/*.js",
    "lib/types/**/*.d.ts"
  ],
```

INSERT AFTER `    "lib/index.js",`:
```json
    "lib/invariant.js",
```

WHY: mirror the axis package's `files` array so the exported `./invariant` entry
is actually published (the compiled `src/invariant.ts` → `lib/invariant.js`).

---

## HUNK P3 — declare the invariants peer dependency

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/package.json

ANCHOR (verbatim):
```
  "peerDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  },
```

MODIFY the `"@deepseek-ai/cordis"` line to carry a trailing comma and INSERT the
invariants entry after it:
```json
  "peerDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^",
    "@deepseek-ai/dsh-invariants": "workspace:^"
  },
```

WHY: `src/invariant.ts` imports `@deepseek-ai/dsh-invariants` (the companion's
`apply` calls `ctx.invariants.register`), so it is a peer of the package exactly
as it is for `session-axis-enforcement` and `session-projection`. It was a latent
step-3 gap; step 5's invariant extension makes it load-bearing.

---

## HUNK P4 — devDependencies for the hold test battery

FILE: /home/deploy/deepseek-harness/packages/session/session-projection-centrifuge/package.json

ANCHOR (verbatim):
```
  "devDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/dsh-llm": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  }
```

REPLACE with (additive — the four existing entries stay; six new entries added):
```json
  "devDependencies": {
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/dsh-session-projection": "workspace:^",
    "@deepseek-ai/dsh-llm": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^",
    "@deepseek-ai/dsh-agent": "workspace:^",
    "@deepseek-ai/dsh-agent-loop": "workspace:^",
    "@deepseek-ai/dsh-agent-loop-testkit": "workspace:^",
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/dsh-subagent": "workspace:^",
    "@deepseek-ai/dsh-subagent-fork-in-process": "workspace:^"
  }
```

WHY: `hold.spec.ts` (fold unit) and `hold-invariant.spec.ts` (structure-only)
need `@deepseek-ai/dsh-invariants` (the invariant service). `hold-loop.spec.ts`
(fresh-start hold, seeded no-hold, surfaces-first) drives the real
`ReactLoopAgent` and a fork descent, so it needs `@deepseek-ai/dsh-agent-loop`,
`@deepseek-ai/dsh-agent-loop-testkit` (for `mountAgentLoopTestDependencies`),
`@deepseek-ai/dsh-subagent` + `@deepseek-ai/dsh-subagent-fork-in-process` (the
fork transport), and `@deepseek-ai/dsh-agent` (types). Mirrors the step-4
axis-enforcement package's devDep set.

NOTE: no `tsconfig.json` reference change is needed — the three specs are vitest
tests (not in the package's `src` build graph), and vitest resolves them via the
workspace `devDependencies` exactly as the step-4 axis package's tests did.
