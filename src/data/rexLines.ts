export const REX_LINES = {
  greeting: [
    "Rex-42 online. Try not to short-circuit anything, meatbag.",
    "Back in the field! Let's patch this place up.",
  ],
  trapped: [
    "It's heavy — get this off me before it stacks higher!",
    "Every second this piles up! Clear me a gap!",
  ],
  bigCascade: [
    "Whoa, chain reaction! I felt the weight shift!",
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
    "That's some weight off — keep going!",
    "I can move my arm again. Progress!",
    "Nice, the pile's shifting. Don't stop now.",
  ],
  gravityShift: [
    "Brace yourself — gravity's flipping!",
    "Whoa! Down is now sideways. Adjusting.",
  ],
  surgeWarning: [
    "Brace — more of the ceiling's coming down!",
    "Incoming! That's a big one!",
    "Whoa, the whole stack just shifted onto me!",
  ],
  lowMoves: [
    "We're running low on moves, partner.",
  ],
  danger: [
    "I— I can't hold this much longer...",
    "The weight's getting critical! Hurry!",
  ],
  freed: [
    "I'm free! You actually did it!",
    "Weight's off — I can breathe again! Great work.",
  ],
  crushed: [
    "Ngh— it's too heavy... can't hold—",
    "The pile won — but I'll be fine. Probably. Try again?",
  ],
  outOfMoves: [
    "Out of moves and still buried — one more attempt?",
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
