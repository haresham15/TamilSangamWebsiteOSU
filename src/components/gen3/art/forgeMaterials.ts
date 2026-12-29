// Materials and procedural textures for the forge arena. Factories only: callers memoise
// and dispose (useDisposeOnUnmount). Nothing here allocates at module scope.
import * as THREE from "three";
import { seeded } from "@/gl/art/geometry";
import { withPlanarReflection, type PlanarReflection } from "@/gl/art/planarReflection";
import { withSurfaceDetail } from "@/gl/art/surface";

/** Blackened structural steel: oily dark body, rust blooming in creases, bright worn arrises. */
export function createSteelMaterial() {
  return withSurfaceDetail(new THREE.MeshStandardMaterial({ color: "#4b443f", roughness: 0.4, metalness: 0.76, envMapIntensity: 2.25 }), {
    scale: 4,
    albedoVariation: 0.26,
    tint: "#6b3418",
    tintAmount: 0.3,
    roughnessVariation: 0.24,
    bump: 0,
    cavity: true,
    cavityStrength: 0.85,
    cavityColor: "#120a05",
    wearColor: "#adb6be",
    wearAmount: 0.7,
    wearRoughness: -0.18,
    grimeColor: "#140e0b",
    grimeAmount: 0.64,
    grimeFrom: 0,
    grimeTo: 1.4,
    rimColor: "#c8562a",
    rimStrength: 0.16,
    rimFrom: [-0.4, 0.8, -0.8],
  });
}

/** Poured concrete floor, scuffed and damp in patches so the backlight streaks across it. */
export function createFloorMaterial(reflection: PlanarReflection) {
  // Mostly matte, with large damp patches (low roughness) that pick up the lamp array.
  const material = withSurfaceDetail(new THREE.MeshStandardMaterial({ color: "#090807", roughness: 0.6, metalness: 0.0 }), {
    scale: 0.55,
    albedoVariation: 0.06,
    tint: "#2a1d12",
    tintAmount: 0.2,
    roughnessVariation: 0.4,
    bump: 0.0008,
  });
  return withPlanarReflection(material, reflection, {
    mask: "smoothstep(0.44, 0.62, artFbm(vec3(vArtPos.xz * 0.5, 4.0)))",
    damp: { roughness: 0.16, darken: 0.35 },
    f0: 0.08,
  });
}

/**
 * Brick below, corrugated sheet steel above, tiling horizontally (8 m per tile), 15 m tall: ribs,
 * lapped panel seams with rivet lines, rust runs from the seams, soot toward the roof.
 */
export function createWallTexture(size = 1024) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const rand = seeded(41);
  const k = size / 1024;

  ctx.fillStyle = "#4a3024";
  ctx.fillRect(0, 0, size, size);

  // Corrugation: 64 ribs per tile, each shaded like a rounded profile.
  const pitch = size / 64;
  for (let i = 0; i < 64; i++) {
    const x = i * pitch;
    const g = ctx.createLinearGradient(x, 0, x + pitch, 0);
    g.addColorStop(0, "rgba(0,0,0,0.38)");
    g.addColorStop(0.35, "rgba(255,240,220,0.07)");
    g.addColorStop(0.55, "rgba(255,240,220,0.1)");
    g.addColorStop(1, "rgba(0,0,0,0.42)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, pitch, size);
  }

  // Brick up to 5 m, below the sheet steel (canvas bottom = floor).
  const brickTop = size * (1 - 5 / 15);
  const bw = (size / 8) * 0.4;
  const bh = (size / 15) * 0.17;
  ctx.fillStyle = "#1d100b";
  ctx.fillRect(0, brickTop, size, size - brickTop);
  for (let y = brickTop, r = 0; y < size; y += bh, r++) {
    for (let x = (r % 2) * -0.5 * bw; x < size; x += bw) {
      ctx.fillStyle = `hsl(${9 + rand() * 11} ${38 + rand() * 16}% ${17 + rand() * 11}%)`;
      ctx.fillRect(x + k, y + k, bw - 2 * k, bh - 2 * k);
    }
  }

  // Horizontal laps every 3 m with rivet lines; slight colour shift per panel.
  const laps = 5;
  for (let p = 0; p < 4; p++) {
    const y0 = (p * size) / laps;
    ctx.fillStyle = `rgba(${40 + rand() * 30},${28 + rand() * 18},${18 + rand() * 10},${0.15 + rand() * 0.15})`;
    ctx.fillRect(0, y0, size, size / laps);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, y0, size, 3 * k);
    ctx.fillStyle = "rgba(255,230,200,0.08)";
    ctx.fillRect(0, y0 + 3 * k, size, 2 * k);
    for (let x = pitch * 0.5; x < size; x += pitch * 2) {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.beginPath();
      ctx.arc(x, y0 + 10 * k, 3.2 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,225,190,0.14)";
      ctx.beginPath();
      ctx.arc(x - 0.8 * k, y0 + 9 * k, 1.6 * k, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Rust runs from the laps and rivets.
  for (let i = 0; i < 140; i++) {
    const x = rand() * size;
    const y0 = Math.floor(rand() * 4) * (size / laps) + 6 * k;
    const len = (30 + rand() * 180) * k;
    const g = ctx.createLinearGradient(x, y0, x, y0 + len);
    g.addColorStop(0, `rgba(${120 + rand() * 50},${48 + rand() * 20},${14},${0.25 + rand() * 0.3})`);
    g.addColorStop(1, "rgba(80,30,10,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, y0, (2 + rand() * 6) * k, len);
  }

  // Soot toward the roof, splash grime at the base.
  const soot = ctx.createLinearGradient(0, 0, 0, size * 0.55);
  soot.addColorStop(0, "rgba(6,4,3,0.85)");
  soot.addColorStop(1, "rgba(6,4,3,0)");
  ctx.fillStyle = soot;
  ctx.fillRect(0, 0, size, size * 0.55);
  const base = ctx.createLinearGradient(0, size, 0, size * 0.82);
  base.addColorStop(0, "rgba(10,7,5,0.8)");
  base.addColorStop(1, "rgba(10,7,5,0)");
  ctx.fillStyle = base;
  ctx.fillRect(0, size * 0.82, size, size * 0.18);

  // Blotchy weathering.
  for (let i = 0; i < 60; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = (20 + rand() * 90) * k;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${0.12 + rand() * 0.2})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

export function createWallMaterial(map: THREE.Texture | null, anisotropy: number) {
  if (map) map.anisotropy = anisotropy;
  return withSurfaceDetail(
    new THREE.MeshStandardMaterial({ color: "#b08a72", map, roughness: 0.82, metalness: 0.15 }),
    { scale: 1.2, albedoVariation: 0.2, roughnessVariation: 0.12, bump: 0 }
  );
}

/**
 * Hot metal in the stage's step slot: white-yellow where it is hottest, cooling through
 * orange to dull red, the heat crawling slowly round the ring. HDR output for the grade.
 */
export function createHotSeamMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uHeat: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uHeat;
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      float noise(float x) { float i = floor(x); float f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash(i), hash(i + 1.0), f); }
      void main() {
        float a = vUv.x * 96.0;
        float n = noise(a * 0.35 + uTime * 0.25) * 0.65 + noise(a * 1.7 - uTime * 0.6) * 0.35;
        float heat = clamp(n * 1.25 - 0.1, 0.0, 1.0) * uHeat;
        vec3 dull = vec3(0.35, 0.05, 0.01);
        vec3 orange = vec3(1.6, 0.45, 0.06);
        vec3 white = vec3(3.2, 2.1, 0.9);
      heat *= 1.0 - 0.32 * smoothstep(0.2, 0.5, abs(vUv.y - 0.5));
      vec3 c = mix(dull, orange, smoothstep(0.1, 0.6, heat));
        c = mix(c, white, smoothstep(0.7, 1.0, heat));
        gl_FragColor = vec4(c, 1.0);
      }
    `,
  });
}

/** Lens of a stage lamp: hot filament glow inside a dark reflector, HDR. */
export function createLensMaterial() {
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.62, 0.3).multiplyScalar(2.6), toneMapped: false });
  return m;
}

function canvas2d(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, ctx: canvas.getContext("2d")! };
}

/** Faded crimson cloth with the coin's lion stencilled on it, frayed along the bottom. */
export function createBannerTexture(lion: HTMLImageElement, size = 768) {
  const { canvas, ctx } = canvas2d(size, size);
  const rand = seeded(19);
  // The stencil is white on black: turn its brightness into paint coverage.
  const paint = canvas2d(size, size);
  paint.ctx.drawImage(lion, size * 0.1, size * 0.05, size * 0.8, size * 0.8);
  const px = paint.ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < px.data.length; i += 4) {
    const v = px.data[i];
    px.data.set([232, 158, 84, v * (0.62 + rand() * 0.2)], i);
  }
  paint.ctx.putImageData(px, 0, 0);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  for (let i = 0; i <= 48; i++) ctx.lineTo(size * (1 - i / 48), size * (0.955 + rand() * 0.04));
  ctx.closePath();
  ctx.fillStyle = "#8a0b18";
  ctx.fill();
  ctx.globalCompositeOperation = "source-atop";
  ctx.drawImage(paint.canvas, 0, 0);
  // Hanging folds, soot from the roof, worn patches.
  for (let i = 0; i < 9; i++) {
    const x = (i + rand() * 0.5) * (size / 9);
    const g = ctx.createLinearGradient(x, 0, x + size / 9, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, `rgba(12,0,2,${0.22 + rand() * 0.2})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, size / 9, size);
  }
  const soot = ctx.createLinearGradient(0, 0, 0, size);
  soot.addColorStop(0, "rgba(6,2,2,0.6)");
  soot.addColorStop(0.45, "rgba(6,2,2,0.05)");
  soot.addColorStop(1, "rgba(6,2,2,0.45)");
  ctx.fillStyle = soot;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Atlas for buildStageGear: speaker front | black cabinet | steel under brass | wood under skin. */
export function createStageGearTexture(cell = 256) {
  const { canvas, ctx } = canvas2d(cell * 4, cell);
  const rand = seeded(63);
  const scuffs = (x0: number, y0: number, h: number, count: number, tone: string) => {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = `rgba(${tone},${rand() * 0.2})`;
      ctx.fillRect(x0 + rand() * cell * 0.85, y0 + rand() * h, cell * (0.02 + rand() * 0.14), 1);
    }
  };
  // Cabinet cells.
  ctx.fillStyle = "#1d1a1c";
  ctx.fillRect(0, 0, cell * 2, cell);
  scuffs(0, 0, cell, 60, "190,170,150");
  scuffs(cell, 0, cell, 90, "190,170,150");
  // Speaker front: two cones behind a perforated grille.
  const cone = (cx: number, cy: number, r: number) => {
    const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    g.addColorStop(0, "#6a625e");
    g.addColorStop(0.28, "#2a2627");
    g.addColorStop(0.82, "#4a4443");
    g.addColorStop(0.9, "#0c0a0b");
    g.addColorStop(1, "#8d857f");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  cone(cell * 0.5, cell * 0.64, cell * 0.29);
  cone(cell * 0.5, cell * 0.2, cell * 0.12);
  ctx.fillStyle = "rgba(6,5,6,0.42)";
  for (let y = 10; y < cell - 8; y += 6) for (let x = 10 + ((y / 6) % 2) * 3; x < cell - 8; x += 6) ctx.fillRect(x, y, 3, 3);
  ctx.strokeStyle = "#5c5450";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, cell - 10, cell - 10);
  // Canvas rows run top to bottom and v runs up, so the upper half of the canvas is v 0.5 to 1.
  const metal = (y0: number, stops: string[]) => {
    const g = ctx.createLinearGradient(cell * 2, 0, cell * 3, 0);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    ctx.fillStyle = g;
    ctx.fillRect(cell * 2, y0, cell, cell / 2);
  };
  metal(0, ["#7a5220", "#e2b45f", "#8c6026", "#f0cb7c", "#7a5220"]);
  metal(cell / 2, ["#3d3f44", "#8f9298", "#4a4c52", "#a2a5aa", "#3d3f44"]);
  scuffs(cell * 2, 0, cell, 70, "20,12,6");
  // Drum: skin above, lacquered wood with rope lacing below.
  const hide = ctx.createRadialGradient(cell * 3.5, cell * 0.25, cell * 0.03, cell * 3.5, cell * 0.25, cell * 0.5);
  hide.addColorStop(0, "#a88a63");
  hide.addColorStop(0.22, "#dcc6a0");
  hide.addColorStop(1, "#c0a279");
  ctx.fillStyle = hide;
  ctx.fillRect(cell * 3, 0, cell, cell / 2);
  ctx.fillStyle = "#6e2a1c";
  ctx.fillRect(cell * 3, cell / 2, cell, cell / 2);
  ctx.strokeStyle = "#e0cfa8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i <= 12; i++) ctx.lineTo(cell * (3 + i / 12), cell * (i % 2 ? 0.96 : 0.54));
  ctx.stroke();
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
