import * as THREE from 'three';
import { AngleRangeCategory } from '../types';
import {
  createFloorTileTexture,
  createPlasterTexture,
  createRadianiteCrateTexture,
  createSteelPanelTexture,
  createWoodCrateTexture,
} from '../scene/textures';

export interface AngleDefinition {
  id: string;
  mapName: string;
  name: string;
  rangeCategory: AngleRangeCategory;
  distanceMeters: number;
  /** +1 = enemy peeks left-to-right; -1 = enemy peeks right-to-left */
  peekDir: 1 | -1;
  playerFloorY: number;
  enemyFloorY: number;
  /** X coordinate of the occluding wall corner edge */
  cornerWallX: number;
  /** Z distance from player (positive) to the occluding wall back face */
  cornerWallZ: number;
  /** Z distance from player (positive) to the enemy's strafe line */
  enemyPathZ: number;
  /** Maximum open clearance past the corner for wide swings (meters) */
  maxWideDistance: number;
  /** Wall height above enemy floor (meters, authentic Valorant 3.6–4.3m so over-wall flashes read clearly) */
  wallHeight: number;
  /** Corridor half-width framing the player's hold lane */
  corridorHalfWidth: number;
  /** Whether this angle has an open sky above the choke (great for over-wall flashes) */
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
    groutHex: string;
    style: 'sandstone' | 'concrete' | 'arctic' | 'coastal';
  };
  description: string;
}

const ASCENT_THEME = {
  skyColor: 0x88b6d9,
  fogColor: 0xc2d5e3,
  fogNear: 28,
  fogFar: 90,
  sunColor: 0xfff1d6,
  sunIntensity: 1.5,
  ambientColor: 0x8ba7c7,
  ambientIntensity: 0.72,
  wallHex: '#d3bea0',
  trimHex: '#9d886b',
  backWallHex: '#b9a68c',
  floorHex: '#92887b',
  groutHex: '#6c6358',
  style: 'sandstone' as const,
};

const HAVEN_THEME = {
  skyColor: 0x9ec0d8,
  fogColor: 0xcfdad8,
  fogNear: 36,
  fogFar: 105,
  sunColor: 0xffe8c2,
  sunIntensity: 1.55,
  ambientColor: 0x92a8ba,
  ambientIntensity: 0.74,
  wallHex: '#c6ad8f',
  trimHex: '#7e634c',
  backWallHex: '#a58f74',
  floorHex: '#948673',
  groutHex: '#6e6253',
  style: 'sandstone' as const,
};

const BIND_THEME = {
  skyColor: 0xdba978,
  fogColor: 0xdec2a4,
  fogNear: 20,
  fogFar: 78,
  sunColor: 0xffe2b2,
  sunIntensity: 1.48,
  ambientColor: 0xb6977e,
  ambientIntensity: 0.78,
  wallHex: '#d3a87c',
  trimHex: '#8d6242',
  backWallHex: '#b88d63',
  floorHex: '#9e8469',
  groutHex: '#755f4a',
  style: 'sandstone' as const,
};

const SPLIT_THEME = {
  skyColor: 0x7ca3be,
  fogColor: 0xb0c2ce,
  fogNear: 26,
  fogFar: 85,
  sunColor: 0xf4f7ff,
  sunIntensity: 1.38,
  ambientColor: 0x8ca0b5,
  ambientIntensity: 0.78,
  wallHex: '#b8bec5',
  trimHex: '#5a6672',
  backWallHex: '#9ba4ad',
  floorHex: '#79818a',
  groutHex: '#555d66',
  style: 'concrete' as const,
};

const ICEBOX_THEME = {
  skyColor: 0x6f94b5,
  fogColor: 0xa7bfd4,
  fogNear: 26,
  fogFar: 85,
  sunColor: 0xe6f2ff,
  sunIntensity: 1.32,
  ambientColor: 0x8da9c4,
  ambientIntensity: 0.8,
  wallHex: '#9db0c0',
  trimHex: '#d4822a',
  backWallHex: '#7f93a4',
  floorHex: '#6c7c8a',
  groutHex: '#4b5864',
  style: 'arctic' as const,
};

const BREEZE_THEME = {
  skyColor: 0x5eb4da,
  fogColor: 0xb2ddeb,
  fogNear: 38,
  fogFar: 112,
  sunColor: 0xfff6dc,
  sunIntensity: 1.62,
  ambientColor: 0x8cc2d9,
  ambientIntensity: 0.78,
  wallHex: '#dfd3bc',
  trimHex: '#9f947c',
  backWallHex: '#c6baa3',
  floorHex: '#b2a68d',
  groutHex: '#8b806a',
  style: 'coastal' as const,
};

const LOTUS_THEME = {
  skyColor: 0x7ab0a8,
  fogColor: 0xb5ccc4,
  fogNear: 26,
  fogFar: 88,
  sunColor: 0xffecc9,
  sunIntensity: 1.48,
  ambientColor: 0x86a89c,
  ambientIntensity: 0.76,
  wallHex: '#bfae93',
  trimHex: '#667560',
  backWallHex: '#9e8f77',
  floorHex: '#847e72',
  groutHex: '#5e594f',
  style: 'sandstone' as const,
};

export const ANGLES: AngleDefinition[] = [
  // === CLOSE (4) ===
  {
    id: 'bind-hookah',
    mapName: 'Bind',
    name: 'Hookah Exit',
    rangeCategory: 'close',
    distanceMeters: 9.5,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.75,
    cornerWallZ: 8.7,
    enemyPathZ: 9.5,
    maxWideDistance: 2.5,
    wallHeight: 3.6,
    corridorHalfWidth: 2.9,
    openSkyChoke: false,
    theme: BIND_THEME,
    description: 'Tight desert archway at 9.5m. Blistering angular speed punishes tight crosshair placement.',
  },
  {
    id: 'haven-a-sewers',
    mapName: 'Haven',
    name: 'A Short Sewers',
    rangeCategory: 'close',
    distanceMeters: 10.5,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.7,
    cornerWallZ: 9.7,
    enemyPathZ: 10.5,
    maxWideDistance: 2.5,
    wallHeight: 3.6,
    corridorHalfWidth: 2.8,
    openSkyChoke: false,
    theme: HAVEN_THEME,
    description: 'Close A Short corridor duel. Snappy left-to-right swing out of Sewers.',
  },
  {
    id: 'ascent-b-main',
    mapName: 'Ascent',
    name: 'B Main from Lane',
    rangeCategory: 'close',
    distanceMeters: 12,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.85,
    cornerWallZ: 11.15,
    enemyPathZ: 12.0,
    maxWideDistance: 2.8,
    wallHeight: 3.8,
    corridorHalfWidth: 3.2,
    openSkyChoke: true,
    theme: ASCENT_THEME,
    description: 'Classic close B Main choke hold. Common pop-flash and Ferrari-peek spot.',
  },
  {
    id: 'bind-a-short',
    mapName: 'Bind',
    name: 'A Short Lamps',
    rangeCategory: 'close',
    distanceMeters: 13,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -0.9,
    cornerWallZ: 12.15,
    enemyPathZ: 13.0,
    maxWideDistance: 2.8,
    wallHeight: 3.9,
    corridorHalfWidth: 3.3,
    openSkyChoke: true,
    theme: BIND_THEME,
    description: 'Holding A Short outside U-Hall / Lamps. Clean close-mid left-side swing.',
  },

  // === MID (4) ===
  {
    id: 'haven-garage',
    mapName: 'Haven',
    name: 'Garage Window',
    rangeCategory: 'mid',
    distanceMeters: 16,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.95,
    cornerWallZ: 15.1,
    enemyPathZ: 16.0,
    maxWideDistance: 2.8,
    wallHeight: 3.7,
    corridorHalfWidth: 3.2,
    openSkyChoke: false,
    theme: HAVEN_THEME,
    description: 'Tight doorway hold from C Link toward Garage grass. Right-to-left swing.',
  },
  {
    id: 'ascent-a-main',
    mapName: 'Ascent',
    name: 'A Main',
    rangeCategory: 'mid',
    distanceMeters: 18,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.0,
    cornerWallZ: 17.1,
    enemyPathZ: 18.0,
    maxWideDistance: 3.1,
    wallHeight: 3.9,
    corridorHalfWidth: 3.6,
    openSkyChoke: true,
    theme: ASCENT_THEME,
    description: 'Iconic Ascent A Main choke from Generator/Dice. Benchmark mid-range angle.',
  },
  {
    id: 'lotus-a-rubble',
    mapName: 'Lotus',
    name: 'A Rubble to Main',
    rangeCategory: 'mid',
    distanceMeters: 20,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.05,
    cornerWallZ: 19.1,
    enemyPathZ: 20.0,
    maxWideDistance: 3.1,
    wallHeight: 4.0,
    corridorHalfWidth: 3.8,
    openSkyChoke: true,
    theme: LOTUS_THEME,
    description: 'Contested Lotus A Main fight from Stairs. High-tempo right-to-left swing.',
  },
  {
    id: 'ascent-mid-catwalk',
    mapName: 'Ascent',
    name: 'Mid Market to Link',
    rangeCategory: 'mid',
    distanceMeters: 23,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.2,
    cornerWallZ: 22.1,
    enemyPathZ: 23.0,
    maxWideDistance: 3.2,
    wallHeight: 4.0,
    corridorHalfWidth: 4.1,
    openSkyChoke: true,
    theme: ASCENT_THEME,
    description: 'Mid courtyard duel from Market. Long sightline across Mid Bottom.',
  },

  // === FAR (3) ===
  {
    id: 'bind-b-long',
    mapName: 'Bind',
    name: 'B Long Garden',
    rangeCategory: 'far',
    distanceMeters: 31,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.1,
    cornerWallZ: 30.1,
    enemyPathZ: 31.0,
    maxWideDistance: 2.9,
    wallHeight: 4.1,
    corridorHalfWidth: 3.6,
    openSkyChoke: true,
    theme: BIND_THEME,
    description: 'Long desert alley from B Site toward Garden. Tests Sheriff/Phantom falloff and 1-taps.',
  },
  {
    id: 'breeze-mid-pillar',
    mapName: 'Breeze',
    name: 'Mid Pillar',
    rangeCategory: 'far',
    distanceMeters: 33,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.25,
    cornerWallZ: 32.0,
    enemyPathZ: 33.0,
    maxWideDistance: 3.4,
    wallHeight: 4.2,
    corridorHalfWidth: 4.6,
    openSkyChoke: true,
    theme: BREEZE_THEME,
    description: 'Open coastal courtyard at 33m. Deep lane allows wide swings across mid.',
  },
  {
    id: 'haven-c-long',
    mapName: 'Haven',
    name: 'C Long',
    rangeCategory: 'far',
    distanceMeters: 36,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.9,
    cornerWallZ: 35.1,
    enemyPathZ: 36.0,
    maxWideDistance: 2.7,
    wallHeight: 4.0,
    corridorHalfWidth: 3.1,
    openSkyChoke: true,
    theme: HAVEN_THEME,
    description: 'Classic 36m C Long corridor. Tiny head target demands pinpoint first-shot precision.',
  },

  // === ELEVATED (3) ===
  {
    id: 'split-b-heaven',
    mapName: 'Split',
    name: 'B Heaven to Main',
    rangeCategory: 'elevated',
    distanceMeters: 17,
    peekDir: 1,
    playerFloorY: 3.1,
    enemyFloorY: 0,
    cornerWallX: -1.05,
    cornerWallZ: 16.1,
    enemyPathZ: 17.0,
    maxWideDistance: 3.0,
    wallHeight: 4.0,
    corridorHalfWidth: 3.6,
    openSkyChoke: true,
    theme: SPLIT_THEME,
    description: 'Elevated downward hold (+3.1m) from B Heaven balcony over B Main entrance.',
  },
  {
    id: 'split-mid-mail',
    mapName: 'Split',
    name: 'Mid Mail to Top Mid',
    rangeCategory: 'elevated',
    distanceMeters: 19,
    peekDir: -1,
    playerFloorY: 2.0,
    enemyFloorY: 0,
    cornerWallX: 1.0,
    cornerWallZ: 18.1,
    enemyPathZ: 19.0,
    maxWideDistance: 2.9,
    wallHeight: 3.9,
    corridorHalfWidth: 3.4,
    openSkyChoke: true,
    theme: SPLIT_THEME,
    description: 'Elevated downward hold (+2.0m) from Mail looking across Mid stairs.',
  },
  {
    id: 'icebox-a-belt',
    mapName: 'Icebox',
    name: 'A Pipes to Belt',
    rangeCategory: 'elevated',
    distanceMeters: 21,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 2.3,
    cornerWallX: 1.1,
    cornerWallZ: 20.1,
    enemyPathZ: 21.0,
    maxWideDistance: 3.1,
    wallHeight: 3.8,
    corridorHalfWidth: 4.0,
    openSkyChoke: true,
    theme: ICEBOX_THEME,
    description: 'Upward vertical hold (+2.3m) onto A Belt catwalk in the arctic hangar.',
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

  // Shared materials — floor grid scaled so EVERY tile square = 1.0m x 1.0m (authentic Valorant scale!)
  const wallTex =
    theme.style === 'arctic'
      ? createSteelPanelTexture(theme.wallHex, theme.trimHex, 3, 1)
      : createPlasterTexture(theme.wallHex, theme.trimHex, 3, 1);

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    roughness: theme.style === 'arctic' ? 0.55 : 0.85,
    metalness: theme.style === 'arctic' ? 0.25 : 0.04,
  });

  const backWallTex =
    theme.style === 'arctic'
      ? createSteelPanelTexture(theme.backWallHex, '#455563', 4, 1)
      : createPlasterTexture(theme.backWallHex, theme.trimHex, 4, 1);

  const backWallMat = new THREE.MeshStandardMaterial({
    map: backWallTex,
    roughness: 0.9,
    metalness: 0.02,
  });

  // 48m x 72m plane with repeat(12, 18) -> 4m per texture -> 1.0m per grid tile!
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture(theme.floorHex, theme.groutHex, 12, 18),
    roughness: 0.92,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: theme.trimHex,
    roughness: 0.78,
  });

  const radianiteMat = new THREE.MeshStandardMaterial({
    map: createRadianiteCrateTexture(),
    roughness: 0.52,
    metalness: 0.18,
  });

  const woodMat = new THREE.MeshStandardMaterial({
    map: createWoodCrateTexture(),
    roughness: 0.86,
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

  // Ground plane (exact 1m floor tiles)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(48, 72), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, baseY, -angle.enemyPathZ * 0.65);
  ground.receiveShadow = true;
  group.add(ground);

  // Elevated player balcony (Split B Heaven / Mid Mail)
  if (angle.playerFloorY > angle.enemyFloorY + 0.1) {
    const bw = angle.corridorHalfWidth * 2 + 1.2;
    addBox(bw, angle.playerFloorY, 6, 0, angle.playerFloorY / 2, 1.0, wallMat);
    addBox(bw, 0.78, 0.28, 0, angle.playerFloorY + 0.39, -1.85, trimMat);
    addBox(0.55, 3.6, 0.55, -angle.corridorHalfWidth, angle.playerFloorY + 1.8, -1.8, trimMat);
    addBox(0.55, 3.6, 0.55, angle.corridorHalfWidth, angle.playerFloorY + 1.8, -1.8, trimMat);
  }

  // Elevated enemy catwalk (Icebox A Belt)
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

  // Corner molding pillar flush with wall edge
  const pillarW = 0.22;
  addBox(
    pillarW,
    wallHeight + 0.08,
    wallDepth + 0.06,
    angle.cornerWallX - angle.peekDir * (pillarW / 2),
    occCenterY,
    occCenterZ,
    trimMat,
    true
  );

  // Eye-level Valorant crosshair reference band (exact 1.62m height!)
  addBox(
    wallWidth,
    0.07,
    0.04,
    occCenterX,
    angle.enemyFloorY + 1.62,
    -(angle.cornerWallZ - wallDepth) + 0.02,
    trimMat
  );

  // === OPPOSITE SIDE WALL (Authentic tight Valorant choke width!) ===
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

  // === BACKDROP WALL (High-contrast neutral surface behind orb) ===
  const backdropZ = -(angle.enemyPathZ + 5.8);
  addBox(28, wallHeight + 2.6, 1.0, 0, angle.enemyFloorY + (wallHeight + 2.6) / 2, backdropZ, backWallMat);

  // Overhead doorway lintel ONLY on indoor chokes so open-sky maps let over-wall flashes soar cleanly!
  if (!angle.openSkyChoke) {
    const lintelHeight = 1.1;
    const lintelY = angle.enemyFloorY + wallHeight + lintelHeight * 0.4;
    addBox(12, lintelHeight, wallDepth + 0.2, 0, lintelY, occCenterZ, trimMat);
  }

  // === CORRIDOR SIDE WALLS (True Valorant lane width!) ===
  const corridorLen = Math.max(6, angle.cornerWallZ - 1.5);
  const corridorMidZ = -(corridorLen / 2 + 0.8);
  const cw = angle.corridorHalfWidth;
  addBox(1.0, wallHeight + 1.4, corridorLen, -cw - 0.5, baseY + (wallHeight + 1.4) / 2, corridorMidZ, wallMat);
  addBox(1.0, wallHeight + 1.4, corridorLen, cw + 0.5, baseY + (wallHeight + 1.4) / 2, corridorMidZ, wallMat);

  // === VALORANT PROPS (Radianite & wood crates placed neatly out of sightline for scale reference) ===
  const crateSize = 1.28;
  const bgCrateX = grazeX + angle.peekDir * (angle.maxWideDistance + 0.35);
  addBox(
    crateSize,
    crateSize,
    crateSize,
    bgCrateX,
    angle.enemyFloorY + crateSize / 2,
    -(angle.enemyPathZ + 2.4),
    radianiteMat
  );

  if (angle.distanceMeters >= 16) {
    addBox(
      crateSize * 0.82,
      crateSize * 0.82,
      crateSize * 0.82,
      bgCrateX + angle.peekDir * 0.8,
      angle.enemyFloorY + crateSize * 0.41,
      -(angle.enemyPathZ + 3.6),
      angle.theme.style === 'sandstone' ? woodMat : radianiteMat
    );
  }

  // Near-player cover crate to anchor the hold spot
  const nearBoxX = -angle.peekDir * Math.max(1.8, cw - 0.85);
  if (angle.playerFloorY <= angle.enemyFloorY + 0.1 && angle.distanceMeters >= 12) {
    addBox(
      1.2,
      1.2,
      1.2,
      nearBoxX,
      angle.playerFloorY + 0.6,
      -Math.min(4.6, angle.distanceMeters * 0.32),
      radianiteMat
    );
  }

  // Overhead crossbeams on iconic corridor angles
  if (angle.id === 'haven-c-long' || angle.id === 'bind-hookah' || angle.id === 'haven-a-sewers') {
    const beamCount = angle.id === 'haven-c-long' ? 4 : 2;
    for (let i = 1; i <= beamCount; i++) {
      const bz = -(angle.cornerWallZ * (i / (beamCount + 1)));
      addBox(cw * 2 + 0.6, 0.28, 0.3, 0, baseY + wallHeight + 0.35, bz, trimMat);
    }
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
