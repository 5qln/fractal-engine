#!/usr/bin/env node
// Seal gate test — deterministic, no model call, no API key.
// Exercises the REAL boot-gate code in build/plugin/index.js: tamper the sealed
// kernel → apply() refuses (throws, names measured bytes/newlines/hash, logs no
// "gate open"); restore → apply() logs "gate open".
//
// Run: node build/test/test-seal-gate.mjs
// Real-boot variant (needs the harness + model key): test-seal-gate.sh

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { apply, verifyKernel } from '../plugin/index.js'

const pluginDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'plugin')
const kernel = join(pluginDir, 'kernel.txt')

let failures = 0
function check(cond, label) {
  if (cond) console.log(`  PASS  ${label}`)
  else { console.error(`  FAIL  ${label}`); failures++ }
}

function capture(fn) {
  const out = { log: [], error: [] }
  const _log = console.log, _error = console.error
  console.log = (...a) => out.log.push(a.join(' '))
  console.error = (...a) => out.error.push(a.join(' '))
  try { return fn(), out } finally { console.log = _log; console.error = _error }
}

console.log('== 1. seal facts on the real kernel.txt ==')
const original = readFileSync(kernel, 'utf8')
const m = verifyKernel(original)
check(m.ok === true, 'verifyKernel(sealed kernel) === ok')
check(m.bytes === 217, `bytes === 217 (measured ${m.bytes})`)
check(m.newlines === 9, `newlines === 9 (measured ${m.newlines})`)
check(
  m.hash === 'feaa46b4147d4e023cdd3fd59c051d063e8ec654ee7b38a481dcd5e4c781859b',
  `sha256 matches seal (measured ${m.hash})`
)

console.log('== 2. newline-count pitfall (trailing newline) ==')
const splitCount = original.split('\n').length
check(splitCount === 10, `split('\\n').length === 10 (measured ${splitCount}) — the pitfall the gate must NOT use`)
check(m.newlines === 9, `(match(/\\n/g)||[]).length === 9 (measured ${m.newlines}) — the correct count`)

console.log('== 3. tamper (flip one byte) -> boot refuses ==')
const tampered = Buffer.from(original, 'utf8')
tampered[0] = '0'.charCodeAt(0) // flip the leading '1' -> '0'
writeFileSync(kernel, tampered)

let refusedErr = null
const refusedOut = capture(() => {
  try { apply({}) } catch (err) { refusedErr = err }
})
writeFileSync(kernel, original) // restore unconditionally

check(refusedErr !== null, 'apply() threw on tampered kernel (boot refused)')
const msg = refusedErr ? String(refusedErr.message) : ''
check(/boot gate failed/.test(msg), `error names the boot gate (got: ${msg})`)
check(/bytes=217/.test(msg), `error names measured bytes (got: ${msg})`)
check(/newlines=9/.test(msg), `error names measured newlines (got: ${msg})`)
check(/sha256=/.test(msg), `error names measured sha256 (got: ${msg})`)
check(
  refusedOut.error.some((l) => l.includes('BOOT GATE REFUSED')),
  'console.error named the refusal loudly (BOOT GATE REFUSED)'
)
check(
  !refusedOut.log.some((l) => l.includes('boot gate open')),
  'no "boot gate open" was logged on the tampered boot'
)

console.log('== 4. restore -> boot passes and logs the gate open ==')
const okOut = capture(() => apply({}))
check(okOut.log.some((l) => l.includes('boot gate open')), 'apply() logged "boot gate open" on the restored kernel')
check(okOut.error.length === 0, 'no refusal error logged on the restored kernel')

console.log('')
if (failures > 0) {
  console.error(`SEAL GATE TEST: ${failures} failure(s)`)
  process.exit(1)
}
console.log('SEAL GATE TEST: all checks passed')
