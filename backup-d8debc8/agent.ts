/**
 * Default Agent driver over queued turns and step-boundary input. Every request
 * is derived from the session log.
 * @module dsh-agent-loop/agent
 */

import type {
  Agent,
  AgentCancelCause,
  AgentEventDispatch,
  AgentOptions,
  AgentStatus,
  CancelOptions,
  InboxTarget,
  PreStepDecision,
  RequestErrorAction,
} from '@deepseek-ai/dsh-agent'
import { Inbox, agentEvents, assembleContextFor } from '@deepseek-ai/dsh-agent'
import type { GenerateOptions, LlmCallConfig, Message, PreparedLlmCall } from '@deepseek-ai/dsh-llm'
import {
  BlockAssembler,
  LlmError,
  createAssistantMessage,
  deepFreeze,
  errorChain,
  markAgentLoopRequest,
} from '@deepseek-ai/dsh-llm'
import type { Scope } from '@deepseek-ai/dsh-scope'
import { createScope } from '@deepseek-ai/dsh-scope'
import type { EpochHeader, RequestContext, Session, SessionId, TurnEndReason, UserMessage } from '@deepseek-ai/dsh-session'
import { canonicalHeader, headerEquals } from '@deepseek-ai/dsh-session'
import { joinContextSections, renderContextSections, renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import type { PromptAssembly } from '@deepseek-ai/dsh-system-prompt'
import type { Context } from '@deepseek-ai/cordis'
import { RuntimeContextProjection } from './runtime-context.ts'
import { executeToolCalls } from './tool-calls.ts'

type Phase =
  | { kind: 'idle'; lastTurn: number }
  | {
    kind: 'maintenance'
    abort: AbortController
    lastTurn: number
    wakeRequested: boolean
  }
  | { kind: 'running'; abort: AbortController; turn: number; step: number; wakeRequested: boolean }

type StepEndReason = Extract<TurnEndReason, { kind: 'completed' | 'max-tokens' }>

type PreparedStep =
  | { kind: 'reject' }
  | { kind: 'enter'; messages: UserMessage[]; assembly: PromptAssembly }

/** Remove adapter-derived values before plugins propose the next request config. */
function requestProposal(header: EpochHeader): LlmCallConfig {
  if (header.adapterDefaults === undefined) return header.config
  const proposal = { ...header.config }
  if (header.adapterDefaults.reasoningEffort === true) delete proposal.reasoningEffort
  if (header.adapterDefaults.maxTokens === true) delete proposal.maxTokens
  return proposal
}

/** Drives one session through turn and step boundaries. */
export class ReactLoopAgent implements Agent {
  readonly inbox: Inbox
  private phase: Phase
  private activityDone: Promise<void> = Promise.resolve()

  /** The agent-scoped registration boundary; the lifecycle owner unwinds it after the driver exits. */
  readonly scope: Scope
  readonly ctx: Context

  /** Fused dispatcher, built once in the constructor so hot-path dispatches never allocate. */
  private readonly dispatch: AgentEventDispatch

  /** Whether this loop instance has appended its initial/resume request anchor. */
  private requestHeaderLogged = false
  private readonly runtimeContext: RuntimeContextProjection
  /**
   * Fractal gate chain state for the turn in flight: the durable turn/start and
   * claim seqs captured once, plus the gates already emitted (none re-openable).
   */
  private readonly turnGate: {
    turnRef: number
    claimRef: number
    emitted: Set<'x' | 'y' | 'z' | 'a' | 'b'>
    /** The axis field this turn DECLARED at its gate-x — re-handed byte-exact at gate-b. */
    declaredField: { mode?: 'inherited' | 'anchored'; anchor: number }
    /** The surface delta this turn DECLARED at its gate-x — re-handed at gate-b. */
    declaredDelta: number[]
  } = { turnRef: -1, claimRef: -1, emitted: new Set(), declaredField: { anchor: -1 }, declaredDelta: [] }

  constructor(
    private loopCtx: Context,
    public readonly id: SessionId,
    public readonly options: AgentOptions,
    public readonly session: Session,
  ) {
    this.dispatch = agentEvents(loopCtx, this)
    this.inbox = new Inbox(session, {
      inserted: (message) => { this.dispatch.emit('agent/inbox/inserted', { message }) },
      discarded: (message) => { this.dispatch.emit('agent/inbox/discarded', { message }) },
      claimed: (message, turn) => { this.dispatch.emit('agent/inbox/claimed', { message, turn }) },
    })
    const lastTurn = session.events.findLast(event => event.type === 'turn/start')?.data.turn ?? 0
    // A fresh session has no `session/end-seed`: the seed boundary is appended
    // only when a seed is supplied (session/src/index.ts:545-546). A fork child's
    // log is the parent's events plus one end-seed, so it is a SEEDED continuation
    // (no fresh-start hold there — the gate-x hold keys on the anchored
    // declaration, `parentHandoff === undefined`).
    this.phase = { kind: 'idle', lastTurn }
    this.scope = createScope(loopCtx, this)
    this.ctx = this.scope.ctx.extend({ agent: this })
    this.runtimeContext = new RuntimeContextProjection(this.ctx, session)
  }

  get status(): AgentStatus {
    return this.phase.kind === 'idle' || this.phase.kind === 'maintenance' ? 'idle' : 'running'
  }

  /** Commit a phase and publish its externally visible status transition. */
  private setPhase(next: Phase): void {
    const previousStatus = this.status
    this.phase = next
    const status = this.status
    if (status !== previousStatus) {
      this.dispatch.emit('agent/status', { status })
    }
  }

  send(message: UserMessage, target: InboxTarget, wakeup: boolean): void {
    // Waking input cannot join an aborted activity, so it starts the next turn.
    // Captured before the insertion so a reentrant cancel from a splice observer cannot reclassify it.
    const wakingAfterAbort = wakeup && this.phase.kind !== 'idle' && this.phase.abort.signal.aborted
    const resolvedTarget = wakingAfterAbort ? 'next-turn' : target
    this.inbox.splice(resolvedTarget, Infinity, 0, [message])
    if (wakeup) this.wakeDriver(wakingAfterAbort)
  }

  followup(input: UserMessage): void {
    this.send(input, 'next-turn', true)
  }

  steer(input: UserMessage): void {
    this.send(input, 'next-step', true)
  }

  inject(input: UserMessage): void {
    this.send(input, 'next-step', false)
  }

  cancel(cause: AgentCancelCause, options: CancelOptions = {}): void {
    if (!options.keepInbox) {
      this.inbox.clear()
      if (this.phase.kind !== 'idle') this.phase.wakeRequested = false
    }
    if (this.phase.kind !== 'idle') this.phase.abort.abort(cause)
  }

  runMaintenance<T>(job: (signal: AbortSignal) => Promise<T>): Promise<T> {
    if (this.phase.kind !== 'idle') throw new Error(`agent "${this.id}" already has active work`)
    const done = Promise.withResolvers<void>()
    const maintenance: Phase = {
      kind: 'maintenance',
      abort: new AbortController(),
      lastTurn: this.phase.lastTurn,
      wakeRequested: false,
    }
    this.setPhase(maintenance)
    this.activityDone = done.promise
    return (async () => {
      try {
        return await job(maintenance.abort.signal)
      } finally {
        this.setPhase({ kind: 'idle', lastTurn: maintenance.lastTurn })
        if (maintenance.wakeRequested && this.inbox.hasPending) this.wakeDriver()
        done.resolve()
      }
    })()
  }

  /**
   * Start one driver, or latch its wake behind maintenance or an aborted
   * activity. A wake sent while idle always opens its turn boundary, even
   * when its message was cleared; only a latched replay is suppressed when
   * the queue no longer holds the wake.
   * @param wakeAfterAbort - the {@link send} classification, captured before
   *   the inbox insertion so a reentrant cancel cannot reclassify it.
   */
  private wakeDriver(wakeAfterAbort = false): void {
    if (this.phase.kind !== 'idle') {
      // Maintenance and aborted drivers cannot deliver the wake: latch it for
      // replay at convergence. Live drivers claim queued work themselves;
      // disposal never latches, so teardown waits on no model turn.
      const reason = this.phase.abort.signal.reason as AgentCancelCause | undefined
      if (reason?.kind !== 'disposed' && (this.phase.kind === 'maintenance' || wakeAfterAbort)) {
        this.phase.wakeRequested = true
      }
      return
    }
    const driver = Promise.withResolvers<void>()
    this.activityDone = driver.promise
    this.setPhase({
      kind: 'running',
      abort: new AbortController(),
      turn: this.phase.lastTurn,
      step: 0,
      wakeRequested: false,
    })
    this.loopCtx.agents.withInitiator(this, () => this.kick()).then(driver.resolve, driver.reject)
  }

  async whenIdle(): Promise<void> {
    let activity: Promise<void>
    do {
      await (activity = this.activityDone)
    } while (activity !== this.activityDone)
  }

  /** Report one failure at its live boundary, then preserve it for driver containment. */
  private throwError(error: unknown): never {
    const turn = this.phase.kind === 'running' ? this.phase.turn : this.phase.lastTurn
    const step = this.phase.kind === 'running' ? this.phase.step : 0
    this.dispatch.emit('agent/error', { turn, step, error })
    throw error
  }

  private async kick(): Promise<void> {
    try {
      while (await this.turn()) {}
    } catch (_error) {
      // Reported failures and cancellation are contained at the driver boundary.
    } finally {
      /* v8 ignore next -- kick owns a running phase until this driver boundary */
      if (this.phase.kind === 'running') {
        const { turn, wakeRequested } = this.phase
        this.setPhase({ kind: 'idle', lastTurn: turn })
        if (wakeRequested && this.inbox.hasPending) this.wakeDriver()
      }
    }
  }

  private async preStep(target: InboxTarget, position: { turn: number; step: number }): Promise<PreparedStep> {
    /* v8 ignore next -- private callers establish the running phase before proposing a step */
    if (this.phase.kind !== 'running') throw new Error(`agent "${this.id}": pre-step outside running phase`)
    const signal = this.phase.abort.signal
    const claimed = this.inbox.claim(target, position.turn)
    const assembly = await this.loopCtx.systemPrompt.assemble(assembleContextFor(this, signal))
    signal.throwIfAborted()
    const sections = renderContextSections(assembly)
    const context = this.runtimeContext.project(joinContextSections(sections), sections)
    const decision = await this.dispatch.waterfall(
      'agent/pre-step', { messages: claimed, ...position, signal },
      (): Promise<PreStepDecision> => Promise.resolve<PreStepDecision>({
        kind: 'enter',
        messages: context === undefined ? claimed : [...claimed, context],
      }),
    )
    signal.throwIfAborted()
    return decision.kind === 'reject' ? decision : { ...decision, assembly }
  }

  /** Derive the mechanically open held refs: held-pending gate-x refs minus any
   *  closed by a later attested gate-x in a human-claim turn. Refs only. */
  private deriveOpenHeldRefs(): string[] {
    const refs: string[] = []
    const closed = new Set<string>()
    let claimIsHuman = false
    let claimSeen = false
    for (const event of this.session.events) {
      switch (event.type) {
        case 'turn/start':
          claimIsHuman = false
          claimSeen = false
          break
        case 'user/message':
          if (!claimSeen) {
            claimIsHuman = event.data.source.kind === 'user'
            claimSeen = true
          }
          break
        case 'fractal/gate-x':
          if (event.data.state === 'held-pending') {
            refs.push(String(event.data.claimRef))
          } else if (event.data.state === 'attested' && claimIsHuman) {
            if (event.data.targetRef === undefined) {
              for (const ref of refs) closed.add(ref)
            } else {
              closed.add(event.data.targetRef)
            }
          }
          break
        default:
          break
      }
    }
    return refs.filter(ref => !closed.has(ref))
  }

  /** Open one turn before claiming its first proposed step. */
  private async turn(): Promise<boolean> {
    if (this.phase.kind !== 'running') {
      this.throwError(new Error(`agent "${this.id}": turn without driver reservation`))
    }
    const phase = this.phase
    const { signal } = phase.abort
    signal.throwIfAborted()
    const turn = phase.turn + 1
    try {
      this.session.append('turn/start', { turn })
    } catch (error: unknown) {
      this.throwError(error)
    }
    // turn/start just entered the log; its seq pins every gate of this turn.
    this.turnGate.turnRef = this.session.events.at(-1)?.seq ?? -1
    this.turnGate.claimRef = -1
    this.turnGate.emitted.clear()
    this.turnGate.declaredField = { anchor: -1 }
    this.turnGate.declaredDelta = []
    phase.turn = turn
    let turnEnds: TurnEndReason | null = null
    let target: InboxTarget = 'next-turn'
    try {
      while (true) {
        signal.throwIfAborted()
        const step = phase.step + 1
        const decision = await this.preStep(target, { turn, step })
        if (decision.kind === 'reject') {
          turnEnds = { kind: 'blocked' }
          return false
        }
        if (turnEnds && decision.messages.length === 0) break
        // A removed waking message or an enter decision rewritten to empty
        // still owns the initial turn boundary, but it spends no model call.
        if (phase.step === 0 && decision.messages.length === 0) {
          turnEnds = { kind: 'completed' }
          return false
        }
        signal.throwIfAborted()
        this.session.append('step/start', { turn, step })
        phase.step = step
        try {
          for (const message of decision.messages) {
            this.session.append('user/message', message, { surfaceOp: 'append' })
          }
          // fractal gate x (S→G): the claim is admitted. Capture the claim seq
          // once (the FIRST user/message of the turn). `mode` (inherited vs
          // anchored) is the human's x-gate confirmation (DESIGN.md §7), so only
          // `anchor` is emitted; `delta` declares the new surface's birth event ref (`[claimRef]`).
          if (!this.turnGate.emitted.has('x')) {
            if (this.turnGate.claimRef < 0 && decision.messages.length > 0) {
              this.turnGate.claimRef = this.session.seq - decision.messages.length
            }
            // Hold doctrine (DESIGN.md §6): surface the open holds INSIDE this
            // turn's bracket, BEFORE the new gate-x (before the new work), when
            // the claim is human-authored. Log-only, gates nothing.
            if (decision.messages[0]?.source.kind === 'user') {
              const openHolds = this.deriveOpenHeldRefs()
              if (openHolds.length > 0) {
                this.session.append('fractal/held-surface', {
                  state: 'mechanical',
                  source: 'mechanical',
                  turnRef: this.turnGate.turnRef,
                  held: openHolds,
                  count: openHolds.length,
                })
              }
            }
            // ∞0′ INHERITANCE (DESIGN.md §7 line 48 + the ∞0′ resolution): at
            // gate-x the current turn's gate-b does not exist yet (it emits only
            // in the turn's `finally`), so the last `fractal/gate-b` in the log
            // IS the parent's handoff — the fork seed's parent handoff for a
            // seeded first turn, the previous turn's handoff for a later turn.
            // A continuation copies the handed field BYTE-EXACT (inheritance,
            // never accumulation); a true fresh start anchors at the claim's own
            // seq (the §7 fallback's first rung — always ≥ 0, see design note §3).
            const parentHandoff = this.session.events.findLast(event => event.type === 'fractal/gate-b')
            this.turnGate.declaredField = parentHandoff === undefined
              ? { anchor: this.turnGate.claimRef }
              : { ...parentHandoff.data.nextAxis.field }
            // The declared delta (DESIGN.md §7 line 49): the new surface's birth
            // event reference — this turn's claimRef, an event ref. Declared
            // fresh at each x-gate; it never enters the equality test.
            this.turnGate.declaredDelta = [this.turnGate.claimRef]
            // CLASSIFIER (DESIGN.md §6 line 42): propose the class, never gate.
            // Signals: the claim's source, the open holds, and the
            // anchored/inherited declaration (the SAME predicate as the D7
            // inheritance selection). Only human claims are classified.
            const anchored = parentHandoff === undefined
            const claim = decision.messages[0]
            let correctingRef: string | undefined
            if (claim?.source.kind === 'user') correctingRef = claim.source.correctingRef
            const correctionTarget = correctingRef !== undefined && correctingRef !== ''
              && this.deriveOpenHeldRefs().includes(correctingRef)
              ? correctingRef
              : undefined
            // MODE MARKING (D7 boundary item 1; DESIGN.md §7): the human's word
            // confirms the held declaration — record its mode on the field. The
            // confirmed declaration is a fresh (anchored) declaration (rule 5),
            // so the mode is 'anchored'. The marked field rides the re-hand and
            // the next descent byte-exact (inheritance, never accumulation).
            if (correctionTarget !== undefined) {
              this.turnGate.declaredField = { ...this.turnGate.declaredField, mode: 'anchored' }
            }
            // The gate-x state/source: the correction closure (attested,
            // emergent) vs the hold refinement (anchored → held-pending,
            // inherited → mechanical).
            let gateState: 'attested' | 'held-pending' | 'mechanical' = 'mechanical'
            if (correctionTarget !== undefined) gateState = 'attested'
            else if (anchored) gateState = 'held-pending'
            const gateSource: 'emergent' | 'mechanical' = correctionTarget !== undefined ? 'emergent' : 'mechanical'
            if (claim?.source.kind === 'user') {
              let classification: 'question' | 'correction' | 'continuation' = 'continuation'
              if (correctionTarget !== undefined) classification = 'correction'
              else if (anchored) classification = 'question'
              this.session.append('fractal/classify', {
                state: 'mechanical',
                source: 'mechanical',
                turnRef: this.turnGate.turnRef,
                claimRef: this.turnGate.claimRef,
                class: classification,
                ...(correctionTarget !== undefined ? { targetRef: correctionTarget } : {}),
              })
            }
            this.turnGate.emitted.add('x')
            this.session.append('fractal/gate-x', {
              gate: 'x',
              state: gateState,
              source: gateSource,
              turnRef: this.turnGate.turnRef,
              claimRef: this.turnGate.claimRef,
              field: this.turnGate.declaredField,
              delta: this.turnGate.declaredDelta,
              ...(correctionTarget !== undefined ? { targetRef: correctionTarget } : {}),
            })
          }
          // max-tokens is sticky: once any step hits the ceiling, later steps
          // that complete normally must not downgrade the turn outcome.
          const stepEnd = await this.step(decision.assembly)
          // max-tokens stays sticky: a later completed step must not
          // downgrade the turn outcome.
          if (turnEnds === null || turnEnds.kind !== 'max-tokens') turnEnds = stepEnd
          // fractal gate a (P→V): the step's execution/response completed and is
          // about to be committed by step/end. `gradientRef` (the chosen ∇) has
          // no mechanical source — emitted empty.
          if (!this.turnGate.emitted.has('a')) {
            this.turnGate.emitted.add('a')
            this.session.append('fractal/gate-a', {
              gate: 'a',
              state: 'mechanical',
              source: 'mechanical',
              turnRef: this.turnGate.turnRef,
              claimRef: this.turnGate.claimRef,
              gradientRef: '',
            })
          }
        } finally {
          this.session.append('step/end', { turn, step })
        }
        signal.throwIfAborted()
        if (turnEnds && this.inbox.nextStep.length === 0) {
          await this.dispatch.serial('agent/turn-stopping', { turn, signal })
          signal.throwIfAborted()
        }
        if (turnEnds && this.inbox.nextStep.length === 0) break
        target = 'next-step'
      }
    } catch (error: unknown) {
      if (signal.aborted) {
        turnEnds = { kind: 'aborted', reason: signal.reason as AgentCancelCause }
        throw error
      }
      // Every failure is structured: an `LlmError` keeps its facts, anything
      // else flattens to `errorChain` text under the `UNKNOWN` code.
      turnEnds = {
        kind: 'error',
        error: error instanceof LlmError
          ? error.failure
          : { message: errorChain(error), code: 'UNKNOWN' },
      }
      this.throwError(error)
    } finally {
      try {
        // fractal gate b (V→next S): the handoff, emitted before turn/end closes
        // the bracket. `artifactRef` = the turn's product (last assistant
        // message). `nextAxis` re-hands the turn's declared axis byte-exact (D7
        // ∞0′ inheritance); `nextClaimRef` (the ∞0′) has no mechanical source and stays ''.
        if (!this.turnGate.emitted.has('b')) {
          this.turnGate.emitted.add('b')
          this.session.append('fractal/gate-b', {
            gate: 'b',
            state: 'mechanical',
            source: 'mechanical',
            turnRef: this.turnGate.turnRef,
            claimRef: this.turnGate.claimRef,
            artifactRef: this.session.events.findLast(event => event.type === 'assistant/message')?.seq ?? -1,
            nextAxis: { field: this.turnGate.declaredField, delta: this.turnGate.declaredDelta },
            nextClaimRef: '',
          })
        }
        // fractal card (before turn/end closes the bracket): the loop driver's
        // MECHANICAL whole-value card — the six elements as mechanical facts.
        // `corruption` and `verdict` are derived readings (a proposal) computed
        // ONLY by the centrifuge projection (DESIGN.md §5 "a reading of the log,
        // never a second authority"); the loop driver emits their mechanical
        // zero/null here. Refs/counts only, never reconstructable content.
        {
          let emergent = 0
          let mechanical = 0
          const alphaThread: number[] = []
          const inf0Trajectory: string[] = []
          for (const event of this.session.events) {
            switch (event.type) {
              case 'fractal/gate-x':
              case 'fractal/gate-z':
              case 'fractal/gate-a':
                if (event.data.source === 'emergent') emergent += 1
                else mechanical += 1
                break
              case 'fractal/gate-y':
                alphaThread.push(event.data.patternRef)
                if (event.data.source === 'emergent') emergent += 1
                else mechanical += 1
                break
              case 'fractal/gate-b':
                if (event.data.nextClaimRef !== '') inf0Trajectory.push(event.data.nextClaimRef)
                if (event.data.source === 'emergent') emergent += 1
                else mechanical += 1
                break
              default:
                break
            }
          }
          this.session.append('fractal/card', {
            alphaThread,
            inf0Trajectory,
            sourceRatios: { emergent, mechanical },
            corruption: { L1: 0, L2: 0, L3: 0, L4: 0, V0: 0 },
            verdict: null,
            held: this.deriveOpenHeldRefs(),
            honestLimit: 'Exact-pattern verdict — resonance is human.',
            state: 'mechanical',
            source: 'mechanical',
            turnRef: this.turnGate.turnRef,
          })
        }
        // oxlint-disable-next-line typescript/no-non-null-assertion -- every exit assigns a turn ending
        this.session.append('turn/end', { turn, reason: turnEnds! })
      } catch (error: unknown) {
        this.throwError(error)
      }
    }
    if (!this.inbox.hasPending) return false
    phase.abort = new AbortController()
    // A fresh controller makes a latch set on the old one stale: the live driver claims the queue itself.
    phase.wakeRequested = false
    phase.step = 0
    return true
  }

  private async step(assembly: PromptAssembly): Promise<StepEndReason | null> {
    /* v8 ignore next -- private callers establish the running phase before executing a step */
    if (this.phase.kind !== 'running') throw new Error(`agent "${this.id}": step outside running phase`)
    const { turn, step, abort: { signal } } = this.phase
    signal.throwIfAborted()
    const system = renderPrompt(assembly)

    while (true) {
      const { request, preparedCall } = await this.buildRequest(
        turn, step, assembly.tools, system, this.session.deriveMessages(), signal,
      )
      const assembler = new BlockAssembler()
      const chunkSeqs: number[] = []
      const stream = preparedCall?.stream(request) ?? this.loopCtx.llm.stream(request)
      signal.throwIfAborted()
      for await (const chunk of stream) {
        signal.throwIfAborted()
        chunkSeqs.push(this.session.append('assistant/chunk', { turn, step, chunk }).seq)
        assembler.push(chunk)
      }
      signal.throwIfAborted()
      const finish = assembler.finish
      if (finish.kind === 'error' || finish.kind === 'aborted') {
        const action = await this.dispatch.waterfall(
          'agent/request-error', {
            turn,
            step,
            provider: request.provider,
            failure: finish.failure,
            retryPolicy: preparedCall?.retryPolicy,
            signal,
          },
          () => Promise.resolve<RequestErrorAction>(undefined),
        )
        signal.throwIfAborted()
        if (action?.kind !== 'retry') {
          throw new LlmError(finish.failure.message, finish.failure.code, finish.failure)
        }
        continue
      }

      const message = createAssistantMessage({
        content: assembler.blocks(),
        source: {
          provider: request.provider,
          model: request.model,
          ...assembler.replayState !== undefined ? { replayState: assembler.replayState } : {},
        },
      })
      this.session.append(
        'assistant/message',
        {
          turn,
          step,
          message,
          ...assembler.usage === undefined ? {} : { usage: assembler.usage },
        },
        { surfaceOp: 'append', sourceEventSeqs: chunkSeqs },
      )
      // fractal gate y (G→Q): generation's artifact (the assistant message) is
      // recorded. `patternRef` = this message's seq; `echoes` = the raw chunk
      // seqs that built it (the {α'} self-similar confirmations).
      if (!this.turnGate.emitted.has('y')) {
        this.turnGate.emitted.add('y')
        this.session.append('fractal/gate-y', {
          gate: 'y',
          state: 'mechanical',
          source: 'mechanical',
          turnRef: this.turnGate.turnRef,
          claimRef: this.turnGate.claimRef,
          patternRef: this.session.events.at(-1)?.seq ?? -1,
          echoes: chunkSeqs,
        })
      }
      if (finish.kind === 'max-tokens') return { kind: 'max-tokens' }

      const toolCalls = message.content.filter(block => block.type === 'tool-call')
      // fractal gate z (Q→P): the guard has evaluated the output; execution
      // begins (tool execution, or the no-op commit of a tool-less answer).
      // `resonanceRef` (the φ⋂Ω lock) has no mechanical source — emitted empty.
      if (!this.turnGate.emitted.has('z')) {
        this.turnGate.emitted.add('z')
        this.session.append('fractal/gate-z', {
          gate: 'z',
          state: 'mechanical',
          source: 'mechanical',
          turnRef: this.turnGate.turnRef,
          claimRef: this.turnGate.claimRef,
          resonanceRef: '',
        })
      }
      if (toolCalls.length === 0) return { kind: 'completed' }
      const { concluded } = await executeToolCalls(
        this.loopCtx, turn, step, toolCalls, signal,
        context => this.inbox.splice('next-step', this.inbox.nextStep.length, 0, [context]),
      )
      return concluded ? { kind: 'completed' } : null
    }
  }

  /**
   * Compose one frozen request and bind it to the adapter registration that
   * resolved its exact-model defaults.
   */
  private async buildRequest(
    turn: number,
    step: number,
    tools: GenerateOptions['tools'] & object,
    system: string,
    boundaryMessages: Message[],
    signal: AbortSignal,
  ): Promise<{ request: GenerateOptions; preparedCall?: PreparedLlmCall }> {
    const { session } = this

    // A loop instance starts from its declared route, restoring only an explicit
    // effort owned by that exact model. Later steps re-resolve marked defaults.
    const persistedHeader = session.requestHeader()
    const persistedConfig = persistedHeader?.config
    const route = { provider: this.options.provider ?? '', model: this.options.model ?? '' }
    const reasoningEffort = persistedConfig?.provider === route.provider
      && persistedConfig.model === route.model
      && persistedHeader?.adapterDefaults?.reasoningEffort !== true
      ? persistedConfig.reasoningEffort
      : undefined
    const maxTokens = this.options.maxTokens
    const seedConfig = deepFreeze(structuredClone(
      this.requestHeaderLogged
        // oxlint-disable-next-line typescript/no-non-null-assertion -- the instance logged the header it now folds
        ? requestProposal(persistedHeader!)
        : {
          ...route,
          ...reasoningEffort === undefined ? {} : { reasoningEffort },
          ...maxTokens === undefined ? {} : { maxTokens },
        },
    ))
    const proposedConfig = await this.dispatch.waterfall(
      'agent/request', { turn, step, signal },
      () => Promise.resolve(seedConfig),
    )
    signal.throwIfAborted()
    if (!proposedConfig.provider || !proposedConfig.model) {
      throw new Error(`agent "${this.id}" has no provider/model: set AgentOptions.provider and AgentOptions.model or supply both via the agent/request waterfall`)
    }
    let config: LlmCallConfig
    let preparedCall: PreparedLlmCall | undefined
    try {
      preparedCall = await this.loopCtx.llm.prepareCall(proposedConfig, signal)
      config = preparedCall.config
    } catch (error: unknown) {
      // Middleware may serve an unregistered route; terminal dispatch still requires an adapter.
      if (!(error instanceof LlmError) || error.code !== 'NO_ADAPTER') throw error
      config = proposedConfig
    }
    signal.throwIfAborted()

    const header = canonicalHeader({
      config,
      ...preparedCall === undefined ? {} : { adapterDefaults: preparedCall.adapterDefaults },
      ...system ? { system } : {},
      ...tools.length > 0 ? { tools } : {},
    })
    const baseline = this.session.requestHeader()
    if (!this.requestHeaderLogged) {
      this.session.append('request/header', { header, reason: baseline === undefined ? 'initial' : 'resume' })
      this.requestHeaderLogged = true
    } else if (baseline === undefined || !headerEquals(baseline, header)) {
      this.session.append('request/header', { header, reason: 'change' })
    }

    const contextWindow = preparedCall?.context?.contextWindow
    const requestContext: RequestContext = {
      provider: config.provider,
      model: config.model,
      ...contextWindow === undefined ? {} : { contextWindow },
    }
    const previousContext = session.requestContext()
    if (previousContext?.provider !== requestContext.provider
      || previousContext.model !== requestContext.model
      || previousContext.contextWindow !== requestContext.contextWindow) {
      session.append('request/context', requestContext)
    }
    signal.throwIfAborted()

    const request = markAgentLoopRequest(deepFreeze({
      ...header.config,
      messages: boundaryMessages,
      ...header.system !== undefined ? { system: header.system } : {},
      ...header.tools !== undefined ? { tools: header.tools } : {},
      sessionId: this.session.id,
      signal,
    }))
    return { request, ...preparedCall === undefined ? {} : { preparedCall } }
  }
}
