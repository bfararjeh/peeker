import * as THREE from 'three';
import { AngleRangeCategory } from '../types';

export type AngleLayout =
  | 'open-courtyard'
  | 'center-pillar'
  | 'angled-site'
  | 'terraced-steps'
  | 'high-overlook'
  | 'low-pit'
  | 'haven-heaven-down'
  | 'haven-site-to-heaven'
  | 'choke';

export interface AngleDefinition {
  id: string;
  mapName: string;
  name: string;
  rangeCategory: AngleRangeCategory;
  distanceMeters: number;
  peekDir: 1 | -1;
  playerFloorY: number;
  enemyFloorY: number;
  cornerWallX: number;
  cornerWallZ: number;
  enemyPathZ: number;
  maxWideDistance: number;
  wallHeight: number;
  corridorHalfWidth: number;
  openSkyChoke: boolean;
  layout: AngleLayout;
  theme: {
    skyColor: number;
    fogColor: number;
    fogNear: number;
    fogFar: number;
    sunColor: number;
    sunIntensity: number;
    ambientColor: number;
    ambientIntensity: number;
    wallHex: string;
    trimHex: string;
    backWallHex: string;
    floorHex: string;
    crateHex: string;
  };
}

// Ultra-plain, untextured flat solid palettes — pure clean forms, high target readability
const SLATE = {
  skyColor: 0x26303b,
  fogColor: 0x26303b,
  fogNear: 55,
  fogFar: 145,
  sunColor: 0xfff7eb,
  sunIntensity: 1.15,
  ambientColor: 0x9aaec2,
  ambientIntensity: 0.82,
  wallHex: '#9ba3ab',
  trimHex: '#737d87',
  backWallHex: '#7c858f',
  floorHex: '#5e6770',
  crateHex: '#4f5b66',
};

const WARM_STONE = {
  skyColor: 0x2d3238,
  fogColor: 0x2d3238,
  fogNear: 55,
  fogFar: 145,
  sunColor: 0xfff1dc,
  sunIntensity: 1.18,
  ambientColor: 0xa6adb5,
  ambientIntensity: 0.82,
  wallHex: '#a6a097',
  trimHex: '#7c766e',
  backWallHex: '#847e76',
  floorHex: '#66615b',
  crateHex: '#55585c',
};

const SAND = {
  skyColor: 0x332f2b,
  fogColor: 0x332f2b,
  fogNear: 52,
  fogFar: 140,
  sunColor: 0xffefd6,
  sunIntensity: 1.18,
  ambientColor: 0xaea397,
  ambientIntensity: 0.82,
  wallHex: '#ad9f90',
  trimHex: '#807468',
  backWallHex: '#8a7e72',
  floorHex: '#6b6259',
  crateHex: '#59534d',
};

const COOL_GREY = {
  skyColor: 0x222d38,
  fogColor: 0x222d38,
  fogNear: 55,
  fogFar: 145,
  sunColor: 0xedf4ff,
  sunIntensity: 1.15,
  ambientColor: 0x90a4b8,
  ambientIntensity: 0.84,
  wallHex: '#909da8',
  trimHex: '#667482',
  backWallHex: '#72808c',
  floorHex: '#55616d',
  crateHex: '#465461',
};

const SAGE = {
  skyColor: 0x253230,
  fogColor: 0x253230,
  fogNear: 55,
  fogFar: 145,
  sunColor: 0xfff5e3,
  sunIntensity: 1.16,
  ambientColor: 0x95a8a2,
  ambientIntensity: 0.82,
  wallHex: '#9aa198',
  trimHex: '#6f776e',
  backWallHex: '#7b8279',
  floorHex: '#5d645d',
  crateHex: '#4b5551',
};

const DUSK = {
  skyColor: 0x312a33,
  fogColor: 0x312a33,
  fogNear: 55,
  fogFar: 145,
  sunColor: 0xffeadc,
  sunIntensity: 1.18,
  ambientColor: 0xa89aa6,
  ambientIntensity: 0.82,
  wallHex: '#a4999e',
  trimHex: '#786d73',
  backWallHex: '#83787e',
  floorHex: '#625b61',
  crateHex: '#4e505a',
};

const OBSIDIAN = {
  skyColor: 0x1c232b,
  fogColor: 0x1c232b,
  fogNear: 55,
  fogFar: 145,
  sunColor: 0xe6effa,
  sunIntensity: 1.12,
  ambientColor: 0x8292a6,
  ambientIntensity: 0.84,
  wallHex: '#88919b',
  trimHex: '#5d6772',
  backWallHex: '#6a7480',
  floorHex: '#4f5761',
  crateHex: '#3f4852',
};

export const ANGLES: AngleDefinition[] = [
  // === CLOSE (6) — 11.5m to 15.5m ===
  {
    id: 'open-close-pillar',
    mapName: 'Arena',
    name: 'Close Pillar',
    rangeCategory: 'close',
    distanceMeters: 11.5,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.75,
    cornerWallZ: 10.65,
    enemyPathZ: 11.5,
    maxWideDistance: 2.6,
    wallHeight: 3.4,
    corridorHalfWidth: 5.5,
    openSkyChoke: true,
    layout: 'center-pillar',
    theme: SLATE,
  },
  {
    id: 'bind-hookah',
    mapName: 'Bind',
    name: 'Hookah Exit',
    rangeCategory: 'close',
    distanceMeters: 12,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.85,
    cornerWallZ: 11.15,
    enemyPathZ: 12.0,
    maxWideDistance: 2.5,
    wallHeight: 3.6,
    corridorHalfWidth: 3.0,
    openSkyChoke: false,
    layout: 'choke',
    theme: SAND,
  },
  {
    id: 'arena-terraced-close',
    mapName: 'Arena',
    name: 'Uphill Steps',
    rangeCategory: 'close',
    distanceMeters: 13,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 1.4,
    cornerWallX: 0.8,
    cornerWallZ: 12.15,
    enemyPathZ: 13.0,
    maxWideDistance: 2.6,
    wallHeight: 3.4,
    corridorHalfWidth: 5.0,
    openSkyChoke: true,
    layout: 'terraced-steps',
    theme: WARM_STONE,
  },
  {
    id: 'haven-a-sewers',
    mapName: 'Haven',
    name: 'A Short',
    rangeCategory: 'close',
    distanceMeters: 13.5,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.8,
    cornerWallZ: 12.65,
    enemyPathZ: 13.5,
    maxWideDistance: 2.6,
    wallHeight: 3.6,
    corridorHalfWidth: 3.4,
    openSkyChoke: true,
    layout: 'angled-site',
    theme: WARM_STONE,
  },
  {
    id: 'sunset-b-boba',
    mapName: 'Sunset',
    name: 'B Main Boba',
    rangeCategory: 'close',
    distanceMeters: 14,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.85,
    cornerWallZ: 13.15,
    enemyPathZ: 14.0,
    maxWideDistance: 2.7,
    wallHeight: 3.7,
    corridorHalfWidth: 4.5,
    openSkyChoke: true,
    layout: 'open-courtyard',
    theme: DUSK,
  },
  {
    id: 'ascent-b-main',
    mapName: 'Ascent',
    name: 'B Main Lane',
    rangeCategory: 'close',
    distanceMeters: 15,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.9,
    cornerWallZ: 14.15,
    enemyPathZ: 15.0,
    maxWideDistance: 2.8,
    wallHeight: 3.8,
    corridorHalfWidth: 4.4,
    openSkyChoke: true,
    layout: 'open-courtyard',
    theme: SLATE,
  },

  // === MID (10) — 18m to 25m ===
  {
    id: 'haven-garage',
    mapName: 'Haven',
    name: 'Garage Window',
    rangeCategory: 'mid',
    distanceMeters: 18,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.95,
    cornerWallZ: 17.1,
    enemyPathZ: 18.0,
    maxWideDistance: 2.8,
    wallHeight: 3.6,
    corridorHalfWidth: 3.3,
    openSkyChoke: false,
    layout: 'choke',
    theme: WARM_STONE,
  },
  {
    id: 'arena-angled-plaza',
    mapName: 'Arena',
    name: 'Angled Plaza',
    rangeCategory: 'mid',
    distanceMeters: 19,
    peekDir: 1,
    playerFloorY: 1.1,
    enemyFloorY: 0,
    cornerWallX: -1.0,
    cornerWallZ: 18.1,
    enemyPathZ: 19.0,
    maxWideDistance: 3.0,
    wallHeight: 3.6,
    corridorHalfWidth: 5.5,
    openSkyChoke: true,
    layout: 'angled-site',
    theme: SAGE,
  },
  {
    id: 'pearl-mid-art',
    mapName: 'Pearl',
    name: 'Mid Plaza',
    rangeCategory: 'mid',
    distanceMeters: 19.5,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0.9,
    cornerWallX: 0.95,
    cornerWallZ: 18.6,
    enemyPathZ: 19.5,
    maxWideDistance: 2.9,
    wallHeight: 3.7,
    corridorHalfWidth: 5.2,
    openSkyChoke: true,
    layout: 'terraced-steps',
    theme: COOL_GREY,
  },
  {
    id: 'ascent-a-main',
    mapName: 'Ascent',
    name: 'A Site',
    rangeCategory: 'mid',
    distanceMeters: 20,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.0,
    cornerWallZ: 19.1,
    enemyPathZ: 20.0,
    maxWideDistance: 3.0,
    wallHeight: 3.8,
    corridorHalfWidth: 5.4,
    openSkyChoke: true,
    layout: 'open-courtyard',
    theme: SLATE,
  },
  {
    id: 'abyss-a-bridge',
    mapName: 'Abyss',
    name: 'A Bridge Pillar',
    rangeCategory: 'mid',
    distanceMeters: 20.5,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.05,
    cornerWallZ: 19.6,
    enemyPathZ: 20.5,
    maxWideDistance: 2.9,
    wallHeight: 3.9,
    corridorHalfWidth: 5.5,
    openSkyChoke: true,
    layout: 'center-pillar',
    theme: OBSIDIAN,
  },
  {
    id: 'arena-mid-pillar',
    mapName: 'Arena',
    name: 'Central Pillar',
    rangeCategory: 'mid',
    distanceMeters: 21,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.95,
    cornerWallZ: 20.1,
    enemyPathZ: 21.0,
    maxWideDistance: 3.1,
    wallHeight: 3.8,
    corridorHalfWidth: 6.0,
    openSkyChoke: true,
    layout: 'center-pillar',
    theme: COOL_GREY,
  },
  {
    id: 'fracture-b-arcade',
    mapName: 'Fracture',
    name: 'B Site Open',
    rangeCategory: 'mid',
    distanceMeters: 21.5,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 1.2,
    cornerWallX: 1.0,
    cornerWallZ: 20.6,
    enemyPathZ: 21.5,
    maxWideDistance: 3.0,
    wallHeight: 3.7,
    corridorHalfWidth: 5.2,
    openSkyChoke: true,
    layout: 'terraced-steps',
    theme: SAND,
  },
  {
    id: 'lotus-a-rubble',
    mapName: 'Lotus',
    name: 'A Rubble',
    rangeCategory: 'mid',
    distanceMeters: 22,
    peekDir: -1,
    playerFloorY: 0.8,
    enemyFloorY: 0,
    cornerWallX: 1.05,
    cornerWallZ: 21.1,
    enemyPathZ: 22.0,
    maxWideDistance: 3.0,
    wallHeight: 3.9,
    corridorHalfWidth: 5.4,
    openSkyChoke: true,
    layout: 'angled-site',
    theme: SAGE,
  },
  {
    id: 'sunset-mid-tiles',
    mapName: 'Sunset',
    name: 'Mid Courtyard',
    rangeCategory: 'mid',
    distanceMeters: 23,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.1,
    cornerWallZ: 22.1,
    enemyPathZ: 23.0,
    maxWideDistance: 3.1,
    wallHeight: 3.9,
    corridorHalfWidth: 5.8,
    openSkyChoke: true,
    layout: 'open-courtyard',
    theme: DUSK,
  },
  {
    id: 'ascent-mid-catwalk',
    mapName: 'Ascent',
    name: 'Mid Courtyard',
    rangeCategory: 'mid',
    distanceMeters: 25,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.2,
    cornerWallZ: 24.1,
    enemyPathZ: 25.0,
    maxWideDistance: 3.1,
    wallHeight: 4.0,
    corridorHalfWidth: 6.0,
    openSkyChoke: true,
    layout: 'open-courtyard',
    theme: SLATE,
  },

  // === FAR (7) — 30m to 38m ===
  {
    id: 'icebox-b-green',
    mapName: 'Icebox',
    name: 'B Site Containers',
    rangeCategory: 'far',
    distanceMeters: 30,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.15,
    cornerWallZ: 29.1,
    enemyPathZ: 30.0,
    maxWideDistance: 3.0,
    wallHeight: 3.9,
    corridorHalfWidth: 6.0,
    openSkyChoke: true,
    layout: 'center-pillar',
    theme: COOL_GREY,
  },
  {
    id: 'abyss-mid-library',
    mapName: 'Abyss',
    name: 'Mid Long',
    rangeCategory: 'far',
    distanceMeters: 31,
    peekDir: -1,
    playerFloorY: 1.3,
    enemyFloorY: 0,
    cornerWallX: 1.05,
    cornerWallZ: 30.1,
    enemyPathZ: 31.0,
    maxWideDistance: 2.9,
    wallHeight: 3.9,
    corridorHalfWidth: 5.2,
    openSkyChoke: true,
    layout: 'angled-site',
    theme: OBSIDIAN,
  },
  {
    id: 'bind-b-long',
    mapName: 'Bind',
    name: 'B Long Garden',
    rangeCategory: 'far',
    distanceMeters: 32,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.1,
    cornerWallZ: 31.1,
    enemyPathZ: 32.0,
    maxWideDistance: 2.9,
    wallHeight: 4.0,
    corridorHalfWidth: 4.6,
    openSkyChoke: true,
    layout: 'open-courtyard',
    theme: SAND,
  },
  {
    id: 'breeze-mid-pillar',
    mapName: 'Breeze',
    name: 'Mid Pillar',
    rangeCategory: 'far',
    distanceMeters: 34,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.25,
    cornerWallZ: 33.0,
    enemyPathZ: 34.0,
    maxWideDistance: 3.2,
    wallHeight: 4.1,
    corridorHalfWidth: 6.5,
    openSkyChoke: true,
    layout: 'center-pillar',
    theme: WARM_STONE,
  },
  {
    id: 'arena-wide-courtyard',
    mapName: 'Arena',
    name: 'Wide Courtyard',
    rangeCategory: 'far',
    distanceMeters: 34.5,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.15,
    cornerWallZ: 33.5,
    enemyPathZ: 34.5,
    maxWideDistance: 3.2,
    wallHeight: 4.0,
    corridorHalfWidth: 7.0,
    openSkyChoke: true,
    layout: 'open-courtyard',
    theme: SLATE,
  },
  {
    id: 'pearl-b-long',
    mapName: 'Pearl',
    name: 'B Long Pillar',
    rangeCategory: 'far',
    distanceMeters: 35,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.1,
    cornerWallZ: 34.1,
    enemyPathZ: 35.0,
    maxWideDistance: 3.0,
    wallHeight: 4.0,
    corridorHalfWidth: 5.4,
    openSkyChoke: true,
    layout: 'angled-site',
    theme: COOL_GREY,
  },
  {
    id: 'haven-c-long',
    mapName: 'Haven',
    name: 'C Long',
    rangeCategory: 'far',
    distanceMeters: 38,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.9,
    cornerWallZ: 37.1,
    enemyPathZ: 38.0,
    maxWideDistance: 2.7,
    wallHeight: 4.0,
    corridorHalfWidth: 3.4,
    openSkyChoke: true,
    layout: 'choke',
    theme: WARM_STONE,
  },

  // === ELEVATED (9) — Wide variety of heights (-4.2m up to +4.8m!) ===
  {
    id: 'arena-rafters-drop',
    mapName: 'Arena',
    name: 'Rafters Drop',
    rangeCategory: 'elevated',
    distanceMeters: 15,
    peekDir: 1,
    playerFloorY: 3.8,
    enemyFloorY: 0,
    cornerWallX: -0.95,
    cornerWallZ: 14.1,
    enemyPathZ: 15.0,
    maxWideDistance: 2.7,
    wallHeight: 3.6,
    corridorHalfWidth: 5.5,
    openSkyChoke: true,
    layout: 'high-overlook',
    theme: OBSIDIAN,
  },
  {
    id: 'haven-a-site-to-heaven',
    mapName: 'Haven',
    name: 'A Site to Heaven',
    rangeCategory: 'elevated',
    distanceMeters: 16,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 3.4,
    cornerWallX: -1.15,
    cornerWallZ: 15.2,
    enemyPathZ: 16.0,
    maxWideDistance: 2.35,
    wallHeight: 2.9,
    corridorHalfWidth: 5.4,
    openSkyChoke: false,
    layout: 'haven-site-to-heaven',
    theme: WARM_STONE,
  },
  {
    id: 'split-a-ramps',
    mapName: 'Split',
    name: 'A Main to Ramps',
    rangeCategory: 'elevated',
    distanceMeters: 16.5,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 2.0,
    cornerWallX: -0.95,
    cornerWallZ: 15.6,
    enemyPathZ: 16.5,
    maxWideDistance: 2.7,
    wallHeight: 3.6,
    corridorHalfWidth: 4.8,
    openSkyChoke: true,
    layout: 'terraced-steps',
    theme: COOL_GREY,
  },
  {
    id: 'arena-sunken-pit',
    mapName: 'Arena',
    name: 'Sunken Pit',
    rangeCategory: 'elevated',
    distanceMeters: 18,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 4.2,
    cornerWallX: 1.05,
    cornerWallZ: 17.1,
    enemyPathZ: 18.0,
    maxWideDistance: 2.9,
    wallHeight: 3.2,
    corridorHalfWidth: 6.0,
    openSkyChoke: true,
    layout: 'low-pit',
    theme: SLATE,
  },
  {
    id: 'haven-a-heaven-short',
    mapName: 'Haven',
    name: 'A Heaven to Short',
    rangeCategory: 'elevated',
    distanceMeters: 19,
    peekDir: 1,
    playerFloorY: 3.4,
    enemyFloorY: 0,
    cornerWallX: -1.1,
    cornerWallZ: 18.1,
    enemyPathZ: 19.0,
    maxWideDistance: 2.8,
    wallHeight: 3.8,
    corridorHalfWidth: 5.4,
    openSkyChoke: false,
    layout: 'haven-heaven-down',
    theme: WARM_STONE,
  },
  {
    id: 'split-b-heaven',
    mapName: 'Split',
    name: 'B Heaven',
    rangeCategory: 'elevated',
    distanceMeters: 20,
    peekDir: 1,
    playerFloorY: 3.2,
    enemyFloorY: 0,
    cornerWallX: -1.05,
    cornerWallZ: 19.1,
    enemyPathZ: 20.0,
    maxWideDistance: 3.0,
    wallHeight: 3.9,
    corridorHalfWidth: 5.5,
    openSkyChoke: true,
    layout: 'high-overlook',
    theme: COOL_GREY,
  },
  {
    id: 'icebox-a-belt',
    mapName: 'Icebox',
    name: 'A Pipes to Belt',
    rangeCategory: 'elevated',
    distanceMeters: 23,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 2.8,
    cornerWallX: 1.1,
    cornerWallZ: 22.1,
    enemyPathZ: 23.0,
    maxWideDistance: 3.0,
    wallHeight: 3.4,
    corridorHalfWidth: 6.0,
    openSkyChoke: true,
    layout: 'low-pit',
    theme: COOL_GREY,
  },
  {
    id: 'arena-sniper-tower',
    mapName: 'Arena',
    name: 'Sniper Tower',
    rangeCategory: 'elevated',
    distanceMeters: 25,
    peekDir: -1,
    playerFloorY: 4.8,
    enemyFloorY: 0,
    cornerWallX: 1.15,
    cornerWallZ: 24.0,
    enemyPathZ: 25.0,
    maxWideDistance: 3.1,
    wallHeight: 3.8,
    corridorHalfWidth: 6.5,
    openSkyChoke: true,
    layout: 'high-overlook',
    theme: SAGE,
  },
  {
    id: 'haven-a-heaven-long',
    mapName: 'Haven',
    name: 'A Heaven to Long',
    rangeCategory: 'elevated',
    distanceMeters: 28,
    peekDir: -1,
    playerFloorY: 3.4,
    enemyFloorY: 0,
    cornerWallX: 1.25,
    cornerWallZ: 27.0,
    enemyPathZ: 28.0,
    maxWideDistance: 2.9,
    wallHeight: 4.1,
    corridorHalfWidth: 5.8,
    openSkyChoke: true,
    layout: 'haven-heaven-down',
    theme: WARM_STONE,
  },
  {
    id: 'arena-high-catwalk',
    mapName: 'Arena',
    name: 'High Catwalk',
    rangeCategory: 'elevated',
    distanceMeters: 29,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 3.9,
    cornerWallX: -1.15,
    cornerWallZ: 28.0,
    enemyPathZ: 29.0,
    maxWideDistance: 3.1,
    wallHeight: 3.3,
    corridorHalfWidth: 6.5,
    openSkyChoke: true,
    layout: 'low-pit',
    theme: DUSK,
  },
];

export const MAP_NAMES: string[] = Array.from(new Set(ANGLES.map((a) => a.mapName))).sort();

export interface BuiltAngleScene {
  group: THREE.Group;
  occluders: THREE.Object3D[];
  playerEyePos: THREE.Vector3;
  grazeX: number;
  wallDepth: number;
  initialLookTarget: THREE.Vector3;
  getEnemyWorldPos: (offset: number) => THREE.Vector3;
}

export const PLAYER_EYE_HEIGHT = 1.62;

export function buildAngleScene(angle: AngleDefinition): BuiltAngleScene {
  const group = new THREE.Group();
  const occluders: THREE.Object3D[] = [];

  const { theme, layout } = angle;
  const playerEyePos = new THREE.Vector3(0, angle.playerFloorY + PLAYER_EYE_HEIGHT, 0);
  const grazeX = angle.cornerWallX * (angle.enemyPathZ / angle.cornerWallZ);

  // Pure, untextured flat-shaded solid materials — zero lines, zero noise, zero clutter
  const wallMat = new THREE.MeshLambertMaterial({ color: theme.wallHex, flatShading: true });
  const backWallMat = new THREE.MeshLambertMaterial({ color: theme.backWallHex, flatShading: true });
  const floorMat = new THREE.MeshLambertMaterial({ color: theme.floorHex, flatShading: true });
  const trimMat = new THREE.MeshLambertMaterial({ color: theme.trimHex, flatShading: true });
  const crateMat = new THREE.MeshLambertMaterial({ color: theme.crateHex, flatShading: true });

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    isOccluder = false,
    rotY = 0
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (isOccluder) occluders.push(mesh);
    return mesh;
  };

  const baseY = Math.min(angle.playerFloorY, angle.enemyFloorY);
  const wallHeight = angle.wallHeight;
  const wallDepth = 0.85;
  const occCenterZ = -(angle.cornerWallZ - wallDepth / 2);
  const occCenterY = angle.enemyFloorY + wallHeight / 2;

  // Wide open plain ground plane
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, baseY, -angle.enemyPathZ * 0.65);
  ground.receiveShadow = true;
  group.add(ground);

  // === PRIMARY OCCLUDING CORNER (Freestanding pillar vs wall depending on layout!) ===
  const occWidth = layout === 'center-pillar' ? 3.2 : layout === 'open-courtyard' || layout === 'angled-site' ? 6.8 : 11.0;
  const occCenterX = angle.cornerWallX - angle.peekDir * (occWidth / 2);
  addBox(occWidth, wallHeight, wallDepth, occCenterX, occCenterY, occCenterZ, wallMat, true);

  // Clean eye-level reference line on corner face
  addBox(
    occWidth,
    0.045,
    0.025,
    occCenterX,
    angle.enemyFloorY + 1.62,
    -(angle.cornerWallZ - wallDepth) + 0.015,
    trimMat
  );

  // === PLAYER ELEVATED PLATFORM (High Overlook / Haven Heaven / Slight Downhill) ===
  if (angle.playerFloorY > angle.enemyFloorY + 0.1) {
    const platW = layout === 'haven-heaven-down' ? 10 : 8.5;
    addBox(platW, angle.playerFloorY, 6, 0, angle.playerFloorY / 2, 1.0, trimMat);

    if (layout === 'haven-heaven-down') {
      // Haven A Heaven window frame + foreground A Site block
      addBox(platW, 0.88, 0.34, 0, angle.playerFloorY + 0.44, -1.75, trimMat);
      addBox(2.2, 3.4, 0.42, -2.9, angle.playerFloorY + 1.7, -1.75, wallMat);
      addBox(2.2, 3.4, 0.42, 2.9, angle.playerFloorY + 1.7, -1.75, wallMat);
      addBox(platW, 0.9, 0.42, 0, angle.playerFloorY + 3.15, -1.75, trimMat);
      addBox(2.2, 2.0, 2.2, -angle.peekDir * 2.5, 1.0, -9.5, crateMat);
    } else if (layout === 'high-overlook') {
      // Open rooftop / tower lip (very low curb so steep downward sightlines stay 100% unobstructed!)
      addBox(platW, 0.36, 0.26, 0, angle.playerFloorY + 0.18, -1.85, wallMat);
      // Open-air plaza cover blocks scattered out of sightline below
      addBox(2.1, 1.6, 2.1, -angle.peekDir * 4.8, 0.8, -angle.enemyPathZ * 0.45, crateMat);
      addBox(1.8, 2.4, 1.8, angle.peekDir * 5.2, 1.2, -angle.enemyPathZ * 0.6, wallMat);
    }
  }

  // === ENEMY ELEVATED DECK / CATWALK / TERRACE (Low Pit / Haven Site to Heaven / Terraced Steps) ===
  if (angle.enemyFloorY > angle.playerFloorY + 0.1) {
    if (layout === 'haven-site-to-heaven') {
      const heavenY = angle.enemyFloorY;
      addBox(11, 0.38, 5.2, 0, heavenY - 0.19, -angle.enemyPathZ - 0.9, trimMat, true);
      addBox(4.0, heavenY, 4.6, -4.4, heavenY / 2, -angle.enemyPathZ - 0.6, wallMat);
      addBox(4.0, heavenY, 4.6, 4.4, heavenY / 2, -angle.enemyPathZ - 0.6, wallMat);
      addBox(8.5, 0.82, 0.32, 0, heavenY + 0.41, -(angle.cornerWallZ - 0.42), trimMat, true);
      addBox(11, 1.2, 1.4, 0, heavenY + wallHeight + 0.4, -(angle.cornerWallZ - 0.3), trimMat);
      addBox(2.0, 1.9, 2.0, -3.2, 0.95, -6.5, crateMat);
    } else if (layout === 'low-pit') {
      // Elevated open-air catwalk / high ledge spanning across open arena with support columns
      const deckH = 0.34;
      addBox(18, deckH, 4.2, 0, angle.enemyFloorY - deckH / 2, -angle.enemyPathZ - 0.5, trimMat, true);
      for (const px of [-6.0, -2.0, 2.4, 6.2]) {
        addBox(0.42, angle.enemyFloorY, 0.42, px, angle.enemyFloorY / 2, -angle.enemyPathZ + 1.1, trimMat);
      }
      // Flanking low arena blocks to ground the pit without creating a hallway
      addBox(2.4, 1.4, 2.4, -5.8, 0.7, -angle.enemyPathZ * 0.42, crateMat);
      addBox(2.0, 1.8, 2.6, 6.0, 0.9, -angle.enemyPathZ * 0.52, crateMat);
    } else if (layout === 'terraced-steps') {
      // Open raised terrace with clean horizontal steps leading up to the enemy's level!
      const stepCount = 4;
      const totalRise = angle.enemyFloorY - angle.playerFloorY;
      const stepH = totalRise / stepCount;
      const stepStartZ = -(angle.cornerWallZ - 4.4);
      for (let i = 0; i < stepCount; i++) {
        const h = stepH * (i + 1);
        const zCenter = stepStartZ - i * 1.1;
        addBox(18, h, 1.15, 0, angle.playerFloorY + h / 2, zCenter, i % 2 === 0 ? floorMat : trimMat);
      }
      // Upper terrace deck continuing behind the steps
      addBox(24, totalRise, 10, 0, angle.playerFloorY + totalRise / 2, -(angle.enemyPathZ + 2.5), floorMat);
    }
  }

  // === LAYOUT-SPECIFIC ARCHITECTURE (Stray away from box hallways!) ===
  const oppositeClearance = grazeX + angle.peekDir * (angle.maxWideDistance + 0.95);
  const backdropZ = -(angle.enemyPathZ + 7.5);

  if (layout === 'choke') {
    // True tight corridor / doorway (only used on the 3 genuinely tight choke spots!)
    const farSideW = 9;
    addBox(farSideW, wallHeight, wallDepth + 1.2, oppositeClearance + angle.peekDir * (farSideW / 2), occCenterY, -(angle.cornerWallZ - 0.1), wallMat);
    addBox(24, wallHeight + 2.4, 1.0, 0, angle.enemyFloorY + (wallHeight + 2.4) / 2, backdropZ, backWallMat);
    if (!angle.openSkyChoke) {
      addBox(12, 1.1, wallDepth + 0.2, 0, angle.enemyFloorY + wallHeight + 0.45, occCenterZ, trimMat);
    }
    const corridorLen = Math.max(6, angle.cornerWallZ - 1.5);
    const corridorMidZ = -(corridorLen / 2 + 0.8);
    const cw = angle.corridorHalfWidth;
    addBox(1.0, wallHeight + 1.2, corridorLen, -cw - 0.5, baseY + (wallHeight + 1.2) / 2, corridorMidZ, wallMat);
    addBox(1.0, wallHeight + 1.2, corridorLen, cw + 0.5, baseY + (wallHeight + 1.2) / 2, corridorMidZ, wallMat);
  } else if (layout === 'center-pillar') {
    // Standalone freestanding pillar in a wide open arena — open sky & open flanks on BOTH sides!
    // Distant low arena boundary wall far in the background for clean silhouette separation
    addBox(44, wallHeight + 1.0, 1.0, 0, baseY + (wallHeight + 1.0) / 2, -(angle.enemyPathZ + 11), backWallMat);
    // Asymmetric flanking cover blocks far off to the sides (never blocking open feel)
    addBox(2.2, 1.9, 2.2, oppositeClearance + angle.peekDir * 2.4, angle.enemyFloorY + 0.95, -(angle.enemyPathZ + 2.2), crateMat);
    addBox(2.8, 2.8, 2.2, angle.cornerWallX - angle.peekDir * 6.8, angle.enemyFloorY + 1.4, -(angle.enemyPathZ - 2.5), trimMat);
    addBox(1.6, 1.3, 1.6, -angle.peekDir * 4.6, baseY + 0.65, -Math.min(7, angle.distanceMeters * 0.35), crateMat);
  } else if (layout === 'open-courtyard' || layout === 'high-overlook' || layout === 'low-pit' || layout === 'terraced-steps') {
    // Open site / plaza: NO hallway side walls! Just distant backdrop & asymmetric architectural cover
    addBox(42, wallHeight + 1.4, 1.0, 0, angle.enemyFloorY + (wallHeight + 1.4) / 2, -(angle.enemyPathZ + 9.5), backWallMat);
    // Standalone opposite cover block (not an endless wall) framing the far edge of the peek lane
    addBox(3.4, wallHeight * 0.72, 2.0, oppositeClearance + angle.peekDir * 1.9, angle.enemyFloorY + wallHeight * 0.36, -(angle.enemyPathZ + 0.5), trimMat);
    // Low asymmetric site boxes
    addBox(1.5, 1.35, 1.5, oppositeClearance + angle.peekDir * 0.5, angle.enemyFloorY + 0.675, -(angle.enemyPathZ + 3.2), crateMat);
    addBox(2.2, 2.2, 1.6, -angle.peekDir * 6.5, baseY + 1.1, -(angle.cornerWallZ * 0.55), wallMat);
  } else if (layout === 'angled-site') {
    // Non-rectangular open site with diagonal rotated walls (26 deg oblique flanks!)
    addBox(40, wallHeight + 1.4, 1.0, 0, angle.enemyFloorY + (wallHeight + 1.4) / 2, -(angle.enemyPathZ + 9.0), backWallMat);
    addBox(8.5, wallHeight * 0.85, 0.9, oppositeClearance + angle.peekDir * 4.2, angle.enemyFloorY + wallHeight * 0.425, -(angle.enemyPathZ - 1.5), wallMat, false, -angle.peekDir * 0.44);
    addBox(7.0, wallHeight * 0.75, 0.9, -angle.peekDir * 7.2, baseY + wallHeight * 0.375, -(angle.cornerWallZ * 0.52), trimMat, false, angle.peekDir * 0.42);
    addBox(1.6, 1.4, 1.6, oppositeClearance + angle.peekDir * 0.7, angle.enemyFloorY + 0.7, -(angle.enemyPathZ + 2.8), crateMat, false, 0.35);
  } else {
    // Haven Heaven open site (no hallway side walls!)
    addBox(36, wallHeight + 2.2, 1.0, 0, angle.enemyFloorY + (wallHeight + 2.2) / 2, -(angle.enemyPathZ + 8.5), backWallMat);
    addBox(5.5, wallHeight, 1.4, oppositeClearance + angle.peekDir * 2.9, angle.enemyFloorY + wallHeight / 2, -(angle.cornerWallZ - 0.1), wallMat);
    addBox(1.5, 1.35, 1.5, oppositeClearance + angle.peekDir * 0.4, angle.enemyFloorY + 0.675, -(angle.enemyPathZ + 2.8), crateMat);
  }

  const initialLookTarget = new THREE.Vector3(
    grazeX + angle.peekDir * 0.35,
    angle.enemyFloorY + 1.62,
    -angle.enemyPathZ
  );

  const getEnemyWorldPos = (offset: number): THREE.Vector3 => {
    return new THREE.Vector3(
      grazeX + angle.peekDir * offset,
      angle.enemyFloorY,
      -angle.enemyPathZ
    );
  };

  return {
    group,
    occluders,
    playerEyePos,
    grazeX,
    wallDepth,
    initialLookTarget,
    getEnemyWorldPos,
  };
}
