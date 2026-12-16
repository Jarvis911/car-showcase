import * as T from "three";
import { coachwork } from "../drive/coachwork";
import { rearView } from "../drive/mirror";
import { lens } from "../drive/lens";
import { lightCity } from "../drive/lighting";
import { buildWorld } from "./world";
import { loadVehicle } from "./vehicles";
import { racer } from "./driver";
import { take, direct } from "./timeline";

const wheels = ["frontL", "frontR", "rearL", "rearR"];

// Drive and Film use one WebGL context, camera, model rig and post chain.
// Crossing back to the studio restores all of its materials and pivots.
export function createStage(renderer, studio, model) {
  const camera = new T.PerspectiveCamera(48, 1, 0.037, 610);
  const world = new T.Scene();
  const player = new T.Group();
  player.rotation.y = Math.PI;
  const pilot = racer();
  player.add(pilot.rig);
  world.add(player);
  const light = lightCity(renderer, world);
  const optics = lens(renderer);
  const { root, parts, materials } = model;
  const finish = coachwork(model, world);
  const mirror = rearView(renderer, world, model, player);
  let location,
    vehicle,
    car,
    shadows,
    manual,
    hidden = [],
    epoch = 0;
  let driver = false;
  const onlyPlayer = [player];
  async function load(id, modelId, isDrive) {
    const current = ++epoch;
    if (location && (location.id !== id || manual !== isDrive)) {
      location.dispose();
      location = null;
    }
    const rig = modelId === "porsche" ? null : await loadVehicle(modelId);
    if (current !== epoch) return false;
    if (!location) {
      const next = await buildWorld(id, isDrive, renderer);
      if (current !== epoch) {
        next.dispose();
        return false;
      }
      location = next;
      world.add(location.root);
    }
    // A Film cockpit can hand off directly to Drive without returning to
    // the studio. Restore the glass and mirror before the next camera.
    cabin(false);
    manual = isDrive;
    if (!shadows) {
      shadows = studio.children.filter((o) => o.isMesh);
      player.add(root, ...shadows);
      finish.enter();
      model.lights(true);
    }
    vehicle?.root.removeFromParent();
    vehicle = rig;
    car = modelId;
    root.visible = !rig;
    if (rig) player.add(rig.root);
    hidden = [];
    player.traverse((o) => {
      if (
        o.isMesh &&
        o.material.transparent &&
        o.geometry.type === "PlaneGeometry"
      )
        hidden.push(o);
    });
    return true;
  }
  function cabin(value) {
    if (driver === value) return;
    driver = value;
    if (!driver) mirror.release();
    model.meshes[262].material.opacity = driver ? 0.09 : 0.88;
  }
  function place(state, brake, cockpit, reverse = false, wide = false) {
    const { distance: d, time, x, yaw = 0, vx } = state;
    const frame = location.update(d, time, reverse, wide);
    state.car = car;
    state.sun =
      location.id === "miami"
        ? 0.096 - location.uniforms.skyTurn.value
        : undefined;
    player.position.x = x;
    player.rotation.y = Math.PI + yaw;
    const body = vehicle?.root || root;
    body.rotation.z = manual ? -vx * 0.0022 : state.bend * 1.95;
    body.rotation.x = brake && state.speed > 0 ? (manual ? 0.014 : 0.004) : 0;
    pilot.pose(car, state, cockpit);
    light(d, frame, location);
    finish.update(state, cockpit, brake, location);
    if (vehicle) {
      vehicle.update(state, location);
    } else {
      parts.steering.rotation.z = manual
        ? vx * 0.126
        : -state.bend * 49 + vx * 0.096;
      for (const w of wheels)
        parts["rim" + w].rotation.x = parts["tyre" + w].rotation.x =
          (state.rollDistance ?? d) / 0.354;
      for (const id of [72, 73])
        materials[id].emissiveIntensity = brake ? 8.7 : 2.63;
      if (cockpit)
        model.dashboard(
          Math.round(state.rpm / 50) * 50,
          false,
          Math.round(state.speed),
          state.gear,
        );
    }
    return frame;
  }
  function develop(state, brake, cockpit, reduced, quality, vehicles) {
    if (!vehicle && cockpit && camera.aspect > 1.09) {
      mirror.render(state, (reverse) => {
        location.update(state.distance, state.time, reverse);
        vehicles?.(reverse);
      });
    }
    location.reflect(
      world,
      camera,
      state,
      brake,
      quality,
      cockpit ? onlyPlayer : hidden,
    );
    optics.render(world, camera, state, cockpit, reduced, quality);
  }
  function shoot(time, angle, w, h, quality = false) {
    if (
      w !== renderer.domElement.width ||
      h !== renderer.domElement.height ||
      renderer.getPixelRatio() !== 1
    )
      renderer.setDrawingBufferSize(w, h, 1);
    const state = take(location.id, car, angle, time);
    direct(camera, state, w / h);
    const cockpit = state.shot === "cockpit";
    cabin(cockpit);
    place(state, state.brake, cockpit, camera.position.z < 0);
    develop(state, state.brake, cockpit, false, quality);
    return state;
  }
  function release() {
    epoch++;
    cabin(false);
    if (location) location.dispose();
    location = null;
    vehicle?.root.removeFromParent();
    vehicle = null;
    optics.release();
    if (!shadows) return;
    studio.add(root, ...shadows);
    shadows = null;
    root.visible = true;
    finish.leave();
    root.rotation.set(0, 0, 0);
    parts.steering.rotation.z = 0;
    for (const w of wheels)
      parts["rim" + w].rotation.x = parts["tyre" + w].rotation.x = 0;
    for (const id of [72, 73]) materials[id].emissiveIntensity = 1;
    model.dashboard(900);
  }
  return { world, camera, player, load, cabin, place, develop, shoot, release };
}
