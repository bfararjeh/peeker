import * as THREE from 'three';
import { createFaintGridTexture } from '../scene/textures';
import { AngleRangeCategory } from '../types';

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
  description: string;
}

// Clean flat-shaded architectural greybox palettes (zero noisy textures, maximum orb contrast)
const ASCENT_THEME = {
  skyColor: 0x2a3542,
  fogColor: 0x2a3542,
  fogNear: 42,
  fogFar: 115,
  sunColor: 0xfff5e6,
  sunIntensity: 1.2,
  ambientColor: 0x9aaec2,
  ambientIntensity: 0.78,
  wallHex: '#9da5ad',
  trimHex: '#6c7682',
  backWallHex: '#7d8792',
  floorHex: '#616a75',
  crateHex: '#4b5a63',
};

const HAVEN_THEME = {
  skyColor: 0x2f353d,
  fogColor: 0x2f353d,
  fogNear: 48,
  fogFar: 120,
  sunColor: 0xfff0d8,
  sunIntensity: 1.2,
  ambientColor: 0xa4adb8,
  ambientIntensity: 0.78,
  wallHex: '#a59e94',
  trimHex: '#746e66',
  backWallHex: '#847e76',
  floorHex: '#68635d',
  crateHex: '#52595e',
};

const BIND_THEME = {
  skyColor: 0x35312d,
  fogColor: 0x35312d,
  fogNear: 38,
  fogFar: 105,
  sunColor: 0xffefd4,
  sunIntensity: 1.22,
  ambientColor: 0xb0a496,
  ambientIntensity: 0.78,
  wallHex: '#ad9c8a',
  trimHex: '#7a6c5e',
  backWallHex: '#8b7c6e',
  floorHex: '#6d6258',
  crateHex: '#58534c',
};

const SPLIT_THEME = {
  skyColor: 0x26313d,
  fogColor: 0x26313d,
  fogNear: 40,
  fogFar: 110,
  sunColor: 0xf0f6ff,
  sunIntensity: 1.18,
  ambientColor: 0x96a8ba,
  ambientIntensity: 0.8,
  wallHex: '#95a0ab',
  trimHex: '#626d78',
  backWallHex: '#75808b',
  floorHex: '#59636e',
  crateHex: '#46545f',
};

const ICEBOX_THEME = {
  skyColor: 0x243240,
  fogColor: 0x243240,
  fogNear: 40,
  fogFar: 110,
  sunColor: 0xe8f4ff,
  sunIntensity: 1.18,
  ambientColor: 0x8ea9c4,
  ambientIntensity: 0.82,
  wallHex: '#8ea0b2',
  trimHex: '#5a6d80',
  backWallHex: '#6f8194',
  floorHex: '#546475',
  crateHex: '#445869',
};

const BREEZE_THEME = {
  skyColor: 0x2a3b47,
  fogColor: 0x2a3b47,
  fogNear: 50,
  fogFar: 125,
  sunColor: 0xfff8e6,
  sunIntensity: 1.25,
  ambientColor: 0x9db8c9,
  ambientIntensity: 0.8,
  wallHex: '#aba79c',
  trimHex: '#78756c',
  backWallHex: '#8b887e',
  floorHex: '#6e6c64',
  crateHex: '#516066',
};

const LOTUS_THEME = {
  skyColor: 0x273634,
  fogColor: 0x273634,
  fogNear: 42,
  fogFar: 112,
  sunColor: 0xfff3de,
  sunIntensity: 1.2,
  ambientColor: 0x96aba4,
  ambientIntensity: 0.8,
  wallHex: '#9ba399',
  trimHex: '#687067',
  backWallHex: '#7d857b',
  floorHex: '#5e665e',
  crateHex: '#4a5752',
};

export const ANGLES: AngleDefinition[] = [
  // === CLOSE (4) — Realistic Valorant close hold distances (12-15m) ===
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
    theme: BIND_THEME,
    description: 'Close archway hold at 12m. Fast angular speed rewards disciplined off-wall placement.',
  },
  {
    id: 'haven-a-sewers',
    mapName: 'Haven',
    name: 'A Short Sewers',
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
    corridorHalfWidth: 2.9,
    openSkyChoke: false,
    theme: HAVEN_THEME,
    description: 'Close A Short corridor duel at 13.5m. Snappy left-to-right swing.',
  },
  {
    id: 'ascent-b-main',
    mapName: 'Ascent',
    name: 'B Main from Lane',
    rangeCategory: 'close',
    distanceMeters: 14.5,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.9,
    cornerWallZ: 13.65,
    enemyPathZ: 14.5,
    maxWideDistance: 2.8,
    wallHeight: 3.8,
    corridorHalfWidth: 3.3,
    openSkyChoke: true,
    theme: ASCENT_THEME,
    description: 'Classic close B Main choke hold. Common pop-flash and wide-swing spot.',
  },
  {
    id: 'bind-a-short',
    mapName: 'Bind',
    name: 'A Short Lamps',
    rangeCategory: 'close',
    distanceMeters: 15.5,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.95,
    cornerWallZ: 14.65,
    enemyPathZ: 15.5,
    maxWideDistance: 2.8,
    wallHeight: 3.9,
    corridorHalfWidth: 3.4,
    openSkyChoke: true,
    theme: BIND_THEME,
    description: 'Holding A Short outside Lamps at 15.5m. Clean close-mid left-side swing.',
  },

  // === MID (4) — Realistic Valorant mid hold distances (18-25m) ===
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
    wallHeight: 3.7,
    corridorHalfWidth: 3.3,
    openSkyChoke: false,
    theme: HAVEN_THEME,
    description: 'Doorway hold from C Link toward Garage grass at 18m. Right-to-left swing.',
  },
  {
    id: 'ascent-a-main',
    mapName: 'Ascent',
    name: 'A Main',
    rangeCategory: 'mid',
    distanceMeters: 20,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.0,
    cornerWallZ: 19.1,
    enemyPathZ: 20.0,
    maxWideDistance: 3.1,
    wallHeight: 3.9,
    corridorHalfWidth: 3.7,
    openSkyChoke: true,
    theme: ASCENT_THEME,
    description: 'Benchmark Ascent A Main choke from site at 20m.',
  },
  {
    id: 'lotus-a-rubble',
    mapName: 'Lotus',
    name: 'A Rubble to Main',
    rangeCategory: 'mid',
    distanceMeters: 22,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.05,
    cornerWallZ: 21.1,
    enemyPathZ: 22.0,
    maxWideDistance: 3.1,
    wallHeight: 4.0,
    corridorHalfWidth: 3.9,
    openSkyChoke: true,
    theme: LOTUS_THEME,
    description: 'Contested Lotus A Main fight from Stairs at 22m. Right-to-left swing.',
  },
  {
    id: 'ascent-mid-catwalk',
    mapName: 'Ascent',
    name: 'Mid Market to Link',
    rangeCategory: 'mid',
    distanceMeters: 25,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.2,
    cornerWallZ: 24.1,
    enemyPathZ: 25.0,
    maxWideDistance: 3.2,
    wallHeight: 4.0,
    corridorHalfWidth: 4.2,
    openSkyChoke: true,
    theme: ASCENT_THEME,
    description: 'Mid courtyard duel from Market at 25m across Mid Bottom.',
  },

  // === FAR (3) ===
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
    wallHeight: 4.1,
    corridorHalfWidth: 3.7,
    openSkyChoke: true,
    theme: BIND_THEME,
    description: 'Long alley from B Site toward Garden at 32m. Tests Sheriff/Phantom falloff.',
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
    maxWideDistance: 3.3,
    wallHeight: 4.2,
    corridorHalfWidth: 4.6,
    openSkyChoke: true,
    theme: BREEZE_THEME,
    description: 'Open mid lane at 34m. Deep lane clearance for wide swings.',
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
    corridorHalfWidth: 3.2,
    openSkyChoke: true,
    theme: HAVEN_THEME,
    description: 'Classic 38m C Long corridor. Tiny head target demands pinpoint first-shot accuracy.',
  },

  // === ELEVATED (3) ===
  {
    id: 'split-b-heaven',
    mapName: 'Split',
    name: 'B Heaven to Main',
    rangeCategory: 'elevated',
    distanceMeters: 20,
    peekDir: 1,
    playerFloorY: 3.1,
    enemyFloorY: 0,
    cornerWallX: -1.05,
    cornerWallZ: 19.1,
    enemyPathZ: 20.0,
    maxWideDistance: 3.0,
    wallHeight: 4.0,
    corridorHalfWidth: 3.7,
    openSkyChoke: true,
    theme: SPLIT_THEME,
    description: 'Elevated downward hold (+3.1m) from B Heaven balcony over B Main entrance.',
  },
  {
    id: 'split-mid-mail',
    mapName: 'Split',
    name: 'Mid Mail to Top Mid',
    rangeCategory: 'elevated',
    distanceMeters: 21,
    peekDir: -1,
    playerFloorY: 2.0,
    enemyFloorY: 0,
    cornerWallX: 1.0,
    cornerWallZ: 20.1,
    enemyPathZ: 21.0,
    maxWideDistance: 2.9,
    wallHeight: 3.9,
    corridorHalfWidth: 3.5,
    openSkyChoke: true,
    theme: SPLIT_THEME,
    description: 'Elevated downward hold (+2.0m) from Mail looking across Mid.',
  },
  {
    id: 'icebox-a-belt',
    mapName: 'Icebox',
    name: 'A Pipes to Belt',
    rangeCategory: 'elevated',
    distanceMeters: 23,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 2.3,
    cornerWallX: 1.1,
    cornerWallZ: 22.1,
    enemyPathZ: 23.0,
    maxWideDistance: 3.1,
    wallHeight: 3.8,
    corridorHalfWidth: 4.0,
    openSkyChoke: true,
    theme: ICEBOX_THEME,
    description: 'Upward vertical hold (+2.3m) onto A Belt catwalk.',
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

  const { theme } = angle;
  const playerEyePos = new THREE.Vector3(0, angle.playerFloorY + PLAYER_EYE_HEIGHT, 0);
  const grazeX = angle.cornerWallX * (angle.enemyPathZ / angle.cornerWallZ);

  // Clean flat-shaded materials with a very faint 1m grid overlay — zero visual clutter
  const wallMat = new THREE.MeshLambertMaterial({
    map: createFaintGridTexture(theme.wallHex, 'rgba(0,0,0,0.065)', 3, 1, 4),
    flatShading: true,
  });

  const backWallMat = new THREE.MeshLambertMaterial({
    map: createFaintGridTexture(theme.backWallHex, 'rgba(0,0,0,0.055)', 7, 2, 4),
    flatShading: true,
  });

  const floorMat = new THREE.MeshLambertMaterial({
    map: createFaintGridTexture(theme.floorHex, 'rgba(255,255,255,0.055)', 12, 18, 4),
    flatShading: true,
  });

  const trimMat = new THREE.MeshLambertMaterial({
    color: theme.trimHex,
    flatShading: true,
  });

  const crateMat = new THREE.MeshLambertMaterial({
    map: createFaintGridTexture(theme.crateHex, 'rgba(255,255,255,0.06)', 1, 1, 2),
    flatShading: true,
  });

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

  // Ground plane (48m x 72m with 12x18 repeats of 4x4 grid = exact 1.0m squares)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(48, 72), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, baseY, -angle.enemyPathZ * 0.65);
  ground.receiveShadow = true;
  group.add(ground);

  // Elevated player balcony
  if (angle.playerFloorY > angle.enemyFloorY + 0.1) {
    const bw = angle.corridorHalfWidth * 2 + 1.2;
    addBox(bw, angle.playerFloorY, 6, 0, angle.playerFloorY / 2, 1.0, wallMat);
    addBox(bw, 0.78, 0.28, 0, angle.playerFloorY + 0.39, -1.85, trimMat);
    addBox(0.55, 3.6, 0.55, -angle.corridorHalfWidth, angle.playerFloorY + 1.8, -1.8, trimMat);
    addBox(0.55, 3.6, 0.55, angle.corridorHalfWidth, angle.playerFloorY + 1.8, -1.8, trimMat);
  }

  // Elevated enemy catwalk
  if (angle.enemyFloorY > angle.playerFloorY + 0.1) {
    const deckH = 0.34;
    addBox(
      18,
      deckH,
      4.2,
      0,
      angle.enemyFloorY - deckH / 2,
      -angle.enemyPathZ - 0.5,
      trimMat,
      true
    );
    for (const px of [-4.2, -1.2, 1.8, 4.8]) {
      addBox(0.38, angle.enemyFloorY, 0.38, px, angle.enemyFloorY / 2, -angle.enemyPathZ + 1.1, trimMat);
    }
  }

  // === PRIMARY OCCLUDING CORNER WALL ===
  const wallHeight = angle.wallHeight;
  const wallDepth = 0.85;
  const wallWidth = 12.0;
  const occCenterX = angle.cornerWallX - angle.peekDir * (wallWidth / 2);
  const occCenterZ = -(angle.cornerWallZ - wallDepth / 2);
  const occCenterY = angle.enemyFloorY + wallHeight / 2;

  addBox(wallWidth, wallHeight, wallDepth, occCenterX, occCenterY, occCenterZ, wallMat, true);

  // Subtle corner edge trim flush with wall edge
  const pillarW = 0.2;
  addBox(
    pillarW,
    wallHeight + 0.04,
    wallDepth + 0.04,
    angle.cornerWallX - angle.peekDir * (pillarW / 2),
    occCenterY,
    occCenterZ,
    trimMat,
    true
  );

  // Clean eye-level (1.62m) crosshair reference strip on front face of corner wall
  addBox(
    wallWidth,
    0.055,
    0.03,
    occCenterX,
    angle.enemyFloorY + 1.62,
    -(angle.cornerWallZ - wallDepth) + 0.015,
    trimMat
  );

  // === OPPOSITE SIDE WALL ===
  const oppositeClearance = grazeX + angle.peekDir * (angle.maxWideDistance + 0.85);
  const farSideW = 10;
  const farSideCenterX = oppositeClearance + angle.peekDir * (farSideW / 2);
  addBox(
    farSideW,
    wallHeight,
    wallDepth + 1.4,
    farSideCenterX,
    angle.enemyFloorY + wallHeight / 2,
    -(angle.cornerWallZ - 0.1),
    wallMat
  );

  // === BACKDROP WALL ===
  const backdropZ = -(angle.enemyPathZ + 5.8);
  addBox(28, wallHeight + 2.6, 1.0, 0, angle.enemyFloorY + (wallHeight + 2.6) / 2, backdropZ, backWallMat);

  // Overhead doorway lintel on indoor chokes
  if (!angle.openSkyChoke) {
    const lintelHeight = 1.1;
    const lintelY = angle.enemyFloorY + wallHeight + lintelHeight * 0.4;
    addBox(12, lintelHeight, wallDepth + 0.2, 0, lintelY, occCenterZ, trimMat);
  }

  // === CORRIDOR SIDE WALLS ===
  const corridorLen = Math.max(6, angle.cornerWallZ - 1.5);
  const corridorMidZ = -(corridorLen / 2 + 0.8);
  const cw = angle.corridorHalfWidth;
  addBox(1.0, wallHeight + 1.4, corridorLen, -cw - 0.5, baseY + (wallHeight + 1.4) / 2, corridorMidZ, wallMat);
  addBox(1.0, wallHeight + 1.4, corridorLen, cw + 0.5, baseY + (wallHeight + 1.4) / 2, corridorMidZ, wallMat);

  // === CLEAN FLAT-SHADED COVER BOXES (Scale reference, out of sightline) ===
  const crateSize = 1.28;
  const bgCrateX = grazeX + angle.peekDir * (angle.maxWideDistance + 0.35);
  addBox(
    crateSize,
    crateSize,
    crateSize,
    bgCrateX,
    angle.enemyFloorY + crateSize / 2,
    -(angle.enemyPathZ + 2.4),
    crateMat
  );

  if (angle.distanceMeters >= 18) {
    addBox(
      crateSize * 0.82,
      crateSize * 0.82,
      crateSize * 0.82,
      bgCrateX + angle.peekDir * 0.8,
      angle.enemyFloorY + crateSize * 0.41,
      -(angle.enemyPathZ + 3.6),
      trimMat
    );
  }

  const nearBoxX = -angle.peekDir * Math.max(1.8, cw - 0.85);
  if (angle.playerFloorY <= angle.enemyFloorY + 0.1 && angle.distanceMeters >= 14) {
    addBox(
      1.2,
      1.2,
      1.2,
      nearBoxX,
      angle.playerFloorY + 0.6,
      -Math.min(4.6, angle.distanceMeters * 0.3),
      crateMat
    );
  }

  const initialLookTarget = new THREE.Vector3(
    grazeX + angle.peekDir * 0.4,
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
