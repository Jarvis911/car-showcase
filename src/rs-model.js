import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

// Garage and Red Mesa share the asset, dimensions and factory paint.
export const gtSilver = 0xa6a6a8;
export async function loadRS(progress) {
  const { scene } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/rs.glb", progress);
  return scene;
}
