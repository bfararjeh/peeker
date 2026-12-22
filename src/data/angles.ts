import * as THREE from 'three';
import { AngleRangeCategory } from '../types';

export type AngleLayout =
  | 'open-wall'
  | 'pillar'
  | 'choke'
  | 'high-drop'
  | 'low-pit'
  | 'haven-heaven-down'
  | 'haven-site-to-heaven';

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
  };
}

const SLATE = {
  skyColor: 0x242e38,
  fogColor: 0x242e38,
  fogNear: 60,
  fogFar: 155,
  sunColor: 0xfff8ee,
  sunIntensity: 1.15,
  ambientColor: 0x99adc2,
  ambientIntensity: 0.84,
  wallHex: '#9ba3ab',
  trimHex: '#737d87',
  backWallHex: '#7c858f',
  floorHex: '#5c656e',
};

const STONE = {
  skyColor: 0x2b3036,
  fogColor: 0x2b3036,
  fogNear: 60,
  fogFar: 155,
  sunColor: 0xfff2de,
  sunIntensity: 1.18,
  ambientColor: 0xa4acb5,
  ambientIntensity: 0.84,
  wallHex: '#a59f96',
  trimHex: '#7b756d',
  backWallHex: '#847e76',
  floorHex: '#645f59',
};

const COOL = {
  skyColor: 0x202b36,
  fogColor: 0x202b36,
  fogNear: 60,
  fogFar: 155,
  sunColor: 0xedf4ff,
  sunIntensity: 1.15,
  ambientColor: 0x8ea2b8,
  ambientIntensity: 0.85,
  wallHex: '#8f9ca8',
  trimHex: '#657382',
  backWallHex: '#717f8c',
  floorHex: '#535f6b',
};

/**
 * 12 genuinely distinct angles — zero filler duplicates, zero decorative clutter around the peek wall.
 * Covers Close / Mid / Far (both L→R and R→L) plus 6 sharp vertical elevation holds (-7.5m to +6.8m).
 */
export const ANGLES: AngleDefinition[] = [
  // === CLOSE (2) ===
  {
    id: 'close-pillar-left',
    mapName: 'Close',
    name: 'Pillar Left',
    rangeCategory: 'close',
    distanceMeters: 10,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.7,
    cornerWallZ: 9.2,
    enemyPathZ: 10.0,
    maxWideDistance: 2.5,
    wallHeight: 3.4,
    openSkyChoke: true,
    layout: 'pillar',
    theme: SLATE,
  },
  {
    id: 'close-wall-right',
    mapName: 'Close',
    name: 'Corner Right',
    rangeCategory: 'close',
    distanceMeters: 13.5,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.85,
    cornerWallZ: 12.65,
    enemyPathZ: 13.5,
    maxWideDistance: 2.7,
    wallHeight: 3.6,
    openSkyChoke: true,
    layout: 'open-wall',
    theme: STONE,
  },

  // === MID (2) ===
  {
    id: 'mid-wall-left',
    mapName: 'Mid',
    name: 'Open Left',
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
    openSkyChoke: true,
    layout: 'open-wall',
    theme: SLATE,
  },
  {
    id: 'mid-pillar-right',
    mapName: 'Mid',
    name: 'Pillar Right',
    rangeCategory: 'mid',
    distanceMeters: 23,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.05,
    cornerWallZ: 22.1,
    enemyPathZ: 23.0,
    maxWideDistance: 3.1,
    wallHeight: 3.8,
    openSkyChoke: true,
    layout: 'pillar',
    theme: COOL,
  },

  // === FAR (2) ===
  {
    id: 'far-pillar-left',
    mapName: 'Far',
    name: 'Long Pillar',
    rangeCategory: 'far',
    distanceMeters: 34,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.2,
    cornerWallZ: 33.0,
    enemyPathZ: 34.0,
    maxWideDistance: 3.2,
    wallHeight: 4.0,
    openSkyChoke: true,
    layout: 'pillar',
    theme: STONE,
  },
  {
    id: 'far-choke-right',
    mapName: 'Far',
    name: 'Long Choke',
    rangeCategory: 'far',
    distanceMeters: 40,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.9,
    cornerWallZ: 39.1,
    enemyPathZ: 40.0,
    maxWideDistance: 2.7,
    wallHeight: 4.0,
    openSkyChoke: true,
    layout: 'choke',
    theme: COOL,
  },

  // === ELEVATED — SHARP DOWNWARD (3) ===
  {
    id: 'elev-steep-drop',
    mapName: 'Elevated',
    name: 'Steep Drop (-5.5m)',
    rangeCategory: 'elevated',
    distanceMeters: 14,
    peekDir: 1,
    playerFloorY: 5.5,
    enemyFloorY: 0,
    cornerWallX: -0.9,
    cornerWallZ: 13.15,
    enemyPathZ: 14.0,
    maxWideDistance: 2.7,
    wallHeight: 3.6,
    openSkyChoke: true,
    layout: 'high-drop',
    theme: SLATE,
  },
  {
    id: 'haven-a-heaven',
    mapName: 'Haven',
    name: 'A Heaven (-4.5m)',
    rangeCategory: 'elevated',
    distanceMeters: 22,
    peekDir: -1,
    playerFloorY: 4.5,
    enemyFloorY: 0,
    cornerWallX: 1.15,
    cornerWallZ: 21.1,
    enemyPathZ: 22.0,
    maxWideDistance: 2.9,
    wallHeight: 3.9,
    openSkyChoke: true,
    layout: 'haven-heaven-down',
    theme: STONE,
  },
  {
    id: 'elev-high-tower',
    mapName: 'Elevated',
    name: 'High Tower (-7.5m)',
    rangeCategory: 'elevated',
    distanceMeters: 26,
    peekDir: -1,
    playerFloorY: 7.5,
    enemyFloorY: 0,
    cornerWallX: 1.15,
    cornerWallZ: 25.0,
    enemyPathZ: 26.0,
    maxWideDistance: 3.1,
    wallHeight: 3.8,
    openSkyChoke: true,
    layout: 'high-drop',
    theme: COOL,
  },

  // === ELEVATED — SHARP UPWARD (3) ===
  {
    id: 'elev-steep-pit',
    mapName: 'Elevated',
    name: 'Steep Pit (+5.2m)',
    rangeCategory: 'elevated',
    distanceMeters: 15,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 5.2,
    cornerWallX: 0.95,
    cornerWallZ: 14.15,
    enemyPathZ: 15.0,
    maxWideDistance: 2.8,
    wallHeight: 3.2,
    openSkyChoke: true,
    layout: 'low-pit',
    theme: SLATE,
  },
  {
    id: 'haven-site-to-heaven',
    mapName: 'Haven',
    name: 'Site to Heaven (+4.0m)',
    rangeCategory: 'elevated',
    distanceMeters: 16,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 4.0,
    cornerWallX: -1.1,
    cornerWallZ: 15.2,
    enemyPathZ: 16.0,
    maxWideDistance: 2.4,
    wallHeight: 2.9,
    openSkyChoke: false,
    layout: 'haven-site-to-heaven',
    theme: STONE,
  },
  {
    id: 'elev-sky-bridge',
    mapName: 'Elevated',
    name: 'Sky Bridge (+6.8m)',
    rangeCategory: 'elevated',
    distanceMeters: 26,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 6.8,
    cornerWallX: -1.15,
    cornerWallZ: 25.0,
    enemyPathZ: 26.0,
    maxWideDistance: 3.1,
    wallHeight: 3.2,
    openSkyChoke: true,
    layout: 'low-pit',
    theme: COOL,
  },
];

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

  const wallMat = new THREE.MeshLambertMaterial({ color: theme.wallHex, flatShading: true });
  const backWallMat = new THREE.MeshLambertMaterial({ color: theme.backWallHex, flatShading: true });
  const floorMat = new THREE.MeshLambertMaterial({ color: theme.floorHex, flatShading: true });
  const trimMat = new THREE.MeshLambertMaterial({ color: theme.trimHex, flatShading: true });

  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    isOccluder = false
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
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
  const wallFrontZ = -(angle.cornerWallZ - wallDepth);

  // Plain open ground plane
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, baseY, -angle.enemyPathZ * 0.65);
  ground.receiveShadow = true;
  group.add(ground);

  // === THE PEEK WALL (Only geometry that matters — clean, crisp, zero clutter!) ===
  const occWidth =
    layout === 'pillar'
      ? 2.8
      : layout === 'haven-site-to-heaven'
        ? 4.8
        : 7.5;
  const occCenterX = angle.cornerWallX - angle.peekDir * (occWidth / 2);
  addBox(occWidth, wallHeight, wallDepth, occCenterX, occCenterY, occCenterZ, wallMat, true);

  // Subtle eye-level reference line on the peek wall
  addBox(
    occWidth - 0.04,
    0.04,
    0.04,
    occCenterX,
    angle.enemyFloorY + 1.62,
    wallFrontZ + 0.028,
    trimMat
  );

  // === ELEVATED PLAYER PLATFORM (flush, unobstructed downward sightlines) ===
  if (angle.playerFloorY > angle.enemyFloorY + 0.1) {
    const platW = 9.0;
    // Front edge at z = -1.6 leaves steep downward sightlines (-5.5m / -7.5m) 100% clear!
    addBox(platW, angle.playerFloorY, 5.2, 0, angle.playerFloorY / 2, 1.0, trimMat);

    if (layout === 'haven-heaven-down') {
      const sillH = 0.72;
      const jambH = 2.0;
      const headerH = 0.85;
      const frameZ = -1.75;
      addBox(platW, sillH, 0.34, 0, angle.playerFloorY + sillH / 2, frameZ, trimMat);
      addBox(2.7, jambH, 0.4, -3.15, angle.playerFloorY + sillH + jambH / 2, frameZ, wallMat);
      addBox(2.7, jambH, 0.4, 3.15, angle.playerFloorY + sillH + jambH / 2, frameZ, wallMat);
      addBox(platW, headerH, 0.4, 0, angle.playerFloorY + sillH + jambH + headerH / 2, frameZ, trimMat);
    }
  }

  // === ELEVATED ENEMY LEDGE / PLATFORM (flush, zero Z-fighting!) ===
  if (angle.enemyFloorY > angle.playerFloorY + 0.1) {
    if (layout === 'haven-site-to-heaven') {
      const heavenY = angle.enemyFloorY;
      const slabH = 0.36;
      const hellWallH = heavenY - slabH;
      const oppX = grazeX + angle.peekDir * (angle.maxWideDistance + 0.9);
      const gapW = Math.abs(oppX - angle.cornerWallX);
      const gapCenterX = (angle.cornerWallX + oppX) / 2;

      addBox(12, slabH, 4.8, 0, heavenY - slabH / 2, -angle.enemyPathZ - 0.85, trimMat, true);
      addBox(3.6, hellWallH, 4.2, -4.2, hellWallH / 2, -angle.enemyPathZ - 0.6, wallMat);
      addBox(3.6, hellWallH, 4.2, 4.2, hellWallH / 2, -angle.enemyPathZ - 0.6, wallMat);
      addBox(gapW, 0.65, 0.32, gapCenterX, heavenY + 0.325, wallFrontZ + 0.2, trimMat, true);
      addBox(4.8, wallHeight, wallDepth, oppX + angle.peekDir * 2.4, occCenterY, occCenterZ, wallMat);
      const lintelH = 1.0;
      addBox(12.2, lintelH, 1.0, 0, heavenY + wallHeight + lintelH / 2, occCenterZ, trimMat);
    } else if (layout === 'low-pit') {
      // Clean elevated catwalk/bridge slab flush with wallFrontZ (unobstructed steep upward sightlines!)
      const deckH = 0.34;
      const deckD = 4.2;
      const deckCenterZ = wallFrontZ - deckD / 2;
      const colH = angle.enemyFloorY - deckH;
      addBox(18, deckH, deckD, 0, angle.enemyFloorY - deckH / 2, deckCenterZ, trimMat, true);
      for (const px of [-6.5, 6.5]) {
        addBox(0.45, colH, 0.45, px, colH / 2, deckCenterZ, trimMat);
      }
    }
  }

  // === MINIMAL DISTANT HORIZON BACKDROP (Pure clean silhouette contrast, no clutter!) ===
  if (layout === 'choke') {
    const oppX = grazeX + angle.peekDir * (angle.maxWideDistance + 0.9);
    const farSideW = 6.5;
    addBox(farSideW, wallHeight, wallDepth, oppX + angle.peekDir * (farSideW / 2), occCenterY, occCenterZ, wallMat);
    addBox(32, wallHeight + 2.4, 1.0, 0, angle.enemyFloorY + (wallHeight + 2.4) / 2, -(angle.enemyPathZ + 9.0), backWallMat);
  } else {
    // Distant neutral horizon plane far behind the orb so the target stands out cleanly
    const backH = Math.max(wallHeight + 2.5, angle.enemyFloorY + wallHeight + 2.0);
    addBox(56, backH, 1.0, 0, baseY + backH / 2, -(angle.enemyPathZ + 12.0), backWallMat);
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
