import * as THREE from "three";
import {
  ACCENT_TOKENS,
  type AccentKey,
  MONOCHROME_TOKENS,
  type MonochromeKey,
  addArchitecturalEdges,
  createClayMaterial,
} from "./engine-a.ts";

/* -------------------------------------------------------------------------- */
/*  1. Procedural PBR Micro-Textures (Pure DataTexture, 0 KB assets, Node-OK) */
/* -------------------------------------------------------------------------- */

export type SurfaceFinish =
  | "carbon"
  | "brushed"
  | "hexMesh"
  | "panelSeams"
  | "tread"
  | "woodGrain"
  | "lacquer"
  | "felt"
  | "castBronze";

interface SurfaceTexturePair {
  bumpMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
}

interface RawSurfaceBufferPair {
  bump: Uint8Array;
  rough: Uint8Array;
  size: number;
}

const rawBufferCache = new Map<SurfaceFinish, RawSurfaceBufferPair>();
const textureCache = new Map<string, SurfaceTexturePair>();

function createByteTexture(
  data: Uint8Array,
  size: number,
  repeatX: number,
  repeatY: number,
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function getOrSynthesizeRawBuffers(finish: SurfaceFinish): RawSurfaceBufferPair {
  const existing = rawBufferCache.get(finish);
  if (existing) return existing;

  const size = 128;
  const bump = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);

  const writePx = (
    idx: number,
    bVal: number,
    rVal: number,
  ): void => {
    const b = Math.max(0, Math.min(255, Math.round(bVal)));
    const r = Math.max(0, Math.min(255, Math.round(rVal)));
    const o = idx * 4;
    bump[o] = b;
    bump[o + 1] = b;
    bump[o + 2] = b;
    bump[o + 3] = 255;
    rough[o] = r;
    rough[o + 1] = r;
    rough[o + 2] = r;
    rough[o + 3] = 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const u = x / size;
      const v = y / size;

      if (finish === "carbon") {
        // 2x2 diagonal carbon-fiber twill weave
        const cell = 16;
        const cx = Math.floor(x / (cell / 2));
        const cy = Math.floor(y / (cell / 2));
        const fx = (x % (cell / 2)) / (cell / 2);
        const fy = (y % (cell / 2)) / (cell / 2);
        const phase = (cx + cy) % 4;
        const isWarp = phase < 2;
        const crown = isWarp
          ? Math.sin(fx * Math.PI) * (0.78 + 0.22 * Math.sin(fy * Math.PI))
          : Math.sin(fy * Math.PI) * (0.78 + 0.22 * Math.sin(fx * Math.PI));
        const bVal = 70 + crown * 175;
        // Warp and weft catch studio softboxes at opposite angles
        const rVal = isWarp ? 82 + (1 - crown) * 58 : 138 + (1 - crown) * 52;
        writePx(idx, bVal, rVal);
      } else if (finish === "brushed") {
        // Fine directional CNC / brushed satin metal streaks along U
        const rowHash =
          Math.sin(y * 12.9898 + 4.1414) * 43758.5453;
        const rowNoise = rowHash - Math.floor(rowHash);
        const fineWave =
          0.5 + 0.5 * Math.sin(u * Math.PI * 6 + rowNoise * 6.28318);
        const streak = 0.65 * rowNoise + 0.35 * fineWave;
        writePx(idx, 108 + streak * 44, 96 + (1 - streak) * 62);
      } else if (finish === "hexMesh") {
        // Perforated hexagonal intake / acoustic mesh
        const cols = 8;
        const rows = 8;
        const gx = u * cols;
        const gy = v * rows;
        const row = Math.floor(gy);
        const lx = ((gx + (row % 2 ? 0.5 : 0)) % 1) - 0.5;
        const ly = (gy % 1) - 0.5;
        const dist = Math.max(Math.abs(lx) * 1.12, Math.abs(ly) * 0.96 + Math.abs(lx) * 0.54);
        const hole = dist < 0.34 ? 0 : Math.min(1, (dist - 0.34) / 0.1);
        writePx(idx, 36 + hole * 204, 215 - hole * 110);
      } else if (finish === "panelSeams") {
        // Recessed precision automotive / aerospace panel gap lines
        const seamU = Math.min(u, 1 - u);
        const seamV = Math.min(v, 1 - v);
        const d = Math.min(seamU, seamV);
        const groove = d < 0.018 ? d / 0.018 : 1;
        // Subtle fastener dots near corners
        const cornerD = Math.hypot(
          Math.min(Math.abs(u - 0.06), Math.abs(u - 0.94)),
          Math.min(Math.abs(v - 0.06), Math.abs(v - 0.94)),
        );
        const rivet = cornerD < 0.018 ? 0.55 : 1;
        const h = groove * rivet;
        writePx(idx, 40 + h * 195, 195 - h * 75);
      } else if (finish === "woodGrain") {
        // Quartersawn Sitka spruce / fine satin walnut grain along U
        const ring = Math.sin((v * 26 + 0.14 * Math.sin(u * Math.PI * 4)) * Math.PI);
        const fineFiber = Math.sin(v * 112 + u * 6.28318) * 0.25;
        const grain = 0.5 + 0.36 * ring + 0.14 * fineFiber;
        writePx(idx, 92 + grain * 105, 132 + (1 - grain) * 66);
      } else if (finish === "lacquer") {
        // Mirror-polished piano lacquer with whisper-subtle micro-sheen
        const micro = 0.5 + 0.5 * Math.sin(u * 24 + v * 18);
        writePx(idx, 126 + micro * 4, 24 + micro * 10);
      } else if (finish === "felt") {
        // Dense compressed Merino wool hammer felt / acoustic damper cloth
        const h1 = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const n1 = h1 - Math.floor(h1);
        const h2 = Math.sin((x + 31) * 39.346 + (y + 17) * 11.135) * 24634.6345;
        const n2 = h2 - Math.floor(h2);
        const tuft = 0.6 * n1 + 0.4 * n2;
        writePx(idx, 64 + tuft * 156, 224 + (1 - tuft) * 28);
      } else if (finish === "castBronze") {
        // Sand-cast Steinway bronze/iron harp plate micro-stipple
        const h1 = Math.sin(x * 19.19 + y * 47.73) * 43758.5453;
        const grit = h1 - Math.floor(h1);
        const dimple = 0.5 + 0.5 * Math.sin(u * 38) * Math.cos(v * 38);
        const val = 0.7 * grit + 0.3 * dimple;
        writePx(idx, 96 + val * 96, 86 + (1 - val) * 62);
      } else {
        // Performance semi-slick tire tread: 3 circumferential rain channels + angled sipes
        const ch1 = Math.abs(u - 0.28) < 0.042;
        const ch2 = Math.abs(u - 0.5) < 0.036;
        const ch3 = Math.abs(u - 0.72) < 0.042;
        const diag = ((v * 10 + (u < 0.5 ? u : 1 - u) * 2.2) % 1);
        const sipe = diag < 0.14 && u > 0.08 && u < 0.92;
        const isGroove = ch1 || ch2 || ch3 || sipe;
        writePx(idx, isGroove ? 38 : 222, isGroove ? 235 : 178);
      }
    }
  }

  const pair: RawSurfaceBufferPair = { bump, rough, size };
  rawBufferCache.set(finish, pair);
  return pair;
}

/**
 * Deterministically synthesize tileable bump & roughness DataTextures for
 * industrial CAD materials (carbon twill, brushed aluminum, hex mesh, panel
 * seams, performance tire tread). Shares 1 zero-copy pixel buffer per finish
 * across all repeat combinations (zero duplicate pixel math).
 */
export function getSurfaceTextures(
  finish: SurfaceFinish,
  repeatX = 4,
  repeatY = 4,
): SurfaceTexturePair {
  const key = `${finish}:${repeatX.toFixed(2)}:${repeatY.toFixed(2)}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const raw = getOrSynthesizeRawBuffers(finish);
  const pair: SurfaceTexturePair = {
    bumpMap: createByteTexture(raw.bump, raw.size, repeatX, repeatY),
    roughnessMap: createByteTexture(raw.rough, raw.size, repeatX, repeatY),
  };
  textureCache.set(key, pair);
  return pair;
}

export interface SurfaceMaterialOptions {
  finish?: SurfaceFinish;
  repeat?: [number, number];
  bumpScale?: number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  side?: THREE.Side;
  glass?: boolean;
  tintHex?: number;
  opacity?: number;
  /** Keep natural material color untouched during focus[] tinting (e.g., rubber tires, calipers, LEDs). */
  lockColor?: boolean;
  /** Visual honesty flag: renders part as translucent frosted conceptual reconstruction. */
  inferred?: boolean;
}

/**
 * Create a physically enhanced Engine A material (satin clay, clearcoat
 * composite bodywork, carbon twill, brushed metal, or physical tinted glass)
 * that stays 100% compatible with stage.registerPart() focus/dim/theme transitions.
 */
export function createSurfaceMaterial(
  tone: MonochromeKey = "clayLight",
  opts: SurfaceMaterialOptions = {},
): THREE.MeshStandardMaterial {
  const isGlass = Boolean(opts.glass);
  const isInferred = Boolean(opts.inferred);
  const usePhysical = isGlass || (opts.clearcoat ?? 0) > 0;
  const hex = opts.tintHex ?? MONOCHROME_TOKENS[tone];

  const isGraphite = tone === "graphite";
  const baseRough =
    opts.roughness ?? (isGlass ? 0.08 : isGraphite ? 0.48 : 0.62);
  const roughness = isInferred ? Math.max(baseRough, 0.58) : baseRough;
  const metalness =
    opts.metalness ?? (isGlass || isInferred ? 0.05 : isGraphite ? 0.24 : 0.1);

  let bumpMap: THREE.DataTexture | null = null;
  let roughnessMap: THREE.DataTexture | null = null;
  if (opts.finish) {
    const [rx, ry] = opts.repeat ?? [4, 4];
    const pair = getSurfaceTextures(opts.finish, rx, ry);
    bumpMap = pair.bumpMap;
    roughnessMap = pair.roughnessMap;
  }

  const baseOpacity = isInferred
    ? (opts.opacity ?? 0.5)
    : isGlass
      ? (opts.opacity ?? 0.34)
      : (opts.opacity ?? 1);
  const baseTransparent = isGlass || isInferred || baseOpacity < 0.995;

  const common: THREE.MeshStandardMaterialParameters = {
    color: hex,
    roughness,
    metalness,
    bumpMap,
    bumpScale: opts.bumpScale ?? (opts.finish === "tread" ? 0.018 : 0.008),
    roughnessMap,
    side: opts.side ?? THREE.FrontSide,
    transparent: baseTransparent,
    opacity: baseOpacity,
    depthWrite: !isGlass && !isInferred,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  };

  const mat = usePhysical
    ? new THREE.MeshPhysicalMaterial({
        ...common,
        clearcoat: opts.clearcoat ?? (isGlass ? 1.0 : 0.0),
        clearcoatRoughness: opts.clearcoatRoughness ?? (isGlass ? 0.06 : 0.16),
        reflectivity: isGlass ? 0.92 : 0.72,
      })
    : new THREE.MeshStandardMaterial(common);

  mat.userData.baseColorHex = hex;
  mat.userData.baseOpacity = baseOpacity;
  mat.userData.baseTransparent = baseTransparent;
  mat.userData.tone = tone;
  if (isGlass) {
    mat.userData.isGlass = true;
  }
  if (isInferred) {
    mat.userData.isInferred = true;
  }
  if (opts.lockColor) {
    mat.userData.lockColor = true;
  }
  return mat;
}

/* -------------------------------------------------------------------------- */
/*  2. Custom Automotive / CAD Studio Softbox HDRI Environment                */
/* -------------------------------------------------------------------------- */

/**
 * Build a lightweight procedural studio softbox scene for PMREMGenerator.
 * Produces clean linear overhead highlight ribbons across curved car bodywork,
 * glass canopies, and machined metal with rich grounded under-contrast.
 */
export function createStudioSoftboxScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x282b32);

  // Overhead dark studio ceiling frame for strong softbox contrast
  const box = new THREE.Mesh(
    new THREE.BoxGeometry(24, 16, 24),
    new THREE.MeshBasicMaterial({
      color: 0x353942,
      side: THREE.BackSide,
    }),
  );
  envScene.add(box);

  // Neutral studio floor bounce (keeps undersides grounded without crushing black)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: 0x4b4f58 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -7.8;
  envScene.add(floor);

  const addSoftbox = (
    w: number,
    h: number,
    pos: [number, number, number],
    lookAt: [number, number, number],
    colorHex: number,
    intensity: number,
  ): void => {
    const c = new THREE.Color(colorHex).multiplyScalar(intensity);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }),
    );
    panel.position.set(...pos);
    panel.lookAt(...lookAt);
    envScene.add(panel);
  };

  // Primary overhead automotive linear light-strip (runs longitudinally along X)
  addSoftbox(14, 2.2, [0, 7.6, 1.8], [0, 0, 0], 0xfffaf2, 3.6);
  // Secondary offset overhead strip for double-curve hood & roofline definition
  addSoftbox(12, 1.4, [0, 7.4, -4.6], [0, 0, 0], 0xe8f0ff, 2.2);
  // Warm key softbox (front-right 3/4)
  addSoftbox(7.5, 5.0, [8.5, 4.2, 7.2], [0, 0, 0], 0xfff4e4, 2.4);
  // Cool architectural fill panel (left)
  addSoftbox(8.0, 4.8, [-9.2, 3.0, 5.2], [0, 0, 0], 0xdce8ff, 1.45);
  // Rear rim kicker strip (sculpts fastback tail & metallic edges)
  addSoftbox(11, 1.8, [-1.5, 4.8, -9.2], [0, 0, 0], 0xfff3e0, 2.1);

  return envScene;
}

/* -------------------------------------------------------------------------- */
/*  3. loftedShell — Multi-Station Smooth Compound CAD Shell + Cutaway        */
/* -------------------------------------------------------------------------- */

export interface LoftStation {
  /** Longitudinal coordinate along X. */
  x: number;
  /** Ordered cross-section points [y, z] (same count at every station). */
  points: Array<[number, number]>;
}

export interface LoftedShellOptions {
  stations: LoftStation[];
  /** Number of Catmull-Rom interpolation subdivisions per span (default 4). */
  subdivisions?: number;
  /** Whether cross-section loops wrap around (default false = open cutaway arc). */
  closed?: boolean;
  /** Wall thickness along inward normal (default 0.04; 0 = thin single-sided skin). */
  wallThickness?: number;
  /** Cap front and rear ends (default true). */
  capEnds?: boolean;
  tone?: MonochromeKey;
  finish?: SurfaceFinish;
  repeat?: [number, number];
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  glass?: boolean;
  tintHex?: number;
  opacity?: number;
  edgeThresholdDeg?: number;
  /** Optional custom material override. */
  material?: THREE.MeshStandardMaterial;
}

function catmullRom1D(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number,
): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

/**
 * Build a smooth, watertight, thick-walled multi-station lofted CAD surface
 * along X using Catmull-Rom longitudinal interpolation. Supports both closed
 * fuselages/monocoques and open cutaway shells with closed longitudinal edges.
 */
export function buildLoftedShellGeometry(
  opts: LoftedShellOptions,
): THREE.BufferGeometry {
  const raw = opts.stations;
  if (!raw || raw.length < 2) {
    throw new RangeError("loftedShell requires at least 2 stations");
  }
  const ringCount = raw[0]!.points.length;
  if (ringCount < 2) {
    throw new RangeError("loftedShell requires at least 2 points per station");
  }
  for (let i = 1; i < raw.length; i++) {
    if (raw[i]!.points.length !== ringCount) {
      throw new RangeError(
        `loftedShell station ${i} has ${raw[i]!.points.length} points; expected ${ringCount}`,
      );
    }
  }

  const closed = Boolean(opts.closed);
  const subs = Math.max(1, Math.round(opts.subdivisions ?? 4));
  const thickness = Math.max(0, opts.wallThickness ?? 0.04);
  const capEnds = opts.capEnds ?? true;

  // 1. Subdivide longitudinally via Catmull-Rom spline for glass-smooth flow
  const rings: Array<{ x: number; pts: Array<[number, number]> }> = [];
  const nRaw = raw.length;
  for (let i = 0; i < nRaw - 1; i++) {
    const s0 = raw[Math.max(0, i - 1)]!;
    const s1 = raw[i]!;
    const s2 = raw[i + 1]!;
    const s3 = raw[Math.min(nRaw - 1, i + 2)]!;
    const steps = i === nRaw - 2 ? subs : subs - 1;
    for (let k = 0; k <= steps; k++) {
      const t = k / subs;
      const x = s1.x + (s2.x - s1.x) * t;
      const pts: Array<[number, number]> = [];
      for (let j = 0; j < ringCount; j++) {
        const y = catmullRom1D(
          s0.points[j]![0],
          s1.points[j]![0],
          s2.points[j]![0],
          s3.points[j]![0],
          t,
        );
        const z = catmullRom1D(
          s0.points[j]![1],
          s1.points[j]![1],
          s2.points[j]![1],
          s3.points[j]![1],
          t,
        );
        pts.push([y, z]);
      }
      rings.push({ x, pts });
    }
  }

  const nRings = rings.length;
  const cols = closed ? ringCount + 1 : ringCount;
  const xMin = rings[0]!.x;
  const xSpan = Math.max(1e-4, rings[nRings - 1]!.x - xMin);

  // Compute approximate centroid per ring to guarantee outward-facing normals
  const outerPos: THREE.Vector3[][] = [];
  const outerNorm: THREE.Vector3[][] = [];
  for (let r = 0; r < nRings; r++) {
    const ring = rings[r]!;
    const row: THREE.Vector3[] = [];
    for (let c = 0; c < cols; c++) {
      const p = ring.pts[c % ringCount]!;
      row.push(new THREE.Vector3(ring.x, p[0], p[1]));
    }
    outerPos.push(row);
  }

  // Compute smooth surface normals via central differences
  for (let r = 0; r < nRings; r++) {
    const rowN: THREE.Vector3[] = [];
    const rPrev = Math.max(0, r - 1);
    const rNext = Math.min(nRings - 1, r + 1);
    for (let c = 0; c < cols; c++) {
      const cPrev = closed
        ? (c - 1 + ringCount) % ringCount
        : Math.max(0, c - 1);
      const cNext = closed
        ? (c + 1) % ringCount
        : Math.min(cols - 1, c + 1);
      const dU = outerPos[rNext]![c]!.clone().sub(outerPos[rPrev]![c]!);
      const dV = outerPos[r]![cNext]!.clone().sub(outerPos[r]![cPrev]!);
      const n = new THREE.Vector3().crossVectors(dV, dU);
      if (n.lengthSq() < 1e-10) n.set(0, 1, 0);
      else n.normalize();
      rowN.push(n);
    }
    outerNorm.push(rowN);
  }

  // Verify average normal points away from ring centroids; flip winding if inverted
  let outwardDot = 0;
  for (let r = 0; r < nRings; r++) {
    let cy = 0;
    let cz = 0;
    for (let c = 0; c < ringCount; c++) {
      cy += outerPos[r]![c]!.y;
      cz += outerPos[r]![c]!.z;
    }
    cy /= ringCount;
    cz /= ringCount;
    for (let c = 0; c < ringCount; c++) {
      const p = outerPos[r]![c]!;
      const n = outerNorm[r]![c]!;
      outwardDot += (p.y - cy) * n.y + (p.z - cz) * n.z;
    }
  }
  const flipOuter = outwardDot < 0;
  if (flipOuter) {
    for (let r = 0; r < nRings; r++) {
      for (let c = 0; c < cols; c++) {
        outerNorm[r]![c]!.negate();
      }
    }
  }

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushV = (v: THREE.Vector3, u: number, w: number): number => {
    const id = positions.length / 3;
    positions.push(v.x, v.y, v.z);
    uvs.push(u, w);
    return id;
  };

  const pushQuad = (
    a: number,
    b: number,
    c: number,
    d: number,
    flip = false,
  ): void => {
    if (flip) {
      indices.push(a, d, b, b, d, c);
    } else {
      indices.push(a, b, d, b, c, d);
    }
  };

  // Outer surface
  const outerGrid: number[][] = [];
  for (let r = 0; r < nRings; r++) {
    const u = (rings[r]!.x - xMin) / xSpan;
    const row: number[] = [];
    for (let c = 0; c < cols; c++) {
      const w = c / Math.max(1, cols - 1);
      row.push(pushV(outerPos[r]![c]!, u, w));
    }
    outerGrid.push(row);
  }
  for (let r = 0; r < nRings - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      pushQuad(
        outerGrid[r]![c]!,
        outerGrid[r + 1]![c]!,
        outerGrid[r + 1]![c + 1]!,
        outerGrid[r]![c + 1]!,
        !flipOuter,
      );
    }
  }

  // Thick inner shell + closed longitudinal rims + end caps
  if (thickness > 1e-4) {
    const innerPos: THREE.Vector3[][] = [];
    const innerGrid: number[][] = [];
    for (let r = 0; r < nRings; r++) {
      const u = (rings[r]!.x - xMin) / xSpan;
      const pRow: THREE.Vector3[] = [];
      const iRow: number[] = [];
      for (let c = 0; c < cols; c++) {
        const p = outerPos[r]![c]!
          .clone()
          .addScaledVector(outerNorm[r]![c]!, -thickness);
        pRow.push(p);
        iRow.push(pushV(p, u, c / Math.max(1, cols - 1)));
      }
      innerPos.push(pRow);
      innerGrid.push(iRow);
    }

    // Inner wall (opposite winding)
    for (let r = 0; r < nRings - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        pushQuad(
          innerGrid[r]![c]!,
          innerGrid[r + 1]![c]!,
          innerGrid[r + 1]![c + 1]!,
          innerGrid[r]![c + 1]!,
          flipOuter,
        );
      }
    }

    // Close longitudinal cutaway rims when open (c = 0 and c = cols - 1)
    if (!closed) {
      for (const edgeCol of [0, cols - 1]) {
        const isFirst = edgeCol === 0;
        const rimOut: number[] = [];
        const rimIn: number[] = [];
        for (let r = 0; r < nRings; r++) {
          const u = (rings[r]!.x - xMin) / xSpan;
          rimOut.push(pushV(outerPos[r]![edgeCol]!, u, 0));
          rimIn.push(pushV(innerPos[r]![edgeCol]!, u, 1));
        }
        for (let r = 0; r < nRings - 1; r++) {
          pushQuad(
            rimOut[r]!,
            rimOut[r + 1]!,
            rimIn[r + 1]!,
            rimIn[r]!,
            isFirst ? flipOuter : !flipOuter,
          );
        }
      }
    }

    // Close front & rear annular end rims
    if (capEnds) {
      for (const endIdx of [0, nRings - 1]) {
        const isStart = endIdx === 0;
        const capOut: number[] = [];
        const capIn: number[] = [];
        for (let c = 0; c < cols; c++) {
          const w = c / Math.max(1, cols - 1);
          capOut.push(pushV(outerPos[endIdx]![c]!, 0, w));
          capIn.push(pushV(innerPos[endIdx]![c]!, 1, w));
        }
        for (let c = 0; c < cols - 1; c++) {
          pushQuad(
            capOut[c]!,
            capOut[c + 1]!,
            capIn[c + 1]!,
            capIn[c]!,
            isStart ? !flipOuter : flipOuter,
          );
        }
      }
    }
  } else if (capEnds && closed) {
    // Solid end-cap fans for closed zero-thickness bodies (e.g., canopies/pods)
    for (const endIdx of [0, nRings - 1]) {
      const isStart = endIdx === 0;
      let cy = 0;
      let cz = 0;
      for (let c = 0; c < ringCount; c++) {
        cy += outerPos[endIdx]![c]!.y;
        cz += outerPos[endIdx]![c]!.z;
      }
      const centerIdx = pushV(
        new THREE.Vector3(rings[endIdx]!.x, cy / ringCount, cz / ringCount),
        0.5,
        0.5,
      );
      const ringVerts: number[] = [];
      for (let c = 0; c < cols; c++) {
        ringVerts.push(pushV(outerPos[endIdx]![c]!, 0, c / ringCount));
      }
      for (let c = 0; c < ringCount; c++) {
        if (isStart ? !flipOuter : flipOuter) {
          indices.push(centerIdx, ringVerts[c + 1]!, ringVerts[c]!);
        } else {
          indices.push(centerIdx, ringVerts[c]!, ringVerts[c + 1]!);
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Create a smooth multi-station lofted 3D CAD shell mesh with optional
 * clearcoat/carbon/glass finish and crisp architectural crease lines.
 */
export function loftedShell(opts: LoftedShellOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = "lofted_shell";

  const geo = buildLoftedShellGeometry(opts);
  const mat =
    opts.material ??
    createSurfaceMaterial(opts.tone ?? "clayLight", {
      finish: opts.finish,
      repeat: opts.repeat,
      roughness: opts.roughness,
      metalness: opts.metalness,
      clearcoat: opts.clearcoat,
      clearcoatRoughness: opts.clearcoatRoughness,
      glass: opts.glass,
      tintHex: opts.tintHex,
      opacity: opts.opacity,
      side: (opts.wallThickness ?? 0.04) <= 1e-4 ? THREE.DoubleSide : THREE.FrontSide,
    });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = !opts.glass;
  mesh.receiveShadow = !opts.glass;
  addArchitecturalEdges(mesh, opts.edgeThresholdDeg ?? 22);
  group.add(mesh);
  return group;
}

/* -------------------------------------------------------------------------- */
/*  4. airfoilWing — Analytical NACA 4-Digit Swept/Tapered Wing or Spoiler    */
/* -------------------------------------------------------------------------- */

export interface AirfoilWingOptions {
  /** Span along Z (from z = 0 to z = span, or symmetric if centered: true). */
  span: number;
  rootChord: number;
  tipChord?: number;
  /** NACA 4-digit code (e.g. "2412" cambered wing, "0012" symmetric fin). */
  naca?: string;
  /** Sweep back along +X at tip (default 0). */
  sweep?: number;
  /** Dihedral rise along +Y at tip (default 0). */
  dihedral?: number;
  /** Tip geometric washout twist in degrees (default 0). */
  twistDeg?: number;
  /** Center span across [-span/2, +span/2] (default true). */
  centered?: boolean;
  /** Chordwise resolution per surface (default 14). */
  chordSegments?: number;
  tone?: MonochromeKey;
  finish?: SurfaceFinish;
  clearcoat?: number;
  roughness?: number;
  metalness?: number;
  edgeThresholdDeg?: number;
}

function sampleNaca4(naca: string, samplesPerSide: number): Array<[number, number]> {
  const clean = /^\d{4}$/.test(naca) ? naca : "2412";
  const m = Number(clean[0]) / 100;
  const p = Number(clean[1]) / 10;
  const t = Number(clean.slice(2)) / 100;

  const upper: Array<[number, number]> = [];
  const lower: Array<[number, number]> = [];

  for (let i = 0; i <= samplesPerSide; i++) {
    // Cosine spacing concentrates detail at the curved leading edge
    const beta = (i / samplesPerSide) * Math.PI;
    const xc = 0.5 * (1 - Math.cos(beta));
    const yt =
      5 *
      t *
      (0.2969 * Math.sqrt(xc) -
        0.126 * xc -
        0.3516 * xc * xc +
        0.2843 * xc * xc * xc -
        0.1036 * xc * xc * xc * xc);

    let yc = 0;
    let dyc = 0;
    if (m > 0 && p > 0) {
      if (xc < p) {
        yc = (m / (p * p)) * (2 * p * xc - xc * xc);
        dyc = ((2 * m) / (p * p)) * (p - xc);
      } else {
        yc = (m / ((1 - p) * (1 - p))) * (1 - 2 * p + 2 * p * xc - xc * xc);
        dyc = ((2 * m) / ((1 - p) * (1 - p))) * (p - xc);
      }
    }
    const theta = Math.atan(dyc);
    upper.push([xc - yt * Math.sin(theta), yc + yt * Math.cos(theta)]);
    lower.push([xc + yt * Math.sin(theta), yc - yt * Math.cos(theta)]);
  }

  // Closed CCW perimeter: trailing -> upper -> leading -> lower -> trailing
  const loop: Array<[number, number]> = [];
  for (let i = samplesPerSide; i >= 0; i--) loop.push(upper[i]!);
  for (let i = 1; i < samplesPerSide; i++) loop.push(lower[i]!);
  return loop;
}

/**
 * Create a solid analytical NACA 4-digit swept, tapered, twisted wing, fin,
 * canard, or active rear spoiler oriented with chord along +X and span along Z.
 */
export function airfoilWing(opts: AirfoilWingOptions): THREE.Group {
  const span = Math.max(0.05, opts.span);
  const rootC = Math.max(0.04, opts.rootChord);
  const tipC = Math.max(0.02, opts.tipChord ?? rootC);
  const sweep = opts.sweep ?? 0;
  const dihedral = opts.dihedral ?? 0;
  const twistRad = ((opts.twistDeg ?? 0) * Math.PI) / 180;
  const centered = opts.centered ?? true;
  const segs = Math.max(6, Math.round(opts.chordSegments ?? 12));
  const unitAirfoil = sampleNaca4(opts.naca ?? "2412", segs);

  const zStart = centered ? -span * 0.5 : 0;
  const zEnd = centered ? span * 0.5 : span;
  const zStops = centered ? [zStart, 0, zEnd] : [zStart, zEnd];

  // Build loft along Z by temporarily lofting along X then rotating -90 deg Y
  const stations: LoftStation[] = zStops.map((zVal) => {
    const frac = centered ? Math.abs(zVal) / (span * 0.5) : zVal / span;
    const chord = rootC + (tipC - rootC) * frac;
    const dx = sweep * frac;
    const dy = dihedral * frac;
    const tw = twistRad * frac;
    const ct = Math.cos(tw);
    const st = Math.sin(tw);
    const pts: Array<[number, number]> = unitAirfoil.map(([ux, uy]) => {
      const cx = (ux - 0.25) * chord;
      const cy = uy * chord;
      const rx = cx * ct + cy * st + dx;
      const ry = -cx * st + cy * ct + dy;
      return [ry, -rx];
    });
    return { x: zVal, points: pts };
  });

  const group = new THREE.Group();
  group.name = "airfoil_wing";

  const geo = buildLoftedShellGeometry({
    stations,
    subdivisions: 2,
    closed: true,
    wallThickness: 0,
    capEnds: true,
  });
  geo.rotateY(Math.PI / 2);

  const mat = createSurfaceMaterial(opts.tone ?? "clayLight", {
    finish: opts.finish,
    clearcoat: opts.clearcoat,
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.18,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addArchitecturalEdges(mesh, opts.edgeThresholdDeg ?? 24);
  group.add(mesh);
  return group;
}

/* -------------------------------------------------------------------------- */
/*  5. InstancedMesh High-Density Detail Helpers (1 Draw Call Each!)          */
/* -------------------------------------------------------------------------- */

export interface FastenerRingOptions {
  radius: number;
  count?: number;
  boltRadius?: number;
  boltHeight?: number;
  axis?: "x" | "y" | "z";
  tone?: MonochromeKey;
}

/**
 * Render N hex-head fasteners arranged in a bolt circle in a SINGLE GPU draw call.
 */
export function fastenerRing(opts: FastenerRingOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = "fastener_ring";
  const count = Math.max(3, Math.round(opts.count ?? 8));
  const rBolt = Math.max(0.004, opts.boltRadius ?? 0.014);
  const hBolt = Math.max(0.004, opts.boltHeight ?? 0.016);

  const hexGeo = new THREE.CylinderGeometry(rBolt, rBolt, hBolt, 6);
  const mat = createClayMaterial(opts.tone ?? "graphite", {
    roughness: 0.36,
    metalness: 0.58,
  });
  const inst = new THREE.InstancedMesh(hexGeo, mat, count);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const ca = Math.cos(a) * opts.radius;
    const sa = Math.sin(a) * opts.radius;
    dummy.rotation.set(0, 0, 0);
    if (opts.axis === "x") {
      dummy.position.set(0, ca, sa);
      dummy.rotation.z = Math.PI / 2;
    } else if (opts.axis === "y") {
      dummy.position.set(ca, 0, sa);
    } else {
      dummy.position.set(ca, sa, 0);
      dummy.rotation.x = Math.PI / 2;
    }
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  group.add(inst);
  return group;
}

export interface FinArrayOptions {
  count: number;
  spacing: number;
  w: number;
  h: number;
  d: number;
  axis?: "x" | "y" | "z";
  tiltRad?: number;
  tone?: MonochromeKey;
  finish?: SurfaceFinish;
}

/**
 * Render an array of N cooling fins, louver blades, or diffuser strakes in a
 * SINGLE GPU draw call via InstancedMesh.
 */
export function finArray(opts: FinArrayOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = "fin_array";
  const count = Math.max(2, Math.round(opts.count));
  const geo = new THREE.BoxGeometry(opts.w, opts.h, opts.d);
  const mat = createSurfaceMaterial(opts.tone ?? "graphite", {
    finish: opts.finish,
    roughness: 0.44,
    metalness: 0.36,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const half = ((count - 1) * opts.spacing) / 2;
  const tilt = opts.tiltRad ?? 0;

  for (let i = 0; i < count; i++) {
    const offset = i * opts.spacing - half;
    dummy.position.set(
      opts.axis === "x" || !opts.axis ? offset : 0,
      opts.axis === "y" ? offset : 0,
      opts.axis === "z" ? offset : 0,
    );
    dummy.rotation.set(0, 0, tilt);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  group.add(inst);
  return group;
}

/* -------------------------------------------------------------------------- */
/*  6. forgedWheel — Supercar Sculpted Tire + Y-Spoke Rim + Drilled Rotor     */
/* -------------------------------------------------------------------------- */

export interface ForgedWheelOptions {
  radius?: number;
  width?: number;
  spokes?: number;
  /** Outward face direction along Z (+1 for right/front-facing, -1 for far side). */
  faceSign?: 1 | -1;
  caliperAngleRad?: number;
  caliperAccent?: AccentKey;
}

export interface ForgedWheelHandle {
  group: THREE.Group;
  spinGroup: THREE.Group;
}

/**
 * High-craft automotive supercar wheel assembly:
 * - Lathe-profiled sculpted tire with rounded shoulders + procedural tread
 * - Deep-dish forged rim with split Y-spokes + instanced center lug bolts
 * - Cross-drilled ventilated ceramic brake rotor
 * - Stationary 6-piston monoblock brake caliper (stays fixed while spinGroup turns!)
 */
export function forgedWheel(opts: ForgedWheelOptions = {}): ForgedWheelHandle {
  const R = opts.radius ?? 0.38;
  const W = opts.width ?? 0.28;
  const halfW = W * 0.5;
  const rimR = R * 0.72;
  const face = opts.faceSign ?? 1;
  const spokes = Math.max(5, Math.round(opts.spokes ?? 5));

  const group = new THREE.Group();
  group.name = "forged_wheel";
  const spinGroup = new THREE.Group();
  spinGroup.name = "forged_wheel_spin";
  group.add(spinGroup);

  // 1. Sculpted rounded-shoulder performance tire (Lathe around Y, rotated to Z)
  const tireProfile = [
    new THREE.Vector2(rimR * 0.96, -halfW * 0.84),
    new THREE.Vector2(rimR + (R - rimR) * 0.35, -halfW * 0.99),
    new THREE.Vector2(R * 0.955, -halfW * 0.96),
    new THREE.Vector2(R, -halfW * 0.78),
    new THREE.Vector2(R, halfW * 0.78),
    new THREE.Vector2(R * 0.955, halfW * 0.96),
    new THREE.Vector2(rimR + (R - rimR) * 0.35, halfW * 0.99),
    new THREE.Vector2(rimR * 0.96, halfW * 0.84),
    new THREE.Vector2(rimR * 0.92, halfW * 0.76),
    new THREE.Vector2(rimR * 0.92, -halfW * 0.76),
    new THREE.Vector2(rimR * 0.96, -halfW * 0.84),
  ];
  const tireGeo = new THREE.LatheGeometry(tireProfile, 40);
  tireGeo.rotateX(Math.PI / 2);
  const tireMat = createSurfaceMaterial("graphite", {
    finish: "tread",
    repeat: [2, 10],
    bumpScale: 0.014,
    roughness: 0.76,
    metalness: 0.08,
    tintHex: 0x2e3138,
    lockColor: true,
  });
  const tireMesh = new THREE.Mesh(tireGeo, tireMat);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  addArchitecturalEdges(tireMesh, 36, { opacity: 0.24 });
  spinGroup.add(tireMesh);

  // 2. Deep-dish forged metallic barrel + stepped rim lip
  const barrelProfile = [
    new THREE.Vector2(rimR * 0.95, -halfW * 0.8),
    new THREE.Vector2(rimR * 0.95, halfW * 0.8),
    new THREE.Vector2(rimR * 0.86, halfW * 0.82),
    new THREE.Vector2(rimR * 0.84, halfW * 0.54),
    new THREE.Vector2(rimR * 0.84, -halfW * 0.76),
    new THREE.Vector2(rimR * 0.95, -halfW * 0.8),
  ];
  const barrelGeo = new THREE.LatheGeometry(barrelProfile, 36);
  barrelGeo.rotateX(Math.PI / 2);
  const alloyMat = createSurfaceMaterial("clayLight", {
    finish: "brushed",
    repeat: [3, 3],
    roughness: 0.28,
    metalness: 0.64,
    clearcoat: 0.35,
  });
  const barrelMesh = new THREE.Mesh(barrelGeo, alloyMat);
  barrelMesh.castShadow = true;
  barrelMesh.receiveShadow = true;
  addArchitecturalEdges(barrelMesh, 26, { opacity: 0.34 });
  spinGroup.add(barrelMesh);

  // 3. Sculpted concave split Y-spokes (5 pairs = 10 razor-sharp forged spokes)
  const spokeLen = rimR * 0.72;
  const spokeGeo = new THREE.BoxGeometry(spokeLen, R * 0.056, W * 0.09);
  const spokeInst = new THREE.InstancedMesh(spokeGeo, alloyMat, spokes * 2);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < spokes; i++) {
    const baseAngle = (i / spokes) * Math.PI * 2;
    for (let s = 0; s < 2; s++) {
      const sign = s === 0 ? -1 : 1;
      const a = baseAngle + sign * 0.16;
      const midR = rimR * 0.46;
      dummy.position.set(
        Math.cos(a) * midR,
        Math.sin(a) * midR,
        face * halfW * 0.44,
      );
      dummy.rotation.set(0, 0, baseAngle + sign * 0.24);
      dummy.updateMatrix();
      spokeInst.setMatrixAt(i * 2 + s, dummy.matrix);
    }
  }
  spokeInst.instanceMatrix.needsUpdate = true;
  spokeInst.castShadow = true;
  spinGroup.add(spokeInst);

  // 4. Center hub cap + 5 forged lug bolts
  const hubGeo = new THREE.CylinderGeometry(rimR * 0.24, rimR * 0.28, W * 0.44, 24);
  hubGeo.rotateX(Math.PI / 2);
  const hubMesh = new THREE.Mesh(
    hubGeo,
    createClayMaterial("graphite", { roughness: 0.36, metalness: 0.56 }),
  );
  hubMesh.position.z = face * halfW * 0.26;
  addArchitecturalEdges(hubMesh, 28);
  spinGroup.add(hubMesh);

  const lugs = fastenerRing({
    radius: rimR * 0.155,
    count: 5,
    boltRadius: R * 0.024,
    boltHeight: W * 0.14,
    axis: "z",
    tone: "clayLight",
  });
  lugs.position.z = face * halfW * 0.48;
  spinGroup.add(lugs);

  // 5. Cross-drilled carbon-ceramic brake rotor
  const rotorR = rimR * 0.78;
  const rotorGeo = new THREE.CylinderGeometry(rotorR, rotorR, W * 0.1, 32);
  rotorGeo.rotateX(Math.PI / 2);
  const rotorMat = createSurfaceMaterial("clayDark", {
    finish: "brushed",
    repeat: [4, 4],
    roughness: 0.34,
    metalness: 0.72,
    tintHex: 0xa4a8b0,
  });
  const rotorMesh = new THREE.Mesh(rotorGeo, rotorMat);
  rotorMesh.position.z = face * halfW * 0.04;
  addArchitecturalEdges(rotorMesh, 28, { opacity: 0.35 });
  spinGroup.add(rotorMesh);

  // Instanced radial brake cooling drill holes (1 draw call)
  const holeCount = 24;
  const holeGeo = new THREE.CylinderGeometry(R * 0.013, R * 0.013, W * 0.115, 6);
  holeGeo.rotateX(Math.PI / 2);
  const holeInst = new THREE.InstancedMesh(
    holeGeo,
    createClayMaterial("graphite", { roughness: 0.85, metalness: 0.1 }),
    holeCount,
  );
  for (let i = 0; i < holeCount; i++) {
    const a = (i / holeCount) * Math.PI * 2;
    const hr = rotorR * (i % 2 === 0 ? 0.68 : 0.84);
    dummy.position.set(Math.cos(a) * hr, Math.sin(a) * hr, face * halfW * 0.04);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    holeInst.setMatrixAt(i, dummy.matrix);
  }
  holeInst.instanceMatrix.needsUpdate = true;
  spinGroup.add(holeInst);

  // 6. Stationary 6-piston monoblock brake caliper (attached to group, NOT spinGroup)
  const calAngle = opts.caliperAngleRad ?? Math.PI * 0.82;
  const calR = rotorR * 0.82;
  const calGeo = new THREE.BoxGeometry(R * 0.19, R * 0.36, W * 0.24);
  const calMat = createSurfaceMaterial("graphite", {
    roughness: 0.3,
    metalness: 0.4,
    clearcoat: 0.65,
    tintHex: opts.caliperAccent ? ACCENT_TOKENS[opts.caliperAccent] : 0xb83227,
    lockColor: true,
  });
  const caliper = new THREE.Mesh(calGeo, calMat);
  caliper.position.set(
    Math.cos(calAngle) * calR,
    Math.sin(calAngle) * calR,
    face * halfW * 0.06,
  );
  caliper.rotation.z = calAngle;
  addArchitecturalEdges(caliper, 22);
  group.add(caliper);

  return { group, spinGroup };
}

/* -------------------------------------------------------------------------- */
/*  7. strut & strutBatch — Single-Call Structural Linkages / Suspension Arms */
/* -------------------------------------------------------------------------- */

export interface StrutOptions {
  from: [number, number, number];
  to: [number, number, number];
  r?: number;
  tone?: MonochromeKey;
  finish?: SurfaceFinish;
  segments?: number;
}

/**
 * Create a single cylindrical structural rod / linkage / brace connecting `from` to `to`.
 */
export function strut(opts: StrutOptions): THREE.Mesh {
  const v0 = new THREE.Vector3(...opts.from);
  const v1 = new THREE.Vector3(...opts.to);
  const dir = v1.clone().sub(v0);
  const len = Math.max(1e-3, dir.length());
  const geo = new THREE.CylinderGeometry(
    opts.r ?? 0.03,
    opts.r ?? 0.03,
    len,
    Math.max(6, opts.segments ?? 10),
  );
  const mat = createSurfaceMaterial(opts.tone ?? "clayMid", {
    finish: opts.finish ?? "brushed",
    roughness: 0.42,
    metalness: 0.46,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "strut";
  mesh.position.copy(v0).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addArchitecturalEdges(mesh, 26);
  return mesh;
}

export interface StrutSegment {
  from: [number, number, number];
  to: [number, number, number];
  r?: number;
}

export interface StrutBatchOptions {
  segments: StrutSegment[];
  r?: number;
  tone?: MonochromeKey;
  finish?: SurfaceFinish;
  radialSegments?: number;
}

/**
 * Render an entire truss, suspension wishbone set, roll cage, or pylon array
 * in a SINGLE WebGL draw call via InstancedMesh.
 */
export function strutBatch(opts: StrutBatchOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = "strut_batch";
  const segs = opts.segments;
  if (!segs || segs.length === 0) return group;

  const baseR = Math.max(1e-3, opts.r ?? 0.025);
  const geo = new THREE.CylinderGeometry(
    1,
    1,
    1,
    Math.max(6, opts.radialSegments ?? 10),
  );
  const mat = createSurfaceMaterial(opts.tone ?? "clayMid", {
    finish: opts.finish ?? "brushed",
    roughness: 0.42,
    metalness: 0.46,
  });
  const inst = new THREE.InstancedMesh(geo, mat, segs.length);
  const up = new THREE.Vector3(0, 1, 0);
  const v0 = new THREE.Vector3();
  const v1 = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const mid = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const mtx = new THREE.Matrix4();

  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]!;
    v0.set(...s.from);
    v1.set(...s.to);
    dir.copy(v1).sub(v0);
    const len = Math.max(1e-3, dir.length());
    mid.copy(v0).addScaledVector(dir, 0.5);
    quat.setFromUnitVectors(up, dir.divideScalar(len));
    const r = Math.max(1e-3, s.r ?? baseR);
    scale.set(r, len, r);
    mtx.compose(mid, quat, scale);
    inst.setMatrixAt(i, mtx);
  }
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  group.add(inst);
  return group;
}

/* -------------------------------------------------------------------------- */
/*  8. curvedRim — Parametric Sweeping Curved Case / Acoustic Grand Rim       */
/* -------------------------------------------------------------------------- */

export interface CurvedRimOptions {
  /** Ordered 2D contour points [x, z] along the rim centerline/outer perimeter. */
  contour: Array<[number, number]>;
  height: number;
  wallThickness?: number;
  y0?: number;
  closed?: boolean;
  subdivisions?: number;
  tone?: MonochromeKey;
  finish?: SurfaceFinish;
  repeat?: [number, number];
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  tintHex?: number;
  lockColor?: boolean;
  edgeThresholdDeg?: number;
  material?: THREE.MeshStandardMaterial;
}

/**
 * Build a smooth, thick-walled, beveled curved rim or enclosure wall extruded
 * vertically along Y from a 2D [x, z] Catmull-Rom contour (ideal for grand piano
 * S-curve cases, speaker cabinets, watches, and rounded architectural cowls).
 */
export function curvedRim(opts: CurvedRimOptions): THREE.Group {
  const group = new THREE.Group();
  group.name = "curved_rim";

  const raw = opts.contour;
  if (!raw || raw.length < 3) {
    throw new RangeError("curvedRim requires at least 3 contour points");
  }
  const closed = opts.closed ?? true;
  const height = Math.max(0.02, opts.height);
  const thick = Math.max(0.015, opts.wallThickness ?? 0.08);
  const y0 = opts.y0 ?? 0;
  const subs = Math.max(2, Math.round(opts.subdivisions ?? 6));

  const curvePts = raw.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(curvePts, closed, "centripetal", 0.5);
  const totalSamples = raw.length * subs;
  const nPts = closed ? totalSamples : totalSamples + 1;
  const outerPts2D: THREE.Vector2[] = [];
  let cx = 0;
  let cz = 0;
  for (let i = 0; i < nPts; i++) {
    const t = i / totalSamples;
    const p = curve.getPoint(closed ? t % 1 : t);
    outerPts2D.push(new THREE.Vector2(p.x, p.z));
    cx += p.x;
    cz += p.z;
  }
  cx /= nPts;
  cz /= nPts;

  // Compute centroid-relative signed area for translation-invariant inward normal
  let area2 = 0;
  for (let i = 0; i < nPts; i++) {
    const a = outerPts2D[i]!;
    const b = outerPts2D[(i + 1) % nPts]!;
    if (!closed && i === nPts - 1) break;
    area2 += (a.x - cx) * (b.y - cz) - (b.x - cx) * (a.y - cz);
  }
  const inwardSign = area2 >= 0 ? 1 : -1;

  // Offset inner contour inward by wallThickness
  const innerPts2D: THREE.Vector2[] = [];
  for (let i = 0; i < nPts; i++) {
    const prev = outerPts2D[i === 0 ? (closed ? nPts - 1 : 0) : i - 1]!;
    const next = outerPts2D[i === nPts - 1 ? (closed ? 0 : nPts - 1) : i + 1]!;
    const tx = next.x - prev.x;
    const tz = next.y - prev.y;
    const len = Math.hypot(tx, tz) || 1;
    // Left normal (-tz, tx) scaled by inwardSign
    const nx = (-tz / len) * inwardSign;
    const nz = (tx / len) * inwardSign;
    const cur = outerPts2D[i]!;
    innerPts2D.push(new THREE.Vector2(cur.x + nx * thick, cur.y + nz * thick));
  }

  // Build 2D Shape in (x, -z) plane -> Extrude along +Z -> rotateX(-PI/2) maps shapeY to -Z (so use y = -z!)
  const shape = new THREE.Shape();
  if (closed) {
    shape.moveTo(outerPts2D[0]!.x, -outerPts2D[0]!.y);
    for (let i = 1; i < nPts; i++) {
      shape.lineTo(outerPts2D[i]!.x, -outerPts2D[i]!.y);
    }
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(innerPts2D[0]!.x, -innerPts2D[0]!.y);
    for (let i = nPts - 1; i >= 1; i--) {
      hole.lineTo(innerPts2D[i]!.x, -innerPts2D[i]!.y);
    }
    hole.closePath();
    shape.holes.push(hole);
  } else {
    shape.moveTo(outerPts2D[0]!.x, -outerPts2D[0]!.y);
    for (let i = 1; i < nPts; i++) {
      shape.lineTo(outerPts2D[i]!.x, -outerPts2D[i]!.y);
    }
    for (let i = nPts - 1; i >= 0; i--) {
      shape.lineTo(innerPts2D[i]!.x, -innerPts2D[i]!.y);
    }
    shape.closePath();
  }

  const bevel = Math.min(thick * 0.22, height * 0.08, 0.016);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevel > 0.002,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, y0, 0);

  const mat =
    opts.material ??
    createSurfaceMaterial(opts.tone ?? "graphite", {
      finish: opts.finish ?? "lacquer",
      repeat: opts.repeat ?? [4, 2],
      roughness: opts.roughness ?? 0.14,
      metalness: opts.metalness ?? 0.12,
      clearcoat: opts.clearcoat ?? 0.92,
      clearcoatRoughness: opts.clearcoatRoughness ?? 0.06,
      tintHex: opts.tintHex,
      lockColor: opts.lockColor,
    });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  addArchitecturalEdges(mesh, opts.edgeThresholdDeg ?? 28, { opacity: 0.2 });
  group.add(mesh);
  return group;
}

/* -------------------------------------------------------------------------- */
/*  9. tunedStrings — High-Tension Vibrating Acoustic Strings + Tuning Pins   */
/* -------------------------------------------------------------------------- */

export interface StringSpec {
  from: [number, number, number];
  to: [number, number, number];
  radius?: number;
  copper?: boolean;
}

export interface TunedStringsOptions {
  strings: StringSpec[];
  showPins?: boolean;
  pinHeight?: number;
}

export interface TunedStringsHandle {
  group: THREE.Group;
  update(
    dt: number,
    opts?: {
      activeIndices?: number[];
      amplitude?: number;
      freqHz?: number;
    },
  ): void;
}

/**
 * Render an array of stretched steel/copper-wound acoustic strings with brass
 * tuning pins & bridge agraffes, plus live sinusoidal standing-wave vibration
 * on any struck string indices!
 */
export function tunedStrings(opts: TunedStringsOptions): TunedStringsHandle {
  const group = new THREE.Group();
  group.name = "tuned_strings";
  const specs = opts.strings;
  if (!specs || specs.length === 0) {
    return { group, update: () => {} };
  }

  const steelMat = createSurfaceMaterial("clayLight", {
    finish: "brushed",
    roughness: 0.22,
    metalness: 0.85,
    tintHex: 0xd8dce4,
    lockColor: true,
  });
  const copperMat = createSurfaceMaterial("clayMid", {
    finish: "brushed",
    roughness: 0.26,
    metalness: 0.78,
    tintHex: 0xc87d4b,
    lockColor: true,
  });
  const brassMat = createSurfaceMaterial("clayMid", {
    finish: "brushed",
    roughness: 0.24,
    metalness: 0.82,
    tintHex: 0xd4af37,
    lockColor: true,
  });

  const segsPerString = 20;
  interface StringEntry {
    from: THREE.Vector3;
    to: THREE.Vector3;
    line: THREE.Line;
    mesh: THREE.Mesh;
    baseMid: THREE.Vector3;
    quat: THREE.Quaternion;
    len: number;
    radius: number;
  }
  const entries: StringEntry[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  // Brass tuning pins & bridge pins in single InstancedMesh (1 draw call!)
  const showPins = opts.showPins !== false;
  const pinH = opts.pinHeight ?? 0.085;
  const pinGeo = new THREE.CylinderGeometry(0.011, 0.013, pinH, 8);
  const pinInst = showPins
    ? new THREE.InstancedMesh(pinGeo, brassMat, specs.length * 2)
    : null;
  const dummy = new THREE.Object3D();

  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6);

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i]!;
    const v0 = new THREE.Vector3(...s.from);
    const v1 = new THREE.Vector3(...s.to);
    const dir = v1.clone().sub(v0);
    const len = Math.max(0.02, dir.length());
    const mid = v0.clone().addScaledVector(dir, 0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      up,
      dir.clone().divideScalar(len),
    );
    const rad = s.radius ?? (s.copper ? 0.01 : 0.006);

    // Solid metallic string cylinder (visible when resting)
    const mesh = new THREE.Mesh(unitCyl, s.copper ? copperMat : steelMat);
    mesh.position.copy(mid);
    mesh.quaternion.copy(quat);
    mesh.scale.set(rad, len, rad);
    mesh.castShadow = true;
    group.add(mesh);

    // Standing-wave vibrating highlight line (visible & glowing softly when struck!)
    const pts = new Float32Array((segsPerString + 1) * 3);
    for (let k = 0; k <= segsPerString; k++) {
      const f = k / segsPerString;
      pts[k * 3] = v0.x + (v1.x - v0.x) * f;
      pts[k * 3 + 1] = v0.y + (v1.y - v0.y) * f;
      pts[k * 3 + 2] = v0.z + (v1.z - v0.z) * f;
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: s.copper ? 0xf59e0b : 0x38bdf8,
      transparent: true,
      opacity: 0.0,
    });
    const line = new THREE.Line(lineGeo, lineMat);
    group.add(line);

    entries.push({
      from: v0,
      to: v1,
      line,
      mesh,
      baseMid: mid,
      quat,
      len,
      radius: rad,
    });

    if (pinInst) {
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(v0.x, v0.y - pinH * 0.25, v0.z);
      dummy.updateMatrix();
      pinInst.setMatrixAt(i * 2, dummy.matrix);
      dummy.position.set(v1.x, v1.y - pinH * 0.25, v1.z);
      dummy.updateMatrix();
      pinInst.setMatrixAt(i * 2 + 1, dummy.matrix);
    }
  }
  if (pinInst) {
    pinInst.instanceMatrix.needsUpdate = true;
    pinInst.castShadow = true;
    group.add(pinInst);
  }

  let phase = 0;

  const update = (
    dt: number,
    uOpts: {
      activeIndices?: number[];
      amplitude?: number;
      freqHz?: number;
    } = {},
  ): void => {
    const safeDt = Number.isFinite(dt) ? Math.max(0, Math.min(dt, 0.1)) : 0.016;
    const amp = Math.max(0, uOpts.amplitude ?? 0);
    const activeSet = new Set(uOpts.activeIndices ?? []);
    // Visualized standing-wave beat frequency (scaled to readable 24–55 rad/s)
    const omega = 28 + Math.min(32, (uOpts.freqHz ?? 440) * 0.04);
    phase += safeDt * omega;

    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]!;
      const isAct = amp > 0.001 && activeSet.has(i);
      const lMat = e.line.material as THREE.LineBasicMaterial;
      if (!isAct) {
        lMat.opacity = 0;
        e.mesh.position.copy(e.baseMid);
        continue;
      }
      lMat.opacity = Math.min(0.95, 0.35 + amp * 12);
      const attr = e.line.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let k = 0; k <= segsPerString; k++) {
        const f = k / segsPerString;
        // Fundamental + 2nd harmonic standing wave (pinned at nodes f=0 and f=1!)
        const disp =
          Math.sin(Math.PI * f) * Math.sin(phase + i * 0.7) * amp +
          0.32 * Math.sin(2 * Math.PI * f) * Math.sin(phase * 2.0 + i) * amp;
        attr.setXYZ(
          k,
          e.from.x + (e.to.x - e.from.x) * f,
          e.from.y + (e.to.y - e.from.y) * f + disp,
          e.from.z + (e.to.z - e.from.z) * f + disp * 0.45,
        );
      }
      attr.needsUpdate = true;
      // Subtle rapid shimmer on the metallic string cylinder itself
      e.mesh.position.set(
        e.baseMid.x,
        e.baseMid.y + Math.sin(phase + i) * amp * 0.35,
        e.baseMid.z,
      );
    }
  };

  return { group, update };
}
