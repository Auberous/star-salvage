# Rex-42 — Rive character spec

Build this in [rive.app](https://rive.app) (free). Follow the naming below
exactly — the app code wires up to these names, so a mismatch means the
animation won't trigger even if the file loads fine.

## File
- Export as `rex42.riv`
- One **Artboard** named `Rex42`

## State Machine
- Name the State Machine: `RexStateMachine`
- Add a **Number input** named `state` with these values our code will send:
  - `0` = Idle
  - `1` = Trouble
  - `2` = Celebrate
  - `3` = Low Moves / Worried
  - `4` = Defeated

Wire each value to a distinct animation/state in the graph, all looping back
to a transition that can receive the next `state` value at any time (i.e.
don't dead-end in Celebrate — it should be able to go back to Idle).

## What each state should convey (Royal Match's King is the reference)
1. **Idle (0)** — default resting loop. Subtle bob/blink, antenna twitch,
   occasional glance around. This plays most of the time.
2. **Trouble (1)** — plays when a sector/level first loads. Rex looks
   stressed — sparking, a loose panel, frantic gesture toward the board
   ("get in here and fix this!"). This is the moment that should make it
   obvious to the player that something needs their attention — the
   equivalent of the King stuck under rubble.
3. **Celebrate (2)** — plays on level win. Big, satisfying — arms up, spin,
   confetti-catching pose, whatever reads as triumphant for a robot.
4. **Low Moves / Worried (3)** — plays when moves are running low
   (≤3 left). Nervous glancing at a countdown, tapping foot.
5. **Defeated (4)** — plays on level loss. Slumped, sparking weakly, but
   not sad-sad — comedic, "well that didn't work" energy to keep the tone
   light per the GDD.

## Integration (for reference — already stubbed in code)
`src/components/RexCharacter.tsx` currently renders a code-only animated
placeholder with the same 5 states. Once `rex42.riv` exists, drop it in
`assets/rive/rex42.riv`, install `rive-react-native`, and swap the
placeholder body for a `<RiveRef stateMachineName="RexStateMachine" .../>`
that sets the `state` input to match. The component's public API
(`<RexCharacter state="idle" | "trouble" | "celebrate" | "worried" | "defeated" />`)
won't need to change — only its internals.

**Note:** `rive-react-native` requires a custom native build (EAS Build /
`expo prebuild`) — it will not run inside plain Expo Go or Expo Snack. Budget
for setting up an EAS development build when this is ready to wire in.
