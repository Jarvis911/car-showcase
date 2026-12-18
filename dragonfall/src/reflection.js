import * as T from "three";
import { ease } from "./route";

// The two low passes have a gently sloping bed. Use its local tangent
// height under the camera and project the actual rippled surface into it.
export function riverMirror(bed) {
  const mirror = new T.PerspectiveCamera();
  mirror.layers.set(1);
  const buffer = new T.WebGLRenderTarget(1, 1);
  const projection = new T.Matrix4();
  const uniforms = {
    pool: { value: buffer.texture },
    reflectedView: { value: projection },
    reflectionWeight: { value: 0 },
  };
  const look = new T.Vector3(),
    plane = new T.Plane();
  const clip = new T.Vector4(),
    corner = new T.Vector4();
  function reflect(renderer, scene, view) {
    const level = bed(-view.position.z);
    const height = view.position.y - level;
    const strength = ease(0.45, 3, height) * (1 - ease(23, 42, height));
    uniforms.reflectionWeight.value = 0;
    if (!strength) return;
    view.getWorldDirection(look);
    look.y *= -1;
    mirror.position.copy(view.position);
    mirror.position.y -= 2 * height;
    mirror.up.set(0, 1, 0).applyQuaternion(view.quaternion);
    mirror.up.y *= -1;
    mirror.lookAt(look.add(mirror.position));
    mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(view.projectionMatrix);
    projection.multiplyMatrices(
      mirror.projectionMatrix,
      mirror.matrixWorldInverse,
    );

    // Oblique near plane (Lengyel). Clip soil below the water line so
    // the camera can see the bank even though it sits beneath the river.
    plane
      .setComponents(0, 1, 0, -level + 0.09)
      .applyMatrix4(mirror.matrixWorldInverse);
    clip.set(...plane.normal.toArray(), plane.constant);
    corner
      .set(Math.sign(clip.x), Math.sign(clip.y), 1, 1)
      .applyMatrix4(view.projectionMatrixInverse);
    const denom = clip.dot(corner);
    if (denom < 0.01) return;
    clip.multiplyScalar(2 / denom);
    const p = mirror.projectionMatrix.elements;
    p[2] = clip.x;
    p[6] = clip.y;
    p[10] = clip.z + 1;
    p[14] = clip.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();

    const size = view.aspect < 1 ? 320 : 480;
    buffer.setSize(
      Math.round(size * Math.min(1, view.aspect)),
      Math.round(size * Math.min(1, 1 / view.aspect)),
    );
    const previous = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(buffer);
      renderer.render(scene, mirror);
      uniforms.reflectionWeight.value = strength;
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
  return { reflect, uniforms };
}
