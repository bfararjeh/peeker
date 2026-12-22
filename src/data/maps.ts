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
  } else {
    addBox(64, 14, 1.0, 0, 7.0, -49.5, backMat);
    addBox(1.8, 7.2, 44, -17.5, 3.6, -26, wallAltMat, false, 0.08);
    addBox(1.8, 7.2, 44, 17.5, 3.6, -26, wallAltMat, false, -0.08);
    addBox(2.2, 4.2, 2.2, -11.5, 2.1, -13.5, wallAltMat);
    addBox(2.8, 0.45, 2.8, -11.5, 0.225, -13.5, trimMat);
    addBox(2.2, 4.2, 2.2, 11.5, 2.1, -15.0, wallAltMat);
    addBox(2.8, 0.45, 2.8, 11.5, 0.225, -15.0, trimMat);
    addBox(10.0, 0.45, 2.4, -1.2, 0.225, -18.5, trimMat);
    addBox(2.0, 1.5, 2.0, 9.2, 0.75, -24.0, coverMat);
  }

  return {
    group,
    occluders,
    playerEyePos,
    centerLookTarget,
    slots: builtSlots,
  };
}
