#!/usr/bin/env node
// Card checker — asserts, against ONE headless run's session log:
//   (a) card-structure: a `fractal/card` event exists BEFORE `turn/end`
//       (inside the turn bracket) and carries exactly the six card elements
//       with `state: mechanical`, `source: mechanical`;
//   (b) structure-only: no field in the card payload can reconstruct content —
//       the payload is exactly { six elements + honestLimit + state/source/turnRef }
//       and every value is a ref/count/verdict/literal (never text);
//   (c) never-attests (envelope): the card carries no `attested`/`status`/
//       `attestation` field; `state`/`source` are exactly 'mechanical';
//   (f) turn/end checkpoint leg: the card's seq is < the `turn/end` seq.
//
// The session log is Zstandard-compressed JSONL; each line is one SessionEvent
// envelope {"type":…,"seq":N,"data":{…}}. seq is zero-based. This checker
// decompresses with `zstd -dc` and parses full objects (not just `type`).

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { homedir } from 'node:os'

const ZSTD_BIN = process.env.ZSTD_BIN || '/usr/bin/zstd'
const CARD_TYPE = 'fractal/card'
const TURN_END = 'turn/end'
const TURN_START = 'turn/start'

const SIX_ELEMENTS = ['alphaThread', 'inf0Trajectory', 'sourceRatios', 'corruption', 'verdict', 'held']
const ALLOWED_KEYS = new Set([...SIX_ELEMENTS, 'honestLimit', 'state', 'source', 'turnRef'])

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

const failures = []
function fail(msg) {
  failures.push(msg)
  console.error(`  - ${msg}`)
}

if (!file) {
  console.error('FAIL: no session log found. Pass a path: node check-card.mjs <path-to-session.jsonl[.zstd]>')
  process.exit(1)
}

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

const events = []
for (const line of text.split('\n')) {
  const t = line.trim()
  if (!t.length) continue
  try {
    events.push(JSON.parse(t))
  } catch {
    // tolerate a malformed trailing line; the type parse below treats it as unknown
    events.push(null)
  }
}
console.log(`session log: ${file} (${events.length} events, ${source})`)

const cards = events.filter(e => e && e.type === CARD_TYPE)
const turnStarts = events.filter(e => e && e.type === TURN_START)
const turnEnds = events.filter(e => e && e.type === TURN_END)

// (a) + (f): the card exists before turn/end (inside the bracket).
if (cards.length === 0) {
  fail(`no ${CARD_TYPE} event found in the log`)
} else if (turnEnds.length === 0) {
  fail(`no ${TURN_END} event found — cannot assert the card's bracket position`)
} else {
  const card = cards[0]
  const end = turnEnds[0]
  const start = turnStarts[0]
  console.log(`card seq=${card.seq}; turn/start seq=${start ? start.seq : 'MISSING'}; turn/end seq=${end.seq}`)
  if (start && !(card.seq > start.seq)) fail(`card seq ${card.seq} is not after turn/start seq ${start.seq}`)
  if (!(card.seq < end.seq)) fail(`card seq ${card.seq} is not before turn/end seq ${end.seq} (checkpoint must ride the bracket)`)
}

for (const card of cards) {
  const data = card.data ?? {}
  const keys = Object.keys(data).sort()

  // (a): exactly the six elements + the fixed envelope.
  for (const el of SIX_ELEMENTS) {
    if (!Object.hasOwn(data, el)) fail(`card seq ${card.seq} is missing element "${el}" (keys: ${keys.join(', ')})`)
  }
  const extra = keys.filter(k => !ALLOWED_KEYS.has(k))
  if (extra.length) fail(`card seq ${card.seq} has unexpected keys: ${extra.join(', ')} (allowed: ${[...ALLOWED_KEYS].sort().join(', ')})`)

  // (c): no attestation fields; state/source exactly mechanical.
  for (const k of ['attested', 'status', 'attestation', 'held-pending']) {
    if (Object.hasOwn(data, k)) fail(`card seq ${card.seq} carries an attestation field "${k}" — the machine never attests`)
  }
  if (data.state !== 'mechanical') fail(`card seq ${card.seq} state is ${JSON.stringify(data.state)}, expected 'mechanical'`)
  if (data.source !== 'mechanical') fail(`card seq ${card.seq} source is ${JSON.stringify(data.source)}, expected 'mechanical'`)

  // (b): structure only — refs/counts/hashes/verdicts; nothing reconstructable.
  const intArr = (v) => Array.isArray(v) && v.every(x => Number.isSafeInteger(x) && x >= 0)
  if (!intArr(data.alphaThread)) fail(`card seq ${card.seq} alphaThread must be an array of non-negative ints (got ${JSON.stringify(data.alphaThread)})`)
  if (!Array.isArray(data.inf0Trajectory) || !data.inf0Trajectory.every(x => typeof x === 'string')) {
    fail(`card seq ${card.seq} inf0Trajectory must be an array of strings`)
  }
  if (!Array.isArray(data.held) || !data.held.every(x => typeof x === 'string')) {
    fail(`card seq ${card.seq} held must be an array of strings`)
  }
  const counts = ['emergent', 'mechanical']
  const src = data.sourceRatios
  if (!src || counts.some(k => !Number.isSafeInteger(src[k]) || src[k] < 0)) {
    fail(`card seq ${card.seq} sourceRatios must be { emergent, mechanical } of non-negative ints`)
  }
  const codes = ['L1', 'L2', 'L3', 'L4', 'V0']
  const cor = data.corruption
  if (!cor || codes.some(k => !Number.isSafeInteger(cor[k]) || cor[k] < 0)) {
    fail(`card seq ${card.seq} corruption must be { L1, L2, L3, L4, V0 } of non-negative ints`)
  }
  if (data.verdict !== null && !['STASIS', 'MOVING', 'recast'].includes(data.verdict)) {
    fail(`card seq ${card.seq} verdict is ${JSON.stringify(data.verdict)}, expected null | STASIS | MOVING | recast`)
  }
  if (data.honestLimit !== 'Exact-pattern verdict — resonance is human.') {
    fail(`card seq ${card.seq} honestLimit must be the fixed constant, got ${JSON.stringify(data.honestLimit)}`)
  }
  if (!Number.isSafeInteger(data.turnRef) || data.turnRef < 0) {
    fail(`card seq ${card.seq} turnRef must be a non-negative int (got ${JSON.stringify(data.turnRef)})`)
  }
}

if (failures.length) {
  console.error('CARD TEST: FAIL')
  console.error('Event sequence around the card:')
  const cardSeq = cards[0]?.seq ?? -1
  for (const e of events) {
    if (e && typeof e.seq === 'number' && Math.abs(e.seq - cardSeq) <= 2) {
      console.error(`  seq=${e.seq} type=${e.type} data=${JSON.stringify(e.data).slice(0, 120)}`)
    }
  }
  process.exit(1)
}
console.log(`CARD TEST: PASS — ${cards.length} card checkpoint(s), six elements, structure-only, state/source mechanical, inside the turn bracket`)
