# STAR SALVAGE — Game Design Document
(Space-Station Match-3 Repair Adventure)

## 1. Core Concept
"Star Salvage" is a fast-paced, highly polished match-3 puzzle game set on a
massive, damaged space station. Players complete match-3 levels to repair
modules, rescue crew members, and restore the station sector by sector. The
game focuses on fluid gameplay, satisfying animations, and a light but
engaging progression system.

## 2. Setting
The game takes place on Orbital Station ECHO-7, a sprawling research and
exploration hub orbiting a distant planet. After a catastrophic chain
reaction, the station is filled with hazards: plasma leaks, malfunctioning
drones, collapsing corridors, and unstable gravity fields.

Each area of the station has a distinct theme:
- Engineering Bay
- Hydroponics Dome
- Robotics Lab
- Zero-Gravity Habitat
- Reactor Spine
- Deep-Space Observatory

## 3. Main Characters
**Rex-42 — Player Companion**
A quirky repair robot with personality. Rex guides the player, reacts to
level outcomes, and appears in rescue scenarios.

**Dr. Lyra Vance — Chief Scientist**
Often trapped in malfunctioning labs or dangerous anomalies. She provides
story progression and upgrades.

**Commander Holt — Station Leader**
Gives mission briefings and unlocks new station sectors.

## 4. Core Gameplay
**Match-3 Mechanics**
- Tap-to-swap tiles
- Clear hazards (plasma, debris, coolant ice, tangled wiring)
- Collect objectives (energy cells, repair kits, drone cores)
- No energy timers
- No forced ads
- Fast animations and high "juice"

**Signature Mechanic: Gravity Shift**
Every few turns, the station's gravity direction changes. Tiles fall up,
down, left, or right depending on the current gravity vector. This creates
dynamic board states and unique puzzle strategies.

**Tools & Power-Ups**
- Magnet Arm: Pulls tiles toward a direction
- Pulse Hammer: Breaks a 3×3 area
- Nano-Foam Sprayer: Neutralises hazards
- Drone Swarm: Clears all tiles of a chosen type

## 5. Hazards
- Plasma Leaks: Spread each turn unless contained
- Rogue Drones: Move across the board, blocking matches
- Coolant Ice: Frozen tiles that require multiple hits
- Zero-G Drift: Tiles slide unpredictably when gravity shifts

## 6. Meta-Game Progression
**Station Repair**
Completing levels earns Tech Points used to rebuild station modules:
- Repair broken corridors
- Restore power grids
- Rebuild hydroponics
- Reactivate robotics
- Stabilise reactor systems

Each repair visually upgrades the station and unlocks new characters, tools,
and story chapters.

**Player Choice Paths**
Players choose one of three upgrade paths:
- Engineering: Stronger tools
- Biology: Hazard-control bonuses
- Exploration: Unlocks new rescue missions

## 7. Rescue Scenarios
Short, animated sequences triggered between level sets:
- Astronaut trapped in a malfunctioning airlock
- Robot drifting toward a reactor core
- Scientist stuck in an anti-gravity chamber
- Drone swarm cornering a crew member
- Plasma leak threatening a lab

Players complete special match-3 challenges to resolve each scenario.

## 8. Art Style
- Clean, colourful sci-fi aesthetic
- Soft neon lighting
- Holographic UI elements
- Smooth, rounded robotics designs
- Dynamic environmental effects (sparks, flickers, plasma glow)

## 9. Monetisation
- Optional boosters
- Optional cosmetic robot skins
- Optional "Sector Pass" for extra rewards
- No forced ads
- No energy timers
- Fair, player-friendly economy

## 10. Tone & Feel
- Lighthearted, adventurous, optimistic sci-fi
- Characters have personality and humour
- Gameplay is fast, fluid, and satisfying
- Progression feels meaningful and visually rewarding

---

## Implementation status (this repo)

What's built in this vertical slice:
- Core match-3 engine (`src/engine/board.ts`): grid generation with no
  pre-existing matches, adjacency swap, match detection, cascade resolution.
- Gravity Shift mechanic (`src/engine/board.ts` `applyGravity`): fall
  direction rotates down → left → up → right every few moves.
- Hazard system (`src/engine/hazards.ts`): Plasma Leaks (spread to a
  neighbor each turn if not cleared) and Coolant Ice (2-hit clear).
- Pulse Hammer power-up (3×3 clear), limited charges per level.
- Station map (`src/screens/MenuScreen.tsx`) with sector unlock progression
  driven by Tech Points.
- Rex-42 commentary bubble reacting to combos, hazard clears, and level
  outcomes.

Not yet built (left for future work): Rogue Drones and Zero-G Drift
hazards, Magnet Arm / Nano-Foam Sprayer / Drone Swarm power-ups, rescue
scenario cutscenes, Dr. Lyra Vance / Commander Holt dialogue, upgrade
paths, cosmetics/Sector Pass monetisation, and save persistence across
app restarts (progress currently lives in memory for the session).
