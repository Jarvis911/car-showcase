import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Vector2 } from "three";

// Render only on input while the simulation is paused. Never lend the
// chase camera or the live viewer's orbit target to the still camera.
export function photoSession(renderer, scene, source, focus, studio) {
  const camera = source.clone(),
    canvas = renderer.domElement;
  const orbit = new OrbitControls(camera, canvas);
  orbit.minDistance = 0.35;
  orbit.maxDistance = studio ? 145 : 87;
  const offset = source.position.clone().sub(focus);
  const fov = document.getElementById("lens"),
    readout = document.getElementById("degrees");
  const format = document.getElementById("portrait");
  let portrait = false,
    animation = 0;
  function draw() {
    renderer.render(scene, camera);
  }
  function refresh() {
    if (!animation)
      animation = requestAnimationFrame(() => {
        animation = 0;
        draw();
      });
  }
  function resize() {
    const a = portrait ? 9 / 16 : innerWidth / innerHeight;
    const w = Math.min(innerWidth, innerHeight * a),
      h = w / a;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    renderer.setSize(Math.round(w), Math.round(h), false);
    camera.aspect = a;
    camera.updateProjectionMatrix();
    refresh();
  }
  function adjust() {
    camera.fov = Number(fov.value);
    readout.textContent = camera.fov + "°";
    camera.updateProjectionMatrix();
    refresh();
  }
  function pullback() {
    // Leave a little negative space for tall compositions.
    return portrait
      ? Math.min(2.45, Math.max(1, source.aspect / (9 / 16)) ** 0.78)
      : 1;
  }
  function reset() {
    orbit.target.copy(focus);
    camera.position.copy(focus).addScaledVector(offset, pullback());
    orbit.update();
    fov.value = Math.round(source.fov);
    adjust();
  }
  function toggle() {
    const before = pullback();
    portrait = !portrait;
    format.setAttribute("aria-pressed", portrait);
    camera.position
      .sub(orbit.target)
      .multiplyScalar(pullback() / before)
      .add(orbit.target);
    orbit.update();
    resize();
  }
  async function save() {
    const output = document.createElement("canvas");
    const width = portrait
      ? 1080
      : Math.round(1920 * Math.min(1, camera.aspect));
    const height = portrait
      ? 1920
      : Math.round(1920 / Math.max(1, camera.aspect));
    output.width = width;
    output.height = height;
    const ctx = output.getContext("2d");
    if (studio) {
      ctx.save();
      ctx.scale(width, height);
      const gradient = ctx.createRadialGradient(
        0.55,
        0.41,
        0,
        0.55,
        0.41,
        0.806,
      );
      for (const [at, color] of [
        [0, "#52616c"],
        [0.38, "#25323e"],
        [0.72, "#0e151c"],
        [1, "#060b10"],
      ])
        gradient.addColorStop(at, color);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1, 1);
      ctx.restore();
    }
    // Draw the WebGL buffer at export resolution into a dedicated 2D
    // canvas before it is cleared. DOM controls are never composited.
    const size = renderer.getSize(new Vector2()),
      ratio = renderer.getPixelRatio();
    try {
      renderer.setDrawingBufferSize(width, height, 1);
      draw();
      ctx.drawImage(canvas, 0, 0);
    } finally {
      renderer.setDrawingBufferSize(size.x, size.y, ratio);
      draw();
    }
    const blob = await new Promise((resolve) =>
      output.toBlob(resolve, "image/png"),
    );
    if (!blob) throw Error("PNG encoding failed");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "Dragonfall-" + Date.now() + ".png";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }
  orbit.addEventListener("change", refresh);
  fov.oninput = adjust;
  format.onclick = toggle;
  format.setAttribute("aria-pressed", "false");
  document.getElementById("resetPhoto").onclick = reset;
  resize();
  reset();
  return {
    resize,
    save,
    close() {
      cancelAnimationFrame(animation);
      orbit.dispose();
      canvas.style.touchAction = "none";
      canvas.style.removeProperty("width");
      canvas.style.removeProperty("height");
      fov.oninput =
        format.onclick =
        document.getElementById("resetPhoto").onclick =
          null;
    },
  };
}
