# PATCH SPEC — NEW PACKAGE `packages/session/session-creator-boot/`

Additive only. This spec CREATES the Creator boot-reader package (the pure
boot predicate + the refusal validator). It is the one spec with no "ANCHOR" on
the new files themselves (they do not exist yet); the new files' content is the
verbatim content of the named reference sources in
`/home/deploy/fractal-engine/build/modes/`, which the builder wrote and Hermes
copies byte-for-byte (the axis-enforcement precedent).

The package imports (a) `@deepseek-ai/dsh-session` (types: `FractalCard`,
`SessionEvent`), (b) `@deepseek-ai/dsh-invariants` (the companion), and
(c) `@deepseek-ai/cordis` — so its project graph references all of them (the
step-3 A6/A9 "package-local project graphs only see merges from packages they
reference" lesson).

---

## HUNK E1 — CREATE `package.json`

FILE: /home/deploy/deepseek-harness/packages/session/session-creator-boot/package.json

```json
{
  "name": "@deepseek-ai/dsh-session-creator-boot",
  "description": "The fractal-engine Creator boot reader (DESIGN.md §8 line 60): reads an authoring run's card and reports cell-ness by the attested-and-no-held-pending predicate, never reading the verdict",
  "version": "0.1.0-rc.5",
  "publishConfig": {
    "access": "public"
  },
  "repository": {
    "type": "git",
    "url": "git+https://github.com/deepseek-ai/deepseek-harness.git",
    "directory": "packages/session/session-creator-boot"
  },
  "type": "module",
  "main": "lib/index.js",
  "types": "lib/types/index.d.ts",
  "exports": {
    ".": {
      "types": "./lib/types/index.d.ts",
      "default": "./lib/index.js"
    },
    "./invariant": {
      "types": "./lib/types/invariant.d.ts",
      "default": "./lib/invariant.js"
    },
    "./package.json": "./package.json"
  },
  "files": [
    "lib/index.js",
    "lib/invariant.js",
    "lib/types/**/*.js",
    "lib/types/**/*.d.ts"
  ],
  "license": "MIT",
  "peerDependencies": {
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  },
  "devDependencies": {
    "@deepseek-ai/dsh-invariants": "workspace:^",
    "@deepseek-ai/dsh-session": "workspace:^",
    "@deepseek-ai/cordis": "workspace:^"
  }
}
```

WHY: mirrors `session-axis-enforcement/package.json` (the `./invariant` subpath,
the `@deepseek-ai/dsh-invariants` peer/dev dep). The boot reader imports only the
session types and cordis (the pure predicate takes the card as a parameter), so
it does NOT depend on the projection packages.

---

## HUNK E2 — CREATE `tsconfig.json`

FILE: /home/deploy/deepseek-harness/packages/session/session-creator-boot/tsconfig.json

```json
{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "lib/types"
  },
  "include": [
    "src"
  ],
  "references": [
    {
      "path": "../../../vendor/cordis"
    },
    {
      "path": "../../core/session"
    },
    {
      "path": "../../runtime-diagnostics/invariants"
    }
  ]
}
```

WHY: references exactly the projects this package imports (cordis, session,
invariants) — the A6/A9 lesson.

---

## HUNK E3 — CREATE `src/index.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-creator-boot/src/index.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/modes/creator-boot-index.ts`.

WHY: the pure boot predicate (`isCell`, `runAttested`, `readAuthoringRun`,
`refusalReason`) and the no-op `apply` registration (the full discovery +
persistence read + mount integration is the step-8 boundary).

---

## HUNK E4 — CREATE `src/invariant.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-creator-boot/src/invariant.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/modes/creator-boot-invariant.ts`.

WHY: the package-owned companion validating `fractal/boot-refusal` at write time
(the vitest host refuses to mount a package without one — step-3 amendment A8).

---

## HUNK E5 — CREATE `tests/creator-boot.spec.ts`

FILE: /home/deploy/deepseek-harness/packages/session/session-creator-boot/tests/creator-boot.spec.ts

CONTENT: the verbatim content of
`/home/deploy/fractal-engine/build/modes/creator-boot.spec.ts`.

WHY: the vitest battery for (f) the exact boot predicate (cell / attested-but-held
/ unattested) + the no-verdict static. Runnable by Hermes as
`pnpm vitest run packages/session/session-creator-boot/tests/creator-boot.spec.ts`.
