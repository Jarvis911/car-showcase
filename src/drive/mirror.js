import * as T from "three";

// Project a reversed camera feed on the studio model's existing mirror glass.
// The feed only renders when the driver can actually see the mirror.
export function rearView(renderer, world, model, player) {
  const mirror = model.meshes[58];
  const original = mirror.material;
  const surface = mirror.geometry;
  const view = surface.clone();
  const position = view.getAttribute("position");
  const uv = new T.BufferAttribute(new Float32Array(position.count * 2), 2);
  const at = new T.Vector3();
  const bounds = new T.Box3();
  for (let i = 0; i < position.count; i++)
    bounds.expandByPoint(
      at.fromBufferAttribute(position, i).applyMatrix4(mirror.matrix),
    );
  for (let i = 0; i < position.count; i++) {
    at.fromBufferAttribute(position, i).applyMatrix4(mirror.matrix);
    uv.setXY(
      i,
      (at.x - bounds.min.x) / (bounds.max.x - bounds.min.x),
      (at.y - bounds.min.y) / (bounds.max.y - bounds.min.y),
    );
  }
  view.setAttribute("uv", uv);
  const target = new T.WebGLRenderTarget(384, 100);
  const material = new T.MeshBasicMaterial({
    map: target.texture,
    side: T.DoubleSide,
    color: 0xd1d5eb,
  });
  const camera = new T.PerspectiveCamera(24, 3.84, 0.12, 385);
  let last = -1;
  function render(state, updateScene) {
    if (state.time >= last && state.time - last < 0.041) return;
    last = state.time;
    mirror.material = material;
    mirror.geometry = view;
    camera.position.set(state.x, 1.39, 2.42);
    camera.rotation.set(-0.051, player.rotation.y, 0, "YXZ");
    player.visible = false;
    updateScene(true);
    renderer.setRenderTarget(target);
    renderer.render(world, camera);
    renderer.setRenderTarget(null);
    player.visible = true;
    updateScene(false);
  }
  function release() {
    mirror.material = original;
    mirror.geometry = surface;
    last = -1;
    target.dispose();
  }
  return { render, release };
}
