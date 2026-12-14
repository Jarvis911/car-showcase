import * as T from "three";
import { finishes } from "../engine/parts.js";
import { frontBay } from "./front.js";
import { rearBay } from "./rear.js";

// Build in millimetres, in the local frame of the body or the hinged panel.
export function assemblies() {
  const m = finishes(),
    fans = [];
  m.blue.color.set(0x1060a2);
  m.blue.metalness = 0.36;
  m.blue.roughness = 0.46;
  const front = new T.Group(),
    hood = new T.Group(),
    rear = new T.Group(),
    deck = new T.Group();
  const fuse = frontBay(front, hood, m, fans);
  rearBay(rear, deck, m, fans);
  return {
    m,
    fans,
    front,
    hood,
    rear,
    deck,
    fuse,
    groups: [front, hood, rear, deck],
  };
}
