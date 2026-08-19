#!/usr/bin/env python3
"""
5QLN relay client — Hermes's hand into a live dsh session (the integration act).

Speaks the web UI's own HTTP RPC (/api/<method>) against a running dsh host
(default http://127.0.0.1:3080, the VPS's long-lived web process). This is the
SAME path the browser uses — the "normal followup/send path" — extended with
the correctingRef wire (relay patch, checkout 40496a9+).

Commands:
  create                  create a session (cwd defaults to the fractal-engine dir)
  prompt SID TEXT         queue a user turn (add --ref <heldRef> to forward a
                          human confirmation with correctingRef)
  held SID                print the open held refs + last held-surface + last card
  history SID             dump raw log events (seq, type, trimmed data) — evidence
  status SID              held + last gate-x/classify/card in one pass

Doctrine: the machine proposes, the human attests. This client only carries
Amihai's word + the machine's ref; it never speaks for him.
"""

import argparse
import json
import sys
import urllib.error
import urllib.request
import uuid

BASE = "http://127.0.0.1:3080"
DEFAULT_CWD = "/home/deploy/fractal-engine"


def rpc(method: str, payload: dict, timeout: int = 300):
    envelope = {
        "type": "client-request",
        "rpcId": str(uuid.uuid4()),
        "method": method,
        "payload": payload,
    }
    req = urllib.request.Request(
        f"{BASE}/api/{method}",
        data=json.dumps(envelope).encode(),
        headers={"content-type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        detail = e.read().decode()[:500]
        sys.exit(f"HTTP {e.code} on {method}: {detail}")
    if body.get("rpcId") != envelope["rpcId"]:
        sys.exit(f"rpcId mismatch on {method}")
    result = body.get("result")
    if not result or not result.get("ok"):
        sys.exit(f"{method} refused: {json.dumps(result)}")
    return result["value"]


def get_history(session_id: str, max_messages: int = 60):
    value = rpc("session.history", {"sessionId": session_id, "maxMessages": max_messages})
    events = [entry.get("event") for entry in value.get("events", []) if entry.get("event")]
    return events


def compute_open_holds(events):
    """Mirror of the loop driver's deriveOpenHeldRefs (agent.ts): held-pending
    gate-x opens a ref; an attested gate-x on a human-claimed turn closes the
    target (or all, when unqualified)."""
    refs, closed = [], set()
    claim_is_human, claim_seen = False, False
    for ev in events:
        t = ev.get("type")
        data = ev.get("data") or {}
        if t == "turn/start":
            claim_is_human, claim_seen = False, False
        elif t == "user/message":
            if not claim_seen:
                claim_is_human = (data.get("source") or {}).get("kind") == "user"
                claim_seen = True
        elif t == "fractal/gate-x":
            if data.get("state") == "held-pending":
                refs.append(str(data.get("claimRef")))
            elif data.get("state") == "attested" and claim_is_human:
                if data.get("targetRef") is None:
                    closed.update(refs)
                else:
                    closed.add(str(data.get("targetRef")))
    return [r for r in refs if r not in closed]


def last_of(events, types):
    for ev in reversed(events):
        if ev.get("type") in types:
            return ev
    return None


def cmd_create(args):
    value = rpc("session.create", {"cwd": args.cwd})
    print(value["sessionId"])


def cmd_prompt(args):
    payload = {
        "sessionId": args.session_id,
        "mode": "steer" if args.steer else "queue",
        "content": [{"type": "text", "text": args.text}],
    }
    if args.ref is not None:
        payload["correctingRef"] = args.ref
    value = rpc("session.prompt", payload)
    print(json.dumps(value))


def cmd_held(args):
    events = get_history(args.session_id, args.max_messages)
    open_holds = compute_open_holds(events)
    surface = last_of(events, ["fractal/held-surface"])
    card = last_of(events, ["fractal/card", "fractal/card-minimal"])
    print(json.dumps({
        "openHolds": open_holds,
        "lastHeldSurface": surface,
        "lastCard": card,
    }, indent=2))


def cmd_status(args):
    events = get_history(args.session_id, args.max_messages)
    open_holds = compute_open_holds(events)
    print(json.dumps({
        "openHolds": open_holds,
        "lastGateX": last_of(events, ["fractal/gate-x"]),
        "lastClassify": last_of(events, ["fractal/classify"]),
        "lastCard": last_of(events, ["fractal/card", "fractal/card-minimal"]),
        "lastHeldSurface": last_of(events, ["fractal/held-surface"]),
        "eventCount": len(events),
    }, indent=2))


def cmd_history(args):
    events = get_history(args.session_id, args.max_messages)
    for ev in events:
        data = json.dumps(ev.get("data"), ensure_ascii=False)
        if len(data) > 400:
            data = data[:400] + "…"
        print(f"{ev.get('seq')}\t{ev.get('type')}\t{data}")


def main():
    ap = argparse.ArgumentParser(description="5QLN relay client")
    sub = ap.add_subparsers(dest="cmd", required=True)

    p = sub.add_parser("create")
    p.add_argument("--cwd", default=DEFAULT_CWD)
    p.set_defaults(fn=cmd_create)

    p = sub.add_parser("prompt")
    p.add_argument("session_id")
    p.add_argument("text")
    p.add_argument("--ref", help="held claimRef for the correctingRef wire")
    p.add_argument("--steer", action="store_true")
    p.set_defaults(fn=cmd_prompt)

    p = sub.add_parser("held")
    p.add_argument("session_id")
    p.add_argument("--max-messages", type=int, default=60)
    p.set_defaults(fn=cmd_held)

    p = sub.add_parser("status")
    p.add_argument("session_id")
    p.add_argument("--max-messages", type=int, default=60)
    p.set_defaults(fn=cmd_status)

    p = sub.add_parser("history")
    p.add_argument("session_id")
    p.add_argument("--max-messages", type=int, default=60)
    p.set_defaults(fn=cmd_history)

    args = ap.parse_args()
    args.fn(args)


if __name__ == "__main__":
    main()
