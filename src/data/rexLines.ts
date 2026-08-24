export const REX_LINES = {
  greeting: [
    "Rex-42 online. Try not to short-circuit anything, meatbag.",
    "Back in the field! Let's patch this place up.",
  ],
  bigCascade: [
    "Whoa, chain reaction! I felt that in my chassis.",
    "Now THAT'S efficient repair work.",
  ],
  plasmaCleared: [
    "Plasma contained. My paint job thanks you.",
    "One less leak between us and a very bad day.",
  ],
  iceCracked: [
    "Ice cracking... hit it again!",
    "Almost thawed — one more pass.",
  ],
  iceCleared: [
    "Coolant line's flowing again. Nice.",
  ],
  debrisCleared: [
    "That's another chunk off me — keep going!",
    "I can move my arm again. Progress!",
    "Nice, the pile's shifting. Don't stop now.",
  ],
  gravityShift: [
    "Brace yourself — gravity's flipping!",
    "Whoa! Down is now sideways. Adjusting.",
  ],
  lowMoves: [
    "We're running low on moves, partner.",
  ],
  levelWon: [
    "Sector secured! Commander Holt will be pleased.",
    "Systems green across the board. Great work.",
  ],
  levelLost: [
    "Out of moves — but the station's not going anywhere. Try again?",
  ],
  idle: [
    "Scanning for your next move...",
    "Take your time. I'm not going anywhere. I'm bolted down.",
  ],
} as const;

export type RexLineKey = keyof typeof REX_LINES;

export function randomRexLine(key: RexLineKey): string {
  const lines = REX_LINES[key];
  return lines[Math.floor(Math.random() * lines.length)];
}
