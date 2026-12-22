import * as THREE from 'three';
import { MapRangeCategory } from '../types';

export interface PeekSlot {
  id: string;
  label: string;
  distanceMeters: number;
  peekDir: 1 | -1;
  enemyFloorY: number;
  cornerWallX: number;
  cornerWallZ: number;
  enemyPathZ: number;
  maxWideDistance: number;
  wallHeight: number;
  wallDepth: number;
  openSkyChoke: boolean;
}

export interface MapDefinition {
  id: string;
  name: string;
  rangeCategory: MapRangeCategory;
  playerFloorY: number;
  centerLookTarget: [number, number, number];
  slots: PeekSlot[];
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
    wallAltHex: string;
    trimHex: string;
    backWallHex: string;
    floorHex: string;
    coverHex: string;
  };
}

export interface BuiltPeekSlot {
  slot: PeekSlot;
  grazeX: number;
  lookTarget: THREE.Vector3;
  wallMat: THREE.MeshLambertMaterial;
  baseWallColor: THREE.Color;
  getEnemyWorldPos: (offset: number) => THREE.Vector3;
}

export interface BuiltMapScene {
  group: THREE.Group;
  occluders: THREE.Object3D[];
  playerEyePos: THREE.Vector3;
  centerLookTarget: THREE.Vector3;
  slots: BuiltPeekSlot[];
}

export const PLAYER_EYE_HEIGHT = 1.62;

const SLATE = {
  skyColor: 0x242e38,
  fogColor: 0x242e38,
  fogNear: 65,
  fogFar: 165,
  sunColor: 0xfff8ee,
  sunIntensity: 1.2,
  ambientColor: 0x99adc2,
  ambientIntensity: 0.82,
  wallHex: '#9ba3ab',
  wallAltHex: '#89939d',
  trimHex: '#6c7782',
  backWallHex: '#77818b',
  floorHex: '#59626b',
  coverHex: '#4a5560',
};

const STONE = {
  skyColor: 0x2c3137,
  fogColor: 0x2c3137,
  fogNear: 65,
  fogFar: 165,
  sunColor: 0xfff1dc,
  sunIntensity: 1.2,
  ambientColor: 0xa4acb5,
  ambientIntensity: 0.82,
  wallHex: '#a6a097',
  wallAltHex: '#948e85',
  trimHex: '#756f68',
  backWallHex: '#807a72',
  floorHex: '#635e58',
  coverHex: '#51504d',
};

const SAND = {
  skyColor: 0x332e2a,
  fogColor: 0x332e2a,
  fogNear: 60,
  fogFar: 155,
  sunColor: 0xffefd6,
  sunIntensity: 1.22,
  ambientColor: 0xaea296,
  ambientIntensity: 0.82,
  wallHex: '#ad9f90',
  wallAltHex: '#9b8d7e',
  trimHex: '#7b6f63',
  backWallHex: '#877b6f',
  floorHex: '#685f56',
  coverHex: '#554f49',
};

const STEEL = {
  skyColor: 0x1e2833,
  fogColor: 0x1e2833,
  fogNear: 65,
  fogFar: 165,
  sunColor: 0xe8f3ff,
  sunIntensity: 1.18,
  ambientColor: 0x8aa0b8,
  ambientIntensity: 0.84,
  wallHex: '#8b99a6',
  wallAltHex: '#798794',
  trimHex: '#5c6b7a',
  backWallHex: '#697785',
  floorHex: '#4f5b67',
  coverHex: '#3f4c59',
};

const SAGE = {
  skyColor: 0x24312f,
  fogColor: 0x24312f,
  fogNear: 65,
  fogFar: 165,
  sunColor: 0xfff5e3,
  sunIntensity: 1.18,
  ambientColor: 0x94a8a1,
  ambientIntensity: 0.82,
  wallHex: '#98a096',
  wallAltHex: '#878f85',
  trimHex: '#687067',
  backWallHex: '#767e74',
  floorHex: '#5a615a',
  coverHex: '#47514c',
};

const DUSK = {
  skyColor: 0x2f2832,
  fogColor: 0x2f2832,
  fogNear: 65,
  fogFar: 165,
  sunColor: 0xffeadc,
  sunIntensity: 1.2,
  ambientColor: 0xa699a6,
  ambientIntensity: 0.82,
  wallHex: '#a3989e',
  wallAltHex: '#91868c',
  trimHex: '#72676e',
  backWallHex: '#7f747b',
  floorHex: '#60595f',
  coverHex: '#4c4c56',
};

/**
 * 6 original, intricate multi-angle greybox maps.
 * Every map has 3 distinct peek slots simultaneously visible within your 103° HFOV,
 * built from rich non-overlapping flat-shaded architecture.
 */
export const MAPS: MapDefinition[] = [
  {
    id: 'bazaar',
    name: 'Bazaar',
    rangeCategory: 'close',
    playerFloorY: 0,
    centerLookTarget: [0.0, 2.2, -14.0],
    theme: SAND,
    slots: [
      {
        id: 'bazaar-left-door',
        label: 'Left Door',
        distanceMeters: 11,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -3.2,
        cornerWallZ: 10.15,
        enemyPathZ: 11.0,
        maxWideDistance: 2.3,
        wallHeight: 3.4,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'bazaar-center-kiosk',
        label: 'Center Pillar',
        distanceMeters: 14,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 2.4,
        cornerWallZ: 13.15,
        enemyPathZ: 14.0,
        maxWideDistance: 2.5,
        wallHeight: 3.4,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'bazaar-mezzanine',
        label: 'Upper Balcony',
        distanceMeters: 16.5,
        peekDir: 1,
        enemyFloorY: 3.4,
        cornerWallX: -1.4,
        cornerWallZ: 15.65,
        enemyPathZ: 16.5,
        maxWideDistance: 2.6,
        wallHeight: 2.8,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'courtyard',
    name: 'Courtyard',
    rangeCategory: 'mid',
    playerFloorY: 0,
    centerLookTarget: [0.0, 2.2, -20.0],
    theme: SLATE,
    slots: [
      {
        id: 'courtyard-left-arch',
        label: 'Left Arch',
        distanceMeters: 19,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -4.4,
        cornerWallZ: 18.1,
        enemyPathZ: 19.0,
        maxWideDistance: 2.8,
        wallHeight: 3.8,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'courtyard-center-pillar',
        label: 'Center Pillar',
        distanceMeters: 16,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 0.9,
        cornerWallZ: 15.1,
        enemyPathZ: 16.0,
        maxWideDistance: 2.4,
        wallHeight: 3.1,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'courtyard-terrace',
        label: 'Right Terrace',
        distanceMeters: 23,
        peekDir: -1,
        enemyFloorY: 3.4,
        cornerWallX: 5.4,
        cornerWallZ: 22.1,
        enemyPathZ: 23.0,
        maxWideDistance: 2.9,
        wallHeight: 3.2,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'sanctum',
    name: 'Sanctum',
    rangeCategory: 'elevated',
    playerFloorY: 0,
    centerLookTarget: [0.0, 3.1, -18.0],
    theme: STONE,
    slots: [
      {
        id: 'sanctum-lower-left',
        label: 'Lower Left',
        distanceMeters: 14.5,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -4.1,
        cornerWallZ: 13.65,
        enemyPathZ: 14.5,
        maxWideDistance: 2.6,
        wallHeight: 3.6,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'sanctum-upper-window',
        label: 'Upper Window',
        distanceMeters: 18,
        peekDir: 1,
        enemyFloorY: 4.3,
        cornerWallX: -1.1,
        cornerWallZ: 17.15,
        enemyPathZ: 18.0,
        maxWideDistance: 2.5,
        wallHeight: 2.9,
        wallDepth: 0.85,
        openSkyChoke: false,
      },
      {
        id: 'sanctum-right-alcove',
        label: 'Right Alcove',
        distanceMeters: 20,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 4.9,
        cornerWallZ: 19.1,
        enemyPathZ: 20.0,
        maxWideDistance: 2.7,
        wallHeight: 3.7,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'overlook',
    name: 'Overlook',
    rangeCategory: 'elevated',
    playerFloorY: 5.8,
    centerLookTarget: [0.0, 1.62, -21.0],
    theme: SAGE,
    slots: [
      {
        id: 'overlook-close-drop',
        label: 'Close Left Drop',
        distanceMeters: 15,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -3.5,
        cornerWallZ: 14.1,
        enemyPathZ: 15.0,
        maxWideDistance: 2.6,
        wallHeight: 3.6,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'overlook-mid-pillar',
        label: 'Mid Pillar',
        distanceMeters: 21,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 0.6,
        cornerWallZ: 20.1,
        enemyPathZ: 21.0,
        maxWideDistance: 2.6,
        wallHeight: 3.0,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'overlook-far-right',
        label: 'Far Right Lane',
        distanceMeters: 29,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 6.8,
        cornerWallZ: 28.0,
        enemyPathZ: 29.0,
        maxWideDistance: 3.0,
        wallHeight: 4.0,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'foundry',
    name: 'Foundry',
    rangeCategory: 'elevated',
    playerFloorY: 0,
    centerLookTarget: [0.0, 4.4, -20.0],
    theme: STEEL,
    slots: [
      {
        id: 'foundry-ground-bay',
        label: 'Ground Bay',
        distanceMeters: 15.5,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -4.2,
        cornerWallZ: 14.65,
        enemyPathZ: 15.5,
        maxWideDistance: 2.7,
        wallHeight: 3.6,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'foundry-mid-catwalk',
        label: 'Right Catwalk',
        distanceMeters: 19,
        peekDir: -1,
        enemyFloorY: 5.2,
        cornerWallX: 4.2,
        cornerWallZ: 18.1,
        enemyPathZ: 19.0,
        maxWideDistance: 2.8,
        wallHeight: 3.1,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'foundry-upper-gantry',
        label: 'High Gantry',
        distanceMeters: 25.5,
        peekDir: 1,
        enemyFloorY: 6.8,
        cornerWallX: -2.4,
        cornerWallZ: 24.5,
        enemyPathZ: 25.5,
        maxWideDistance: 3.0,
        wallHeight: 3.0,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'citadel',
    name: 'Citadel',
    rangeCategory: 'far',
    playerFloorY: 0,
    centerLookTarget: [0.0, 2.8, -33.0],
    theme: DUSK,
    slots: [
      {
        id: 'citadel-left-pillar',
        label: 'Left Monolith',
        distanceMeters: 28,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -5.8,
        cornerWallZ: 27.0,
        enemyPathZ: 28.0,
        maxWideDistance: 3.0,
        wallHeight: 4.1,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'citadel-high-rampart',
        label: 'High Rampart',
        distanceMeters: 32,
        peekDir: -1,
        enemyFloorY: 4.8,
        cornerWallX: 2.6,
        cornerWallZ: 31.0,
        enemyPathZ: 32.0,
        maxWideDistance: 3.0,
        wallHeight: 3.4,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'citadel-far-gate',
        label: 'Far Gate',
        distanceMeters: 38.5,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 7.4,
        cornerWallZ: 37.5,
        enemyPathZ: 38.5,
        maxWideDistance: 3.0,
        wallHeight: 4.2,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'atrium',
    name: 'Atrium',
    rangeCategory: 'close',
    playerFloorY: 0,
    centerLookTarget: [0.0, 2.4, -13.5],
    theme: STEEL,
    slots: [
      {
        id: 'atrium-close-pillar',
        label: 'Close Pillar',
        distanceMeters: 10.5,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -2.2,
        cornerWallZ: 9.65,
        enemyPathZ: 10.5,
        maxWideDistance: 2.3,
        wallHeight: 3.1,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'atrium-right-entry',
        label: 'Right Entry',
        distanceMeters: 13.5,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 3.8,
        cornerWallZ: 12.65,
        enemyPathZ: 13.5,
        maxWideDistance: 2.4,
        wallHeight: 3.5,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'atrium-gallery',
        label: 'Gallery Ledge',
        distanceMeters: 16,
        peekDir: -1,
        enemyFloorY: 3.6,
        cornerWallX: 1.8,
        cornerWallZ: 15.15,
        enemyPathZ: 16.0,
        maxWideDistance: 2.5,
        wallHeight: 2.9,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'arcade',
    name: 'Arcade',
    rangeCategory: 'mid',
    playerFloorY: 0,
    centerLookTarget: [0.0, 2.3, -20.5],
    theme: STONE,
    slots: [
      {
        id: 'arcade-left-bay',
        label: 'Left Bay',
        distanceMeters: 17.5,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -4.2,
        cornerWallZ: 16.6,
        enemyPathZ: 17.5,
        maxWideDistance: 2.7,
        wallHeight: 3.7,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'arcade-mid-kiosk',
        label: 'Mid Kiosk',
        distanceMeters: 20.5,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 1.4,
        cornerWallZ: 19.6,
        enemyPathZ: 20.5,
        maxWideDistance: 2.5,
        wallHeight: 3.1,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'arcade-east-walkway',
        label: 'East Walkway',
        distanceMeters: 23.5,
        peekDir: -1,
        enemyFloorY: 3.0,
        cornerWallX: 5.2,
        cornerWallZ: 22.6,
        enemyPathZ: 23.5,
        maxWideDistance: 2.8,
        wallHeight: 3.2,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'dockyard',
    name: 'Dockyard',
    rangeCategory: 'mid',
    playerFloorY: 2.6,
    centerLookTarget: [0.0, 2.4, -22.0],
    theme: SLATE,
    slots: [
      {
        id: 'dockyard-left-stack',
        label: 'Left Stack',
        distanceMeters: 18,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -4.0,
        cornerWallZ: 17.1,
        enemyPathZ: 18.0,
        maxWideDistance: 2.7,
        wallHeight: 3.6,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'dockyard-bridge',
        label: 'Container Bridge',
        distanceMeters: 22,
        peekDir: -1,
        enemyFloorY: 3.2,
        cornerWallX: 1.6,
        cornerWallZ: 21.1,
        enemyPathZ: 22.0,
        maxWideDistance: 2.7,
        wallHeight: 3.1,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'dockyard-far-berth',
        label: 'Far Berth',
        distanceMeters: 26,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 6.2,
        cornerWallZ: 25.1,
        enemyPathZ: 26.0,
        maxWideDistance: 2.9,
        wallHeight: 3.8,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'spire',
    name: 'Spire',
    rangeCategory: 'elevated',
    playerFloorY: 7.4,
    centerLookTarget: [0.0, 1.62, -20.5],
    theme: DUSK,
    slots: [
      {
        id: 'spire-near-base',
        label: 'Near Base',
        distanceMeters: 14.5,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 3.4,
        cornerWallZ: 13.6,
        enemyPathZ: 14.5,
        maxWideDistance: 2.5,
        wallHeight: 3.5,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'spire-mid-arch',
        label: 'Mid Pillar',
        distanceMeters: 20.5,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -1.2,
        cornerWallZ: 19.6,
        enemyPathZ: 20.5,
        maxWideDistance: 2.6,
        wallHeight: 3.0,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'spire-far-wall',
        label: 'Far Left Wall',
        distanceMeters: 26.5,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -6.2,
        cornerWallZ: 25.5,
        enemyPathZ: 26.5,
        maxWideDistance: 2.9,
        wallHeight: 3.9,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'quarry',
    name: 'Quarry',
    rangeCategory: 'elevated',
    playerFloorY: 0,
    centerLookTarget: [0.0, 4.2, -22.0],
    theme: SAND,
    slots: [
      {
        id: 'quarry-low-cut',
        label: 'Low Cut',
        distanceMeters: 16.5,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 4.4,
        cornerWallZ: 15.6,
        enemyPathZ: 16.5,
        maxWideDistance: 2.6,
        wallHeight: 3.5,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'quarry-mid-shelf',
        label: 'Mid Shelf',
        distanceMeters: 21.5,
        peekDir: 1,
        enemyFloorY: 3.2,
        cornerWallX: -4.2,
        cornerWallZ: 20.6,
        enemyPathZ: 21.5,
        maxWideDistance: 2.7,
        wallHeight: 3.3,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'quarry-high-cliff',
        label: 'High Cliff',
        distanceMeters: 27.5,
        peekDir: -1,
        enemyFloorY: 6.2,
        cornerWallX: 2.8,
        cornerWallZ: 26.5,
        enemyPathZ: 27.5,
        maxWideDistance: 2.9,
        wallHeight: 3.1,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
  {
    id: 'viaduct',
    name: 'Viaduct',
    rangeCategory: 'far',
    playerFloorY: 0,
    centerLookTarget: [0.0, 3.2, -34.5],
    theme: SAGE,
    slots: [
      {
        id: 'viaduct-left-pier',
        label: 'Left Pier',
        distanceMeters: 29,
        peekDir: 1,
        enemyFloorY: 0,
        cornerWallX: -6.0,
        cornerWallZ: 28.0,
        enemyPathZ: 29.0,
        maxWideDistance: 3.0,
        wallHeight: 4.1,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'viaduct-overpass',
        label: 'High Overpass',
        distanceMeters: 34,
        peekDir: 1,
        enemyFloorY: 5.8,
        cornerWallX: -1.8,
        cornerWallZ: 33.0,
        enemyPathZ: 34.0,
        maxWideDistance: 3.0,
        wallHeight: 3.3,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
      {
        id: 'viaduct-far-arch',
        label: 'Far Arch',
        distanceMeters: 41,
        peekDir: -1,
        enemyFloorY: 0,
        cornerWallX: 7.6,
        cornerWallZ: 40.0,
        enemyPathZ: 41.0,
        maxWideDistance: 3.0,
        wallHeight: 4.2,
        wallDepth: 0.85,
        openSkyChoke: true,
      },
    ],
  },
];

export function buildMapScene(map: MapDefinition): BuiltMapScene {
  const group = new THREE.Group();
  const occluders: THREE.Object3D[] = [];

  const { theme } = map;
  const playerEyePos = new THREE.Vector3(0, map.playerFloorY + PLAYER_EYE_HEIGHT, 0);
  const centerLookTarget = new THREE.Vector3(...map.centerLookTarget);

  const wallMat = new THREE.MeshLambertMaterial({ color: theme.wallHex, flatShading: true });
  const wallAltMat = new THREE.MeshLambertMaterial({ color: theme.wallAltHex, flatShading: true });
  const trimMat = new THREE.MeshLambertMaterial({ color: theme.trimHex, flatShading: true });
  const backMat = new THREE.MeshLambertMaterial({ color: theme.backWallHex, flatShading: true });
  const floorMat = new THREE.MeshLambertMaterial({ color: theme.floorHex, flatShading: true });
  const coverMat = new THREE.MeshLambertMaterial({ color: theme.coverHex, flatShading: true });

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

  // Main ground plane
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -24);
  ground.receiveShadow = true;
  group.add(ground);

  // Build every peek slot's exact occluding wall + clean elevated deck (zero Z-fighting)
  const builtSlots: BuiltPeekSlot[] = map.slots.map((slot) => {
    const grazeX = slot.cornerWallX * (slot.enemyPathZ / slot.cornerWallZ);
    const wallFrontZ = -(slot.cornerWallZ - slot.wallDepth);
    const occCenterZ = -(slot.cornerWallZ - slot.wallDepth / 2);
    const occCenterY = slot.enemyFloorY + slot.wallHeight / 2;

    const isCenterPillar = Math.abs(slot.cornerWallX) < 2.8 && slot.enemyFloorY < 0.5;
    const occWidth = isCenterPillar ? 2.5 : slot.enemyFloorY > 0.5 ? 4.2 : 5.4;
    const occCenterX = slot.cornerWallX - slot.peekDir * (occWidth / 2);

    const slotWallMat = new THREE.MeshLambertMaterial({ color: theme.wallHex, flatShading: true });
    const baseWallColor = new THREE.Color(theme.wallHex);

    addBox(occWidth, slot.wallHeight, slot.wallDepth, occCenterX, occCenterY, occCenterZ, slotWallMat, true);

    // Subtle proud eye-level reference trim on the peek wall
    addBox(
      occWidth - 0.06,
      0.045,
      0.04,
      occCenterX,
      slot.enemyFloorY + 1.62,
      wallFrontZ + 0.028,
      trimMat
    );

    if (slot.enemyFloorY > 0.2) {
      const deckH = 0.34;
      const deckD = 4.0;
      const deckW = occWidth + slot.maxWideDistance + 2.4;
      const deckCenterX = slot.cornerWallX + slot.peekDir * ((slot.maxWideDistance + 2.4 - occWidth) / 2);
      const deckCenterZ = wallFrontZ - deckD / 2;
      addBox(deckW, deckH, deckD, deckCenterX, slot.enemyFloorY - deckH / 2, deckCenterZ, trimMat, true);

      const colH = slot.enemyFloorY - deckH;
      const leftColX = deckCenterX - deckW / 2 + 0.45;
      const rightColX = deckCenterX + deckW / 2 - 0.45;
      addBox(0.45, colH, 0.45, leftColX, colH / 2, deckCenterZ + 0.9, wallAltMat);
      addBox(0.45, colH, 0.45, rightColX, colH / 2, deckCenterZ + 0.9, wallAltMat);

      if (!slot.openSkyChoke) {
        const oppX = grazeX + slot.peekDir * (slot.maxWideDistance + 0.8);
        const oppW = 2.6;
        addBox(oppW, slot.wallHeight, slot.wallDepth, oppX + slot.peekDir * (oppW / 2), occCenterY, occCenterZ, wallMat);
        const lintelH = 0.85;
        const lintelW = occWidth + oppW + Math.abs(oppX - slot.cornerWallX);
        const lintelX = (occCenterX - slot.peekDir * (occWidth / 2) + oppX + slot.peekDir * oppW) / 2;
        addBox(
          lintelW,
          lintelH,
          slot.wallDepth + 0.1,
          lintelX,
          slot.enemyFloorY + slot.wallHeight + lintelH / 2,
          occCenterZ,
          trimMat
        );
      }
    }

    const lookTarget = new THREE.Vector3(
      grazeX + slot.peekDir * 0.35,
      slot.enemyFloorY + 1.62,
      -slot.enemyPathZ
    );

    const getEnemyWorldPos = (offset: number): THREE.Vector3 =>
      new THREE.Vector3(grazeX + slot.peekDir * offset, slot.enemyFloorY, -slot.enemyPathZ);

    return {
      slot,
      grazeX,
      lookTarget,
      wallMat: slotWallMat,
      baseWallColor,
      getEnemyWorldPos,
    };
  });

  // === INTRICATE PER-MAP ARCHITECTURAL DETAILS (Zero sightline obstruction, zero Z-fighting) ===
  if (map.id === 'bazaar') {
    addBox(36, 9.5, 1.0, 0, 4.75, -24.5, backMat);
    addBox(1.4, 5.2, 22, -10.5, 2.6, -13, wallAltMat);
    addBox(1.4, 5.2, 22, 10.5, 2.6, -13, wallAltMat);
    for (const bz of [-6.5, -11.5]) {
      addBox(19.6, 0.32, 0.36, 0, 5.4, bz, trimMat);
    }
    addBox(1.6, 1.1, 1.4, -5.8, 0.55, -5.5, coverMat);
    addBox(1.1, 0.75, 1.1, -4.3, 0.375, -5.8, trimMat);
    addBox(1.8, 1.25, 1.5, 6.2, 0.625, -7.2, coverMat);
    addBox(3.4, 0.22, 2.0, 1.15, 0.11, -12.72, trimMat);
  } else if (map.id === 'courtyard') {
    addBox(48, 11, 1.0, 0, 5.5, -33, backMat);
    addBox(1.4, 5.0, 26, -13.5, 2.5, -18, wallAltMat, false, 0.14);
    addBox(1.4, 5.0, 26, 13.5, 2.5, -18, wallAltMat, false, -0.14);
    addBox(3.6, 0.52, 2.4, -0.6, 0.26, -8.5, trimMat);
    addBox(2.4, 0.28, 1.4, -0.6, 0.66, -8.5, coverMat);
    for (const pz of [-8, -13, -18]) {
      addBox(0.75, 4.4, 0.75, -9.8, 2.2, pz, wallAltMat);
    }
    addBox(0.9, 0.45, 11.5, -9.8, 4.625, -13, trimMat);
    addBox(1.9, 1.4, 1.9, 7.6, 0.7, -9.5, coverMat);
    addBox(1.2, 1.0, 1.2, 9.3, 0.5, -10.8, trimMat);
  } else if (map.id === 'sanctum') {
    addBox(42, 12, 1.0, 0, 6.0, -28.5, backMat);
    addBox(1.6, 7.5, 24, -11.8, 3.75, -15, wallAltMat);
    addBox(1.6, 7.5, 24, 11.8, 3.75, -15, wallAltMat);
    // Double-stack site cover box cleanly between Lower Left & Right Alcove lanes
    addBox(1.8, 1.4, 1.8, 0.8, 0.7, -10.2, coverMat);
    addBox(1.0, 0.95, 1.0, 0.9, 1.875, -10.4, trimMat);
    addBox(7.2, 3.9, 0.6, 0.6, 1.95, -21.8, coverMat);
    for (const px of [-8.4, 8.4]) {
      addBox(0.95, 6.8, 0.95, px, 3.4, -7.5, wallAltMat);
      addBox(1.3, 0.35, 1.3, px, 0.175, -7.5, trimMat);
    }
    addBox(18.5, 0.55, 0.9, 0, 7.075, -7.5, trimMat);
  } else if (map.id === 'overlook') {
    addBox(10.5, map.playerFloorY, 5.2, 0, map.playerFloorY / 2, 1.0, trimMat);
    addBox(0.7, 3.4, 0.7, -4.6, map.playerFloorY + 1.7, -1.35, wallMat);
    addBox(0.7, 3.4, 0.7, 4.6, map.playerFloorY + 1.7, -1.35, wallMat);
    addBox(10.5, 0.5, 0.8, 0, map.playerFloorY + 3.65, -1.35, trimMat);

    addBox(56, 12, 1.0, 0, 6.0, -40, backMat);
    addBox(1.6, 6.5, 36, -15.5, 3.25, -22, wallAltMat);
    addBox(1.6, 6.5, 36, 15.5, 3.25, -22, wallAltMat);
    addBox(2.8, 1.6, 2.2, -7.6, 0.8, -10.5, coverMat);
    addBox(2.2, 2.4, 2.2, 8.2, 1.2, -13.5, wallAltMat);
    addBox(4.0, 0.65, 2.6, -2.5, 0.325, -24.5, trimMat);
    addBox(2.4, 1.9, 2.4, -9.8, 0.95, -25.0, coverMat);
  } else if (map.id === 'foundry') {
    addBox(52, 14, 1.0, 0, 7.0, -35.5, backMat);
    addBox(1.6, 11.5, 34, -14.2, 5.75, -19, wallAltMat);
    addBox(1.6, 11.5, 34, 14.2, 5.75, -19, wallAltMat);
    for (const tz of [-9, -17, -25]) {
      addBox(26.8, 0.45, 0.55, 0, 11.7, tz, trimMat);
    }
    addBox(2.6, 2.4, 5.6, -10.2, 1.2, -10.5, coverMat);
    addBox(2.4, 2.2, 4.8, -10.2, 3.5, -10.8, wallAltMat);
    addBox(2.8, 2.4, 5.2, 10.0, 1.2, -12.0, coverMat);
    addBox(2.4, 0.75, 2.0, 0.8, 0.375, -10.2, trimMat);
  } else if (map.id === 'citadel') {
    addBox(64, 14, 1.0, 0, 7.0, -49.5, backMat);
    addBox(1.8, 7.2, 44, -17.5, 3.6, -26, wallAltMat, false, 0.08);
    addBox(1.8, 7.2, 44, 17.5, 3.6, -26, wallAltMat, false, -0.08);
    addBox(2.2, 4.2, 2.2, -11.5, 2.1, -13.5, wallAltMat);
    addBox(2.8, 0.45, 2.8, -11.5, 0.225, -13.5, trimMat);
    addBox(2.2, 4.2, 2.2, 11.5, 2.1, -15.0, wallAltMat);
    addBox(2.8, 0.45, 2.8, 11.5, 0.225, -15.0, trimMat);
    addBox(10.0, 0.45, 2.4, -1.2, 0.225, -18.5, trimMat);
    addBox(2.0, 1.5, 2.0, 9.2, 0.75, -24.0, coverMat);
  } else if (map.id === 'atrium') {
    // Modern open lightwell atrium with skylight rafters, low central planter, and side planters
    addBox(36, 10, 1.0, 0, 5.0, -24, backMat);
    addBox(1.4, 7.2, 22, -10.2, 3.6, -13, wallAltMat);
    addBox(1.4, 7.2, 22, 10.2, 3.6, -13, wallAltMat);
    for (const sz of [-6.0, -10.5, -15.0]) {
      addBox(19.0, 0.35, 0.42, 0, 7.38, sz, trimMat);
    }
    // Low architectural atrium bench/planter in foreground (0.55m high — clear of all 3 lanes)
    addBox(3.0, 0.55, 1.6, 0.5, 0.275, -6.2, trimMat);
    addBox(1.6, 1.15, 1.6, -6.8, 0.575, -6.0, coverMat);
    addBox(1.8, 1.35, 1.8, 7.2, 0.675, -7.8, coverMat);
  } else if (map.id === 'arcade') {
    // Grand colonnade arcade with twin column rows, overhead arch beams, and staggered low stalls
    addBox(46, 11, 1.0, 0, 5.5, -33, backMat);
    addBox(1.4, 6.2, 28, -12.6, 3.1, -18, wallAltMat);
    addBox(1.4, 6.2, 28, 12.6, 3.1, -18, wallAltMat);
    for (const cz of [-8.0, -13.5, -19.0]) {
      addBox(0.85, 5.4, 0.85, -9.2, 2.7, cz, wallAltMat);
      addBox(0.85, 5.4, 0.85, 9.2, 2.7, cz, wallAltMat);
    }
    addBox(1.0, 0.48, 13.0, -9.2, 5.64, -13.5, trimMat);
    addBox(1.0, 0.48, 13.0, 9.2, 5.64, -13.5, trimMat);
    addBox(19.4, 0.42, 0.6, 0, 6.09, -8.0, trimMat);
    addBox(1.8, 1.1, 2.2, -5.8, 0.55, -10.5, coverMat);
    addBox(1.7, 1.2, 1.7, 6.4, 0.6, -11.5, coverMat);
  } else if (map.id === 'dockyard') {
    // Raised player loading dock (+2.6m) overlooking open shipping container yard & crane pylons
    addBox(11, map.playerFloorY, 5.2, 0, map.playerFloorY / 2, 1.0, trimMat);
    addBox(54, 12, 1.0, 0, 6.0, -37, backMat);
    addBox(1.6, 6.8, 32, -15.2, 3.4, -20, wallAltMat);
    addBox(1.6, 6.8, 32, 15.2, 3.4, -20, wallAltMat);
    // Tall flank crane pylons + top gantry beam far overhead
    addBox(1.1, 10.5, 1.1, -11.8, 5.25, -13.0, trimMat);
    addBox(1.1, 10.5, 1.1, 11.8, 5.25, -13.0, trimMat);
    addBox(24.7, 0.65, 0.9, 0, 10.825, -13.0, wallAltMat);
    // Stacked flank shipping containers out of sightlines
    addBox(2.6, 2.3, 5.4, -9.8, 1.15, -10.0, coverMat);
    addBox(2.5, 2.2, 4.8, 10.2, 1.1, -12.5, coverMat);
    addBox(2.5, 2.2, 4.4, 10.2, 3.3, -12.8, wallAltMat);
  } else if (map.id === 'spire') {
    // Extreme high watchtower (+7.4m) with corner bollards overlooking a tiered sunken amphitheater
    addBox(10.0, map.playerFloorY, 5.0, 0, map.playerFloorY / 2, 1.0, trimMat);
    addBox(0.55, 1.2, 0.55, -4.4, map.playerFloorY + 0.6, -1.2, wallMat);
    addBox(0.55, 1.2, 0.55, 4.4, map.playerFloorY + 0.6, -1.2, wallMat);

    addBox(58, 13, 1.0, 0, 6.5, -38, backMat);
    addBox(1.8, 7.0, 34, -15.8, 3.5, -21, wallAltMat, false, 0.1);
    addBox(1.8, 7.0, 34, 15.8, 3.5, -21, wallAltMat, false, -0.1);
    // Sunken plaza geometric cover blocks below
    addBox(2.6, 1.7, 2.6, -8.5, 0.85, -11.0, coverMat);
    addBox(2.4, 2.1, 2.0, 8.8, 1.05, -16.5, wallAltMat);
    addBox(3.4, 0.55, 3.4, 2.6, 0.275, -24.0, trimMat);
    addBox(2.2, 1.8, 2.2, 9.6, 0.9, -27.5, coverMat);
  } else if (map.id === 'quarry') {
    // Stepped quarry amphitheater with layered strata flank walls and rugged monolithic cover
    addBox(54, 14, 1.0, 0, 7.0, -38.5, backMat);
    // Tiered stepped flank cliff ledges on left and right
    addBox(2.6, 2.8, 32, -13.2, 1.4, -20, wallAltMat);
    addBox(2.2, 5.8, 32, -15.6, 2.9, -20, trimMat);
    addBox(2.6, 2.8, 32, 13.2, 1.4, -20, wallAltMat);
    addBox(2.2, 5.8, 32, 15.6, 2.9, -20, trimMat);
    // Quarry stone blocks on foreground flanks
    addBox(2.4, 1.5, 2.2, -7.8, 0.75, -10.0, coverMat);
    addBox(1.4, 1.1, 1.4, -7.2, 2.05, -10.4, trimMat);
    addBox(2.6, 1.6, 2.4, 8.4, 0.8, -11.2, coverMat);
    addBox(3.8, 0.48, 2.2, -0.4, 0.24, -12.5, trimMat);
  } else {
    // Viaduct — grand long-range bridge & monumental piers stretching to 41m
    addBox(68, 15, 1.0, 0, 7.5, -52, backMat);
    addBox(1.8, 8.0, 48, -18.5, 4.0, -27, wallAltMat);
    addBox(1.8, 8.0, 48, 18.5, 4.0, -27, wallAltMat);
    // Towering viaduct side piers along the vista
    for (const pz of [-13, -23, -33]) {
      addBox(1.6, 9.5, 1.6, -13.5, 4.75, pz, wallAltMat);
      addBox(1.6, 9.5, 1.6, 13.5, 4.75, pz, wallAltMat);
    }
    addBox(2.0, 0.65, 23, -13.5, 9.825, -23, trimMat);
    addBox(2.0, 0.65, 23, 13.5, 9.825, -23, trimMat);
    // Low bridge divider curb & flank cover
    addBox(1.8, 1.2, 3.6, -8.5, 0.6, -16.5, coverMat);
    addBox(1.8, 1.3, 3.2, 9.2, 0.65, -21.0, coverMat);
  }

  return {
    group,
    occluders,
    playerEyePos,
    centerLookTarget,
    slots: builtSlots,
  };
}
