import { Scene, WebGLRenderer, NeutralToneMapping } from "three";
import { car } from "../src/car";
import { createStage } from "../src/tour/stage";
import { routes, vehicleList } from "../src/tour/palettes";
import { lenses } from "../src/tour/timeline";

// No DOM controls, live clock or game loop. The CLI drives the same scene,
// cameras and multisampling as the browser's portrait exporter.
export async function prepare({ route, vehicle, lens, width, height, fps }) {
  if (
    !Object.hasOwn(routes, route) ||
    !Object.hasOwn(vehicleList, vehicle) ||
    !Object.hasOwn(lenses, lens)
  )
    throw Error("Unknown route, car or lens");
  if (lens === "cockpit" && vehicle !== "porsche")
    throw Error("Cockpit requires the Porsche");
  const renderer = new WebGLRenderer({ preserveDrawingBuffer: true });
  renderer.toneMapping = NeutralToneMapping;
  document.body.append(renderer.domElement);
  const studio = new Scene();
  const stage = createStage(renderer, studio, await car(studio));
  await stage.load(route, vehicle, false);
  return (frame) => {
    const state = stage.shoot(frame / fps, lens, width, height, true);
    if (renderer.getContext().isContextLost())
      throw Error("Lost the graphics context");
    return {
      shot: state.shot,
      png: renderer.domElement.toDataURL("image/png").split(",")[1],
    };
  };
}
