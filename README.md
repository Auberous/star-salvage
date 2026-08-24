# Star Salvage 🛰️

A match-3 space-station repair adventure, built with **Expo + React Native +
TypeScript**. Repair Orbital Station ECHO-7 sector by sector, clearing
plasma leaks and coolant ice while the station's gravity shifts under you.

See [`docs/GAME_DESIGN.md`](./docs/GAME_DESIGN.md) for the full game design
document, including what's implemented so far and what's planned.

## Quick start

```bash
npm install
npm start        # opens Expo dev tools — scan the QR code with Expo Go
npm run web       # run in a browser
npm run ios       # requires macOS + Xcode
npm run android   # requires Android Studio / emulator
```

## Project structure

```
App.tsx                  Screen router (Station Map ↔ Game)
src/
  types/game.ts           Core game types (Tile, Grid, Hazard, Sector, ...)
  engine/board.ts          Match-3 engine: board gen, swap, match, gravity, cascades
  engine/hazards.ts        Plasma spread logic
  data/sectors.ts          Station sectors + level configs
  data/rexLines.ts         Rex-42 companion dialogue
  components/              BoardView, TileView, HUD, RexBubble
  screens/                 MenuScreen (station map), GameScreen (match-3 play)
docs/GAME_DESIGN.md         Full GDD
```

## Current gameplay

- Tap two adjacent tiles to swap and match 3+ of a kind.
- **Gravity Shift**: every 5 moves, the fall direction rotates
  down → left → up → right, changing how cascades resolve.
- **Plasma Leaks** spread to a neighboring tile each turn until cleared.
- **Coolant Ice** takes two matches to fully thaw.
- **Pulse Hammer** power-up clears a 3×3 area (limited charges per level).
- Clear each sector's objectives within the move limit to earn Tech Points
  and unlock the next sector on the station map.
