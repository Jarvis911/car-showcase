import * as T from "three";

// The arc bridges the gap between the centre electrode and ground strap.
// This deliberately slow inspection cycle uses a fixed ignition advance.
export function discharge(locations) {
  const image = document.createElement("canvas");
  image.width = image.height = 64;
  const context = image.getContext("2d"),
    gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "white");
  gradient.addColorStop(0.16, "#acdcffcf");
  gradient.addColorStop(0.42, "#5378ff62");
  gradient.addColorStop(1, "#4b31ff00");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const glow = new T.SpriteMaterial({
    map: new T.CanvasTexture(image),
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const geometry = new T.TubeGeometry(
    new T.CatmullRomCurve3(
      [
        [0, 0.6, 0],
        [0.18, 0.21, 0.05],
        [-0.12, -0.06, 0],
        [0, -0.63, 0],
      ].map((v) => new T.Vector3(...v)),
    ),
    9,
    0.14,
    5,
    false,
  );
  const filament = new T.MeshBasicMaterial({
    color: 0xe4faff,
    toneMapped: false,
  });
  const arcs = locations.map(({ parent, position, tdc, side = 0 }) => {
    const node = new T.Mesh(geometry, filament),
      flare = new T.Sprite(glow);
    node.add(flare);
    node.position.set(...position);
    node.rotation.z = (-side * Math.PI) / 2;
    flare.scale.setScalar(11);
    parent.add(node);
    return { node, tdc };
  });
  return (a) => {
    for (const { node, tdc } of arcs) {
      const delta = (a - tdc + 4 * Math.PI + 0.21) % (4 * Math.PI);
      node.visible = delta < 0.28;
      if (node.visible) node.rotation.y = Math.sin(147 * delta) * 0.21;
    }
  };
}
