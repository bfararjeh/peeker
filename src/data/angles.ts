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
  /** Z distance from player (positive) to the occluding wall front face */
  cornerWallZ: number;
  /** Z distance from player (positive) to the enemy's strafe line */
  enemyPathZ: number;
  /** Maximum open clearance past the corner for wide swings (meters) */
  maxWideDistance: number;
  /** Visual palette & atmosphere */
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

export const ANGLES: AngleDefinition[] = [
  {
    id: 'ascent-a-main',
    mapName: 'Ascent',
    name: 'A Main',
    rangeCategory: 'mid',
    distanceMeters: 18,
    peekDir: 1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: -1.1,
    cornerWallZ: 17.1,
    enemyPathZ: 18.0,
    maxWideDistance: 3.3,
    theme: {
      skyColor: 0x8db9d8,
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
      style: 'sandstone',
    },
    description: 'Holding A Main choke from site. Clean mid-range horizontal swing.',
  },
  {
    id: 'ascent-mid-catwalk',
    mapName: 'Ascent',
    name: 'Mid Link',
    rangeCategory: 'mid',
    distanceMeters: 23,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.4,
    cornerWallZ: 22.1,
    enemyPathZ: 23.0,
    maxWideDistance: 3.4,
    theme: {
      skyColor: 0x88b4d6,
      fogColor: 0xbfd1df,
      fogNear: 30,
      fogFar: 95,
      sunColor: 0xffecd0,
      sunIntensity: 1.45,
      ambientColor: 0x8ba5c4,
      ambientIntensity: 0.7,
      wallHex: '#ccb596',
      trimHex: '#8d7a62',
      backWallHex: '#ae9b81',
      floorHex: '#8b8378',
      groutHex: '#645c53',
      style: 'sandstone',
    },
    description: 'Mid courtyard duel from Market. Enemy swings right-to-left out of Mid Link.',
  },
  {
    id: 'haven-c-long',
    mapName: 'Haven',
    name: 'C Long',
    rangeCategory: 'far',
    distanceMeters: 37,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 1.0,
    cornerWallZ: 36.1,
    enemyPathZ: 37.0,
    maxWideDistance: 2.9,
    theme: {
      skyColor: 0x9fc2d8,
      fogColor: 0xcfdad8,
      fogNear: 42,
      fogFar: 110,
      sunColor: 0xffe8c2,
      sunIntensity: 1.55,
      ambientColor: 0x92a8ba,
      ambientIntensity: 0.75,
      wallHex: '#c6ad8f',
      trimHex: '#7e634c',
      backWallHex: '#a58f74',
      floorHex: '#948673',
      groutHex: '#6e6253',
      style: 'sandstone',
    },
    description: 'Long-range corridor duel. Tiny head silhouette tests first-shot precision.',
  },
  {
    id: 'bind-hookah',
    mapName: 'Bind',
    name: 'Hookah Exit',
    rangeCategory: 'close',
    distanceMeters: 9.5,
    peekDir: -1,
    playerFloorY: 0,
    enemyFloorY: 0,
    cornerWallX: 0.85,
    cornerWallZ: 8.85,
    enemyPathZ: 9.5,
    maxWideDistance: 2.6,
    theme: {
      skyColor: 0xd9a878,
      fogColor: 0xdcc0a1,
      fogNear: 18,
      fogFar: 70,
      sunColor: 0xffe1b0,
      sunIntensity: 1.4,
      ambientColor: 0xb6977e,
      ambientIntensity: 0.78,
      wallHex: '#cfa174',
      trimHex: '#8d6242',
      backWallHex: '#b88b61',
      floorHex: '#9e8469',
      groutHex: '#755f4a',
      style: 'sandstone',
    },
    description: 'Close-quarters archway. Fast angular velocity punishes tight crosshair placement.',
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
    cornerWallX: -1.0,
    cornerWallZ: 12.25,
    enemyPathZ: 13.0,
    maxWideDistance: 2.9,
    theme: {
      skyColor: 0xdbb184,
      fogColor: 0xdec6aa,
      fogNear: 22,
      fogFar: 75,
      sunColor: 0xffe5b8,
      sunIntensity: 1.5,
      ambientColor: 0xb59a82,
      ambientIntensity: 0.76,
      wallHex: '#d5ae84',
      trimHex: '#946d4c',
      backWallHex: '#bc956c',
      floorHex: '#9b8772',
      groutHex: '#70604f',
      style: 'sandstone',
    },
    description: 'Tight desert lane outside Lamps. Snappy close-mid peek from the left.',
  },
  {
    id: 'split-b-heaven',
    mapName: 'Split',
    name: 'B Heaven to Main',
    rangeCategory: 'elevated',
    distanceMeters: 17,
    peekDir: 1,
    playerFloorY: 3.1,
    enemyFloorY: 0,
    cornerWallX: -1.25,
    cornerWallZ: 16.1,
    enemyPathZ: 17.0,
    maxWideDistance: 3.2,
    theme: {
      skyColor: 0x7da4be,
      fogColor: 0xb0c2ce,
      fogNear: 26,
      fogFar: 85,
      sunColor: 0xf4f7ff,
      sunIntensity: 1.35,
      ambientColor: 0x8ca0b5,
      ambientIntensity: 0.78,
      wallHex: '#b8bec5',
      trimHex: '#5a6672',
      backWallHex: '#9ba4ad',
      floorHex: '#79818a',
      groutHex: '#555d66',
      style: 'concrete',
    },
    description: 'Elevated downward hold (+3.1m) from B Heaven balcony over B Main entrance.',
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
    cornerWallX: 1.3,
    cornerWallZ: 20.1,
    enemyPathZ: 21.0,
    maxWideDistance: 3.2,
    theme: {
      skyColor: 0x6f94b5,
      fogColor: 0xa7bfd4,
      fogNear: 26,
      fogFar: 85,
      sunColor: 0xe6f2ff,
      sunIntensity: 1.3,
      ambientColor: 0x8da9c4,
      ambientIntensity: 0.8,
      wallHex: '#9db0c0',
      trimHex: '#d4822a',
      backWallHex: '#7f93a4',
      floorHex: '#6c7c8a',
      groutHex: '#4b5864',
      style: 'arctic',
    },
    description: 'Upward vertical hold (+2.3m) onto A Belt catwalk in arctic industrial hangar.',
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
    cornerWallX: -1.4,
    cornerWallZ: 32.0,
    enemyPathZ: 33.0,
    maxWideDistance: 3.6,
    theme: {
      skyColor: 0x5fb4d9,
      fogColor: 0xb2ddeb,
      fogNear: 40,
      fogFar: 115,
      sunColor: 0xfff6dc,
      sunIntensity: 1.65,
      ambientColor: 0x8cc2d9,
      ambientIntensity: 0.78,
      wallHex: '#dfd3bc',
      trimHex: '#9f947c',
      backWallHex: '#c6baa3',
      floorHex: '#b2a68d',
      groutHex: '#8b806a',
      style: 'coastal',
    },
    description: 'Wide-open coastal courtyard at 33m. Huge lane allows deep Ferrari wide swings.',
  },
];

export interface BuiltAngleScene {
  group: THREE.Group;
  occluders: THREE.Object3D[];
  playerEyePos: THREE.Vector3;
  /** Exact X on enemyPathZ where player sightline grazes the occluding corner */
  grazeX: number;
  /** Initial camera target point (aimed cleanly near corner head height) */
  initialLookTarget: THREE.Vector3;
  /** Computes world position of enemy feet for a given peek-axis offset */
  getEnemyWorldPos: (offset: number) => THREE.Vector3;
}

export const PLAYER_EYE_HEIGHT = 1.62;

export function buildAngleScene(angle: AngleDefinition): BuiltAngleScene {
  const group = new THREE.Group();
  const occluders: THREE.Object3D[] = [];

  const { theme } = angle;
  const playerEyePos = new THREE.Vector3(0, angle.playerFloorY + PLAYER_EYE_HEIGHT, 0);

  // Exact sightline graze point on z = -enemyPathZ from player x = 0 through (cornerWallX, -cornerWallZ)
  const grazeX = angle.cornerWallX * (angle.enemyPathZ / angle.cornerWallZ);

  // Shared materials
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

  const floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTileTexture(theme.floorHex, theme.groutHex, 10, 12),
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

  // Helper to add a box mesh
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

  // Main ground plane
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 95), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, baseY, -angle.enemyPathZ * 0.65);
  ground.receiveShadow = true;
  group.add(ground);

  // If player is elevated (Split B Heaven), build balcony platform + railing
  if (angle.playerFloorY > angle.enemyFloorY + 0.1) {
    addBox(9, angle.playerFloorY, 7, 0, angle.playerFloorY / 2, 1.5, wallMat);
    // Low balcony parapet (well below player eye line!)
    addBox(9, 0.78, 0.28, 0, angle.playerFloorY + 0.39, -1.9, trimMat);
    // Balcony side columns framing view
    addBox(0.8, 4.2, 0.8, -4.1, angle.playerFloorY + 2.1, -1.8, trimMat);
    addBox(0.8, 4.2, 0.8, 4.1, angle.playerFloorY + 2.1, -1.8, trimMat);
  }

  // If enemy is elevated (Icebox A Belt), build catwalk deck + support struts
  if (angle.enemyFloorY > angle.playerFloorY + 0.1) {
    const deckH = 0.36;
    const deckWidth = 22;
    addBox(
      deckWidth,
      deckH,
      4.4,
      0,
      angle.enemyFloorY - deckH / 2,
      -angle.enemyPathZ - 0.5,
      trimMat,
      true
    );
    // Industrial support pillars beneath catwalk
    for (const px of [-6.5, -1.8, 3.2, 7.5]) {
      addBox(0.45, angle.enemyFloorY, 0.45, px, angle.enemyFloorY / 2, -angle.enemyPathZ + 1.1, trimMat);
    }
    // Lower hazard guard rail on far open side
    addBox(6, 0.45, 0.15, -angle.peekDir * -4.2, angle.enemyFloorY + 0.22, -angle.enemyPathZ + 1.6, wallMat);
  }

  // === PRIMARY OCCLUDING CORNER WALL (The exact angle the player holds!) ===
  // Back face sits at z = -cornerWallZ (leaving >= 0.65m behind the wall for enemy + rifle with zero clipping).
  const wallHeight = 5.4;
  const wallDepth = 0.85;
  const wallWidth = 14.0;
  // Position wall so its inner corner face is EXACTLY at x = cornerWallX and back face at z = -cornerWallZ.
  // If peekDir === +1, enemy comes from the LEFT, so the occluding wall sits to the LEFT of cornerWallX.
  // If peekDir === -1, enemy comes from the RIGHT, so the occluding wall sits to the RIGHT of cornerWallX.
  const occCenterX = angle.cornerWallX - angle.peekDir * (wallWidth / 2);
  const occCenterZ = -(angle.cornerWallZ - wallDepth / 2);
  const occCenterY = angle.enemyFloorY + wallHeight / 2;

  addBox(wallWidth, wallHeight, wallDepth, occCenterX, occCenterY, occCenterZ, wallMat, true);

  // Subtle corner edge molding pillar right flush with the wall (never protruding past cornerWallX!)
  const pillarW = 0.24;
  addBox(
    pillarW,
    wallHeight + 0.12,
    wallDepth + 0.06,
    angle.cornerWallX - angle.peekDir * (pillarW / 2),
    occCenterY,
    occCenterZ,
    trimMat,
    true
  );

  // Horizontal head-level reference trim stripe on the front face of the corner wall
  addBox(
    wallWidth,
    0.08,
    0.04,
    occCenterX,
    angle.enemyFloorY + 1.62,
    -(angle.cornerWallZ - wallDepth) + 0.02,
    trimMat
  );

  // === OPPOSITE SIDE WALL (Frames the lane / choke with clean clearance for wide swings) ===
  const oppositeClearance = grazeX + angle.peekDir * (angle.maxWideDistance + 1.4);
  const farSideW = 12;
  const farSideCenterX = oppositeClearance + angle.peekDir * (farSideW / 2);
  addBox(
    farSideW,
    wallHeight,
    wallDepth + 1.8,
    farSideCenterX,
    angle.enemyFloorY + wallHeight / 2,
    -(angle.cornerWallZ - 0.1),
    wallMat
  );

  // === BACKDROP WALL (Clean neutral contrast behind enemy silhouette!) ===
  const backdropZ = -(angle.enemyPathZ + 6.5);
  addBox(36, wallHeight + 2.8, 1.2, 0, angle.enemyFloorY + (wallHeight + 2.8) / 2, backdropZ, backWallMat);

  // Overhead arch / lintel for indoor/courtyard depth on non-Breeze maps
  if (angle.theme.style !== 'coastal') {
    const lintelHeight = 1.4;
    const lintelY = angle.enemyFloorY + wallHeight + 0.1;
    addBox(16, lintelHeight, wallDepth + 0.2, 0, lintelY, occCenterZ, trimMat);
  }

  // === CORRIDOR SIDE WALLS (Connect player area toward the choke for authentic perspective!) ===
  const corridorLen = Math.max(8, angle.cornerWallZ - 2.0);
  const corridorMidZ = -(corridorLen / 2 + 1.0);
  const leftCorridorX = angle.rangeCategory === 'far' && angle.id === 'haven-c-long' ? -3.6 : -7.5;
  const rightCorridorX = angle.rangeCategory === 'far' && angle.id === 'haven-c-long' ? 4.4 : 7.5;

  addBox(1.2, 6.2, corridorLen, leftCorridorX, baseY + 3.1, corridorMidZ, wallMat);
  addBox(1.2, 6.2, corridorLen, rightCorridorX, baseY + 3.1, corridorMidZ, wallMat);

  // === VALORANT PROPS (Radianite crates, wooden boxes, architectural pillars — placed cleanly out of sightline!) ===
  const crateSize = 1.38;
  // Radianite crate near the far open side or mid-foreground for authentic Valorant scale reference
  const bgCrateX = grazeX + angle.peekDir * (angle.maxWideDistance + 0.65);
  addBox(
    crateSize,
    crateSize,
    crateSize,
    bgCrateX,
    angle.enemyFloorY + crateSize / 2,
    -(angle.enemyPathZ + 2.6),
    radianiteMat
  );

  // Stacked second crate on wider maps
  if (angle.distanceMeters >= 16) {
    addBox(
      crateSize * 0.85,
      crateSize * 0.85,
      crateSize * 0.85,
      bgCrateX + angle.peekDir * 0.9,
      angle.enemyFloorY + crateSize * 0.425,
      -(angle.enemyPathZ + 3.9),
      angle.theme.style === 'sandstone' ? woodMat : radianiteMat
    );
  }

  // Near-player cover box to ground the player's hold spot
  const nearBoxX = -angle.peekDir * (angle.id === 'haven-c-long' ? 2.5 : 3.2);
  if (angle.playerFloorY <= angle.enemyFloorY + 0.1) {
    addBox(
      1.3,
      1.3,
      1.3,
      nearBoxX,
      angle.playerFloorY + 0.65,
      -Math.min(4.8, angle.distanceMeters * 0.35),
      radianiteMat
    );
  }

  // Decorative architectural beams on Haven / Ascent / Bind
  if (angle.id === 'haven-c-long' || angle.id === 'bind-hookah') {
    const beamCount = angle.id === 'haven-c-long' ? 4 : 2;
    for (let i = 1; i <= beamCount; i++) {
      const bz = -(angle.cornerWallZ * (i / (beamCount + 1)));
      addBox(9.2, 0.32, 0.35, 0.4, baseY + 4.9, bz, trimMat);
    }
  }

  // Initial look target: aimed slightly off the corner at exact enemy standing head height!
  // Gives the player a natural starting crosshair placement they can fine-tune during HOLD.
  const initialLookTarget = new THREE.Vector3(
    grazeX + angle.peekDir * 0.42,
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
    initialLookTarget,
    getEnemyWorldPos,
  };
}
