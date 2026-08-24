import { Sector } from '../types/game';

export const SECTORS: Sector[] = [
  {
    id: 'engineering-bay',
    name: 'Engineering Bay',
    blurb: 'Restore power routing before the plasma leaks reach the core.',
    unlockCost: 0,
    level: {
      id: 'engineering-bay-1',
      sectorId: 'engineering-bay',
      rows: 8,
      cols: 7,
      moveLimit: 20,
      objectives: [
        { type: 'clearHazard', hazard: 'debris', target: 12 }
      ],
      plasmaSeeds: 3,
      iceSeeds: 0, debrisSeeds: 14,
      pulseHammerCharges: 2,
      techPointReward: 120,
    },
  },
  {
    id: 'hydroponics-dome',
    name: 'Hydroponics Dome',
    blurb: 'Coolant lines have frozen solid — thaw them out and save the crops.',
    unlockCost: 120,
    level: {
      id: 'hydroponics-dome-1',
      sectorId: 'hydroponics-dome',
      rows: 8,
      cols: 7,
      moveLimit: 22,
      objectives: [
        { type: 'clearHazard', hazard: 'debris', target: 12 },
        { type: 'clearHazard', hazard: 'ice', target: 4 }
      ],
      plasmaSeeds: 1,
      iceSeeds: 4, debrisSeeds: 14,
      pulseHammerCharges: 2,
      techPointReward: 150,
    },
  },
  {
    id: 'robotics-lab',
    name: 'Robotics Lab',
    blurb: 'Salvage enough drone cores to reboot the assembly line.',
    unlockCost: 270,
    level: {
      id: 'robotics-lab-1',
      sectorId: 'robotics-lab',
      rows: 8,
      cols: 8,
      moveLimit: 22,
      objectives: [
        { type: 'clearHazard', hazard: 'debris', target: 14 },
        { type: 'collect', kind: 'dronecore', target: 16 }
      ],
      plasmaSeeds: 2,
      iceSeeds: 2, debrisSeeds: 16,
      pulseHammerCharges: 3,
      techPointReward: 180,
    },
  },
  {
    id: 'zero-g-habitat',
    name: 'Zero-Gravity Habitat',
    blurb: 'Gravity is failing fast here — expect it to shift often.',
    unlockCost: 450,
    level: {
      id: 'zero-g-habitat-1',
      sectorId: 'zero-g-habitat',
      rows: 9,
      cols: 8,
      moveLimit: 24,
      objectives: [
        { type: 'clearHazard', hazard: 'debris', target: 16 },
        { type: 'clearHazard', hazard: 'plasma', target: 4 }
      ],
      plasmaSeeds: 3,
      iceSeeds: 3, debrisSeeds: 18,
      pulseHammerCharges: 3,
      techPointReward: 220,
    },
  },
  {
    id: 'reactor-spine',
    name: 'Reactor Spine',
    blurb: 'Stabilise the reactor before the whole station loses power.',
    unlockCost: 670,
    level: {
      id: 'reactor-spine-1',
      sectorId: 'reactor-spine',
      rows: 9,
      cols: 8,
      moveLimit: 26,
      objectives: [
        { type: 'clearHazard', hazard: 'debris', target: 18 },
        { type: 'collect', kind: 'energy', target: 18 }
      ],
      plasmaSeeds: 4,
      iceSeeds: 2, debrisSeeds: 20,
      pulseHammerCharges: 3,
      techPointReward: 260,
    },
  },
  {
    id: 'deep-space-observatory',
    name: 'Deep-Space Observatory',
    blurb: 'The final sector. Bring every system back online.',
    unlockCost: 930,
    level: {
      id: 'deep-space-observatory-1',
      sectorId: 'deep-space-observatory',
      rows: 9,
      cols: 8,
      moveLimit: 28,
      objectives: [
        { type: 'clearHazard', hazard: 'debris', target: 20 },
        { type: 'clearHazard', hazard: 'ice', target: 5 },
        { type: 'clearHazard', hazard: 'plasma', target: 5 }
      ],
      plasmaSeeds: 3,
      iceSeeds: 3, debrisSeeds: 22,
      pulseHammerCharges: 4,
      techPointReward: 320,
    },
  },
];

export const GRAVITY_SHIFT_INTERVAL = 5; // moves between gravity direction changes
