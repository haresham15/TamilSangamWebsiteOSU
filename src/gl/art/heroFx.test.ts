import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { withCaustics } from "./caustics";
import { createPlanarReflection, mirrorCamera, withPlanarReflection } from "./planarReflection";
import { withEdgeLight, withSurfaceDetail } from "./surface";

/** Runs a material's patches over three's own standard shader, as the renderer would. */
function compile(material: THREE.MeshStandardMaterial) {
  const { vertexShader, fragmentShader } = THREE.ShaderLib.standard;
  const shader = { uniforms: {}, vertexShader, fragmentShader } as unknown as THREE.WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as THREE.WebGLRenderer);
  return shader;
}

describe("mirrorCamera", () => {
  const camera = new THREE.PerspectiveCamera(45, 1.6, 0.1, 100);
  camera.position.set(1.5, 2.4, 6);
  camera.lookAt(-0.5, 0.8, 0);
  camera.updateMatrixWorld();

  it.each([
    ["floor", new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.2)],
    ["upright stone", new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.04)],
  ])("sees a point where the main camera sees its reflection (%s)", (_, plane) => {
    const out = new THREE.PerspectiveCamera();
    const matrix = new THREE.Matrix4();
    mirrorCamera(camera, plane, out, matrix);
    const point = new THREE.Vector3(0.4, 1.1, 0.7);
    // A floor point samples the mirror target where the mirrored ray through it lands.
    const mirrored = point.clone().addScaledVector(plane.normal, -2 * plane.distanceToPoint(point));
    const eye = camera.position;
    const hit = plane.intersectLine(new THREE.Line3(eye.clone(), mirrored), new THREE.Vector3())!;
    const uv = (p: THREE.Vector3) => {
      const v = new THREE.Vector4(p.x, p.y, p.z, 1).applyMatrix4(matrix);
      return [v.x / v.w, v.y / v.w];
    };
    const a = uv(hit);
    const drawn = point.clone().applyMatrix4(out.matrixWorldInverse).applyMatrix4(out.projectionMatrix);
    expect(a[0]).toBeCloseTo(drawn.x * 0.5 + 0.5, 5);
    expect(a[1]).toBeCloseTo(drawn.y * 0.5 + 0.5, 5);
    expect(out.matrixWorld.determinant()).toBeGreaterThan(0); // winding kept
  });

  it("clips what lies behind the plane and keeps what is in front", () => {
    const out = new THREE.PerspectiveCamera();
    mirrorCamera(camera, new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), out, new THREE.Matrix4());
    const depth = (y: number) => new THREE.Vector3(0, y, 0).applyMatrix4(out.matrixWorldInverse).applyMatrix4(out.projectionMatrix).z;
    expect(depth(-0.05)).toBeLessThan(-1);
    expect(depth(0.05)).toBeGreaterThan(-1);
  });
});

describe("shader patches", () => {
  it("compiles rim and wrap only when asked for", () => {
    const plain = withSurfaceDetail(new THREE.MeshStandardMaterial());
    const lit = withSurfaceDetail(new THREE.MeshStandardMaterial(), { rimStrength: 1, wrapStrength: 1 });
    expect(plain.defines).not.toHaveProperty("ART_RIM");
    expect(plain.defines).not.toHaveProperty("ART_WRAP");
    expect(compile(plain).fragmentShader).not.toContain("artScatter");
    expect(lit.defines).toHaveProperty("ART_RIM");
    expect(compile(lit).fragmentShader).toContain("artScatter");
  });

  it("leaves a material alone when no edge light is set", () => {
    const m = new THREE.MeshStandardMaterial();
    const key = m.customProgramCacheKey();
    expect(withEdgeLight(m, {}).customProgramCacheKey()).toBe(key);
  });

  it("finds every hook it relies on in the installed three", () => {
    const chunk = THREE.ShaderChunk.lights_physical_pars_fragment;
    expect(chunk).toContain("reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - F );");
    const m = withSurfaceDetail(new THREE.MeshStandardMaterial());
    withCaustics(m, { time: { value: 0 }, color: "#fff", strength: 1, scale: 1 });
    withPlanarReflection(m, createPlanarReflection(), { damp: { roughness: 0.2, darken: 0.3 } });
    const { vertexShader, fragmentShader, uniforms } = compile(m);
    expect(vertexShader).toContain("vPlanarUv = uPlanarMatrix");
    for (const code of ["causticWeb(", "float plMask", "mix(reflectedLight.indirectSpecular"]) expect(fragmentShader).toContain(code);
    expect(uniforms).toHaveProperty("uPlanar");
  });
});
