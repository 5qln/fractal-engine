#!/usr/bin/env node
// Turn-bracket checker — asserts that ONE headless turn emitted the gate chain
// x → y → z → a → b as durable session events inside the turn bracket.
//
// Falsifiable contract (from gate-events-spec.md):
//   - the five event kinds are fractal/gate-x … fractal/gate-b
//   - all five present (none skippable)
//   - each exactly once inside one turn/start..turn/end bracket (none re-openable)
//   - strictly ordered x < y < z < a < b between turn/start and turn/end
//
// The session log is Zstandard-compressed JSONL: each line is one SessionEvent
// envelope whose event kind is the "type" field ({"type":"<kind>","seq":N,…}).
// This checker decompresses with `zstd -dc` and parses "type" per line — no
// substring matching on raw bytes.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'

const GATES = ['fractal/gate-x', 'fractal/gate-y', 'fractal/gate-z', 'fractal/gate-a', 'fractal/gate-b']
const TURN_START = 'turn/start'
const TURN_END = 'turn/end'
const ZSTD_BIN = process.env.ZSTD_BIN || '/usr/bin/zstd'

const roots = []
for (const r of [process.argv[2], process.env.DSH_SESSION_ROOT, '~/.dsh/sessions', '.sessions'].filter(Boolean)) {
  const p = r.startsWith('~') ? join(homedir(), r.slice(1)) : resolve(r)
  if (existsSync(p)) roots.push(p)
}

function newestJsonl(dir) {
  const found = []
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.jsonl($|\.)/.test(e.name)) found.push(p)
    }
  }
  walk(dir)
  if (!found.length) return null
  found.sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)
  return found[0]
}

const fileArg = process.argv[2] && statSync(process.argv[2], { throwIfNoEntry: false })?.isFile()
  ? resolve(process.argv[2])
  : null
const file = fileArg ?? roots.map(newestJsonl).filter(Boolean)[0]

if (!file) {
  console.error('FAIL: no session log found. Looked in:')
  for (const r of roots) console.error(`  - ${r}`)
  console.error('Pass a path: node check-turn-bracket.mjs <path-to-session.jsonl[.zstd]>')
  process.exit(1)
}

// Zstandard magic 28 B5 2F FD → compressed; decompress via `zstd -dc`.
let text
let source = 'text'
try {
  const buf = readFileSync(file)
  if (buf.length >= 4 && buf[0] === 0x28 && buf[1] === 0xb5 && buf[2] === 0x2f && buf[3] === 0xfd) {
    text = execFileSync(ZSTD_BIN, ['-dc', file], { maxBuffer: 512 * 1024 * 1024 }).toString('utf8')
    source = 'zstd'
  } else {
    text = buf.toString('utf8')
  }
} catch (e) {
  console.error(`FAIL: cannot read/decompress session log: ${file} (${e.message})`)
  process.exit(1)
}

// Parse each JSONL line as a SessionEvent envelope; the kind is the "type" field.
const types = []
for (const line of text.split('\n')) {
  const t = line.trim()
  if (!t.length) continue
  try {
    const ev = JSON.parse(t)
    types.push(typeof ev?.type === 'string' ? ev.type : null)
  } catch {
    types.push(null)
  }
}
console.log(`session log: ${file} (${types.length} events, ${source})`)

const idxOf = (needle) => types.findIndex((t) => t === needle)
const start = idxOf(TURN_START)
const end = idxOf(TURN_END)
const gateIdx = GATES.map((g) => ({ gate: g, idx: idxOf(g) }))
const foundGates = gateIdx.filter((g) => g.idx !== -1)

console.log(`turn/start at event ${start < 0 ? 'MISSING' : start}; turn/end at event ${end < 0 ? 'MISSING' : end}`)
for (const g of gateIdx) console.log(`  ${g.gate}: ${g.idx === -1 ? 'MISSING' : `event ${g.idx}`}`)

const failures = []
if (start < 0) failures.push('turn/start not found')
if (end < 0) failures.push('turn/end not found')
if (foundGates.length < 5) {
  failures.push(`gate chain incomplete: ${foundGates.length}/5 gates found (expected x→y→z→a→b)`)
}
if (start >= 0 && end >= 0) {
  const inBracket = gateIdx.filter((g) => g.idx > start && g.idx < end)
  if (inBracket.length !== 5) failures.push('not all five gates are inside the turn bracket')
  for (let i = 1; i < GATES.length; i++) {
    const a = gateIdx[i - 1].idx, b = gateIdx[i].idx
    if (a !== -1 && b !== -1 && !(a < b)) failures.push(`order violated: ${GATES[i - 1]} must precede ${GATES[i]}`)
  }
  // none re-openable: each gate must occur exactly once in the bracket region.
  for (const g of GATES) {
    const n = types.slice(Math.max(0, start), Math.min(types.length, end + 1)).filter((t) => t === g).length
    if (n > 1) failures.push(`${g} appears ${n} times inside the bracket (re-opened)`)
  }
}

if (failures.length) {
  console.error('TURN BRACKET TEST: FAIL')
  for (const f of failures) console.error(`  - ${f}`)
  console.error('Interpretation: until the harness cooperation in build/plugin/gate-events-spec.md §4')
  console.error('lands (extend SessionEventMap + emit in the loop driver), fractal/gate-* do not')
  console.error('exist in the log — this failure IS the expected first-contact evidence.')
  process.exit(1)
}
console.log('TURN BRACKET TEST: PASS — x→y→z→a→b emitted in order, once each, inside turn/start..turn/end')
