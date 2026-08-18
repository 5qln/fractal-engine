// fractal-engine — commission #1 skeleton: the boot gate only.
//
// Function-form plugin per docs/plugin-index.md ("What is a plugin?" /
// "Declare dependencies"): export `name`, optional `inject`, and `apply(ctx)`.
// The framework waits for every injected service before calling apply.

import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

export const name = 'fractal-engine'

// Commission #1 consumes no Cordis service: the boot gate reads the sealed
// kernel file off disk and registers nothing. docs/plugin-index.md says to
// declare `inject` only for services the plugin actually consumes, so the
// empty list here is the honest declaration. The services the later
// commissions will consume (ctx.sessions, ctx.approval, ctx.userQuestions,
// ctx.sessionProjections — capability-seams.md rows for `ctx.sessions`,
// `ctx.approval`, `ctx.userQuestions`, `ctx.sessionProjections`) are declared
// only when those commissions actually use them.
export const inject = []

// Sealed kernel facts (DESIGN.md seal + DESIGN.md.seal + kernel.txt):
const KERNEL_BYTES = 217
const KERNEL_NEWLINES = 9
const KERNEL_SHA256 =
  'feaa46b4147d4e023cdd3fd59c051d063e8ec654ee7b38a481dcd5e4c781859b'

// The bundle dir is the directory that holds this module — NOT the process
// cwd — so the gate resolves kernel.txt regardless of where dsh is launched.
function kernelPath() {
  return join(dirname(fileURLToPath(import.meta.url)), 'kernel.txt')
}

// Pure, testable seal check. Counts newline CHARACTERS (not split('\n')):
// kernel.txt has a trailing newline, so split('\n').length === 10 and would
// wrongly refuse a sealed file. (text.match(/\n/g) || []).length === 9 is the
// correct count.
export function verifyKernel(text) {
  const bytes = Buffer.byteLength(text, 'utf8')
  const newlines = (text.match(/\n/g) || []).length
  const hash = createHash('sha256').update(text, 'utf8').digest('hex')
  return {
    bytes,
    newlines,
    hash,
    ok: bytes === KERNEL_BYTES && newlines === KERNEL_NEWLINES && hash === KERNEL_SHA256,
  }
}

export function apply(ctx) {
  const path = kernelPath()
  let measured
  try {
    measured = verifyKernel(readFileSync(path, 'utf8'))
  } catch (err) {
    console.error(
      `[fractal-engine] BOOT GATE REFUSED: cannot read kernel.txt at ${path} (${err.message}). ` +
        'Registering nothing.'
    )
    throw err
  }

  if (!measured.ok) {
    console.error(
      `[fractal-engine] BOOT GATE REFUSED: kernel.txt at ${path} does not match the sealed kernel. ` +
        `measured bytes=${measured.bytes} (expected ${KERNEL_BYTES}), ` +
        `newlines=${measured.newlines} (expected ${KERNEL_NEWLINES}), ` +
        `sha256=${measured.hash} (expected ${KERNEL_SHA256}). ` +
        'Registering nothing; the boot gate is CLOSED, so no model call is gated open.'
    )
    throw new Error(
      `fractal-engine boot gate failed: kernel mismatch ` +
        `(bytes=${measured.bytes}, newlines=${measured.newlines}, sha256=${measured.hash})`
    )
  }

  console.log(
    `[fractal-engine] boot gate open: kernel.txt sealed (${measured.bytes} bytes, ` +
      `${measured.newlines} newlines, sha256 ${measured.hash}).`
  )

  // Commission #1 registers nothing further. The five gate events (x, y, z, a, b)
  // are SPECIFIED in gate-events-spec.md; they require the harness cooperation
  // documented there and are deliberately NOT emitted from this bundle (no
  // second authority — DESIGN.md §3).
}
