import { TextureLoader, RepeatWrapping, Vector3, Vector4 } from "three";
import { noiseMap, random, texture } from "../drive/scenery.js";
import { size, tau } from "./kit.js";

export const routes = {
  miami: {
    label: "Miami",
    water: [0, 1, 2, 3, 4, 5, 11],
    subtitle: "Ocean Drive",
    url: "/tour/miami.webp",
    districts: ["Brickell", "Biscayne Bay", "South Beach"],
    sky: [0.129, 0.213, 2.52, 0.08],
    fog: 0xff9967,
    ambient: 0xa8a0ca,
    sun: 0xffbd79,
    side: 0x64e1fc,
    light: 0xff7341,
    night: 0.12,
    wet: 0.59,
    width: 5.58,
    banks: [6.2, 3.8, 1.18, -0.3],
  },
  cyberpunk: {
    label: "Cyberpunk",
    water: [6, 7, 8],
    subtitle: "Neon Harbor",
    url: "/tour/cyberpunk.webp",
    districts: ["Neon Harbor", "Sublevel 9", "Helix"],
    sky: [0.092, 0.09, 2.19, 0.084],
    fog: 0x6442a7,
    ambient: 0x4e366e,
    sun: 0xb970e5,
    side: 0x06d2ff,
    light: 0xff0a68,
    night: 1,
    wet: 1,
    width: 5.78,
    banks: [6.1, -5.3, 1.4, -0.8],
  },
  china: {
    label: "China",
    water: [0, 1, 2, 3, 4, 8, 9],
    subtitle: "Li River",
    url: "/tour/china.webp",
    districts: ["Li River", "Lantern Quay", "Moon Gate"],
    sky: [0.126, 0.087, 1.92, 0.089],
    fog: 0x529bb3,
    ambient: 0x6590b0,
    sun: 0x91dcff,
    side: 0xff4a18,
    light: 0xffb657,
    night: 0.85,
    wet: 0.77,
    width: 4.7,
    banks: [6.9, -5.4, 1.28, 2.04],
  },
  japan: {
    label: "Japan",
    water: [1, 2, 7, 8, 9],
    subtitle: "Fuji Five Lakes",
    url: "/tour/japan.webp",
    districts: ["Fuji Five Lakes", "Asakawa", "Sakura Bridge"],
    sky: [0.145, 0.077, 1.91, 0.092],
    fog: 0xf9bace,
    ambient: 0xb0bddc,
    sun: 0xffd4ba,
    side: 0xff86ac,
    light: 0xffbd7f,
    night: 0.04,
    wet: 0.32,
    width: 4.25,
    banks: [7.5, -4.6, 1.3, 1.64],
  },
};
export const routeIds = Object.keys(routes);
export const vehicleList = {
  porsche: {
    name: "Porsche",
    model: "911 GT3 RS",
    color: "#c9cacc",
    height: 1.29,
    length: 4.57,
    axles: [
      [0.354, 1.24],
      [0.354, -1.211],
    ],
  },
  centenario: {
    name: "Lamborghini",
    model: "Centenario",
    color: "#ffc118",
    height: 1.15,
    length: 4.92,
    axles: [
      [0.338, 1.212],
      [0.3732, -1.4486],
    ],
    url: "/tour/centenario.glb",
  },
  laferrari: {
    name: "Ferrari",
    model: "LaFerrari",
    color: "#f22d26",
    height: 1.11,
    length: 4.7,
    axles: [
      [0.3213, 1.1428],
      [0.3571, -1.4962],
    ],
    url: "/tour/laferrari.glb",
  },
  supra: {
    name: "Toyota",
    model: "Supra Mk IV",
    color: "#f6f7ff",
    height: 1.28,
    length: 4.55,
    axles: [
      [0.361, 1.2916],
      [0.361, -1.2552],
    ],
    url: "/tour/supra.glb",
  },
};
export const cars = Object.keys(vehicleList);
export function frameAt(route, d) {
  const [A, B, start, bias] = route.banks;
  const a = (2 * tau) / size,
    b = tau / size;
  const u = a * d + start,
    v = b * d + bias;
  const x = A * Math.sin(u) + B * Math.sin(v),
    slope = A * a * Math.cos(u) + B * b * Math.cos(v);
  const offset = (gap) =>
    A * Math.sin(u + gap * a) + B * Math.sin(v + gap * b) - x - slope * gap;
  return {
    u,
    v,
    x,
    slope,
    offset,
    curvature: -A * a * a * Math.sin(u) - B * b * b * Math.sin(v),
  };
}

const textures = new Map();
function load(url) {
  if (!textures.has(url))
    textures.set(
      url,
      new TextureLoader().loadAsync(url).catch((e) => {
        textures.delete(url);
        throw e;
      }),
    );
  return textures.get(url);
}
// A tiny local subset keeps station and gate lettering legible on hardware
// without East Asian system fonts. Resolve before rasterizing the atlas.
const faces = new Map();
export function signFont(id) {
  if (!document.fonts || !(id === "china" || id === "japan")) return;
  if (!faces.has(id)) {
    const source = id === "china" ? "/tour/china.woff" : "/tour/japan.woff";
    const face = new FontFace("TourSign-" + id, `url("${source}")`, {
      weight: "700",
    });
    faces.set(
      id,
      face
        .load()
        .then((f) => document.fonts.add(f))
        .catch(() => faces.delete(id)),
    );
  }
  return faces.get(id);
}
export async function plates(id) {
  const [sky, ads, asphalt, grain, sakura] = await Promise.all([
    load(routes[id].url),
    load(id === "cyberpunk" ? "/tour/billboards.webp" : routes[id].url),
    load("/tour/asphalt.jpg"),
    load("/tour/grain.jpg"),
    load(id === "japan" ? "/tour/sakura.webp" : routes[id].url),
    signFont(id),
  ]);
  for (const t of [grain, asphalt]) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 4;
  }
  return { sky, ads, asphalt, grain, sakura };
}
export function palette(id, maps, manual) {
  const r = routes[id],
    field = (hex) =>
      new Vector3(hex >> 16, (hex >> 8) & 255, hex & 255).divideScalar(255);
  const reuse = (key, make) => {
    if (!textures.has(key)) textures.set(key, make());
    return textures.get(key);
  };
  const bank = manual
    ? [26, 4.7, tau / 1152, (tau * 5) / 2304]
    : [...r.banks.slice(0, 2), tau / 288, tau / 576];
  const weather = Object.fromEntries(
    Object.entries({
      horizon: maps.sky,
      sakura: maps.sakura,
      ads: maps.ads,
      tarmac: maps.asphalt,
      aggregate: maps.grain,
      dust: reuse("dust", noiseMap),
      letters: reuse("text-" + id, () => signs(id)),
      leaf: reuse("leaves", foliage),
      skyArea: new Vector4(...r.sky),
      air: field(r.fog),
      ambient: field(r.ambient),
      keyLight: field(r.sun),
      accent: field(r.side),
      practical: field(r.light),
      weather: new Vector4(
        routeIds.indexOf(id),
        r.night,
        r.wet,
        manual ? 9.92 : r.width,
      ),
      baking: false,
      bend: new Vector4(...bank),
      arc: new Vector4(),
      travel: 0,
      clock: 0,
      skyTurn: 0,
    }).map(([k, value]) => [k, { value }]),
  );
  return weather;
}

const signsByCity = {
  miami: [
    "The Palms",
    "O C E A N",
    "CASA DEL MAR",
    "Riviera",
    "ATLANTIC",
    "Solana",
    "EDEN",
    "SOUTH BEACH",
    "Marlin",
    "S U N D A Y",
    "CAFÉ  24",
    "OCEAN DRIVE",
    "PALACE",
    "BEACH CLUB",
    "M I A M I",
    "COLONY",
    "900",
    "SALT & LIME",
    "BISCAYNE BAY",
    "COCONUT GROVE",
    "BAYSIDE",
    "VISTA",
    "ISLAND  ✴  CLUB",
    "LUMINA",
    "H O T E L",
    "S U R F",
    "MOTEL",
    "ART DECO",
    "OCEAN",
    "ORCHID",
    "EL MAR",
    "PARADISO",
  ],
  cyberpunk: [
    "S Y N T H",
    "AEROLINK",
    "GRID • 07",
    "NOCTURNE",
    "VOLT",
    "01 / SHIFT",
    "NOVA",
    "O R B I T",
    "R A D I A L",
    "NANO",
    "CHARGE",
    "APEX",
    "HYPER",
    "// 2049",
    "IX",
    "HELIX",
    "→   →   →",
    "N / 09",
    "F R E Q",
    "ECHO",
    "AXIOM",
    "N • 003",
    "V E C T O R",
    "ZONE 6",
    "SYN",
    "09",
    "MAG",
    "OXIDE",
    "N42",
    "NODE",
    "ION",
    "2049",
  ],
  china: [
    "漓江",
    "灯火人间",
    "桂林山水",
    "月明楼",
    "山水画廊",
    "渔火",
    "清风茶馆",
    "春江客栈",
    "茶",
    "月",
    "福",
    "桂花糕",
    "山水之间",
    "酒",
    "如意",
    "花灯会",
    "龙门",
    "烟雨漓江",
    "江南",
    "明月桥",
    "平安",
    "小院",
    "山水",
    "米粉",
    "青竹",
    "茶楼",
    "锦绣",
    "江畔",
    "岁岁平安",
    "春风",
    "好运",
    "水云间",
  ],
  japan: [
    "富士山",
    "河口湖",
    "温泉",
    "山梨",
    "旅館",
    "和菓子",
    "富士見通り",
    "さくら",
    "珈琲",
    "お茶",
    "桜",
    "麺処",
    "駅",
    "湖畔",
    "自転車",
    "富士急行",
    "青空",
    "旅",
    "南口",
    "電車",
    "日本",
    "寿司",
    "花見",
    "山道",
    "FUJI  139",
    "出口",
    "注意",
    "湖畔の宿",
    "山中湖",
    "茶屋",
    "桜橋",
    "河口湖駅",
  ],
};
function signs(id) {
  const cjk = id === "china" || id === "japan";
  return texture(2048, 2048, (g) => {
    const colors = {
      miami: ["#ff5d7f", "#94f7ff", "#ffe280", "#ffbf95", "#8cf8e8"],
      cyberpunk: ["#ff2a66", "#00fffc", "#ffb30d", "#ff5eeb", "#ceff42"],
      china: ["#ffd780", "#ffdda1", "#ffb553", "#ffd894"],
      japan: ["#ffe4b5", "#fff4e3", "#fff5d5", "#ffd1c7"],
    }[id];
    signsByCity[id].forEach((s, i) => {
      const ink = colors[i % colors.length];
      g.save();
      g.translate((i % 4) * 512, Math.floor(i / 4) * 256);
      if (id === "japan" && i === 24) {
        g.fillStyle = "#123d82";
        g.fillRect(0, 0, 512, 256);
        g.strokeStyle = g.fillStyle = "#fff";
        g.lineWidth = 5;
        g.strokeRect(12, 12, 488, 232);
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = 'bold 74px "TourSign-japan",serif';
        g.fillText("河口湖", 303, 92);
        g.font = "bold 35px Arial,sans-serif";
        g.fillText("Lake Kawaguchi", 302, 164);
        g.lineWidth = 12;
        g.beginPath();
        g.moveTo(80, 211);
        g.lineTo(80, 53);
        g.moveTo(43, 102);
        g.lineTo(80, 47);
        g.lineTo(117, 102);
        g.stroke();
        g.fillStyle = "#2363ac";
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(140, 60);
        g.quadraticCurveTo(95, 60, 135, 116);
        g.quadraticCurveTo(159, 158, 181, 116);
        g.quadraticCurveTo(220, 60, 179, 60);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = "#fff";
        g.font = "bold 33px Arial,sans-serif";
        g.fillText("139", 158, 92);
        g.restore();
        return;
      }
      g.fillStyle = {
        miami: "#211c32",
        china: i % 2 ? "#6e0904" : "#221522",
        cyberpunk: "#0c0a24",
        japan: i % 3 ? "#31242d" : "#9f1a25",
      }[id];
      g.fillRect(0, 0, 512, 256);
      g.strokeStyle = ink;
      g.lineWidth = 4;
      if (cjk || i % 2 || i >= 24) {
        g.strokeRect(18, 18, 476, 220);
        g.lineWidth = 1.8;
        g.strokeRect(25, 25, 462, 206);
      } else
        for (const sign of [-1, 1])
          for (let j = 0; j < 3; j++) {
            g.fillStyle = ink;
            g.fillRect(
              44 + j * 42,
              128 + (87 - j * 10) * sign,
              424 - j * 84,
              4,
            );
          }
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.translate(256, 128);
      g.shadowColor = ink;
      g.shadowBlur = id === "cyberpunk" ? 20 : 9;
      const italic = id === "miami" && i % 3 === 0;
      if (i >= 24) {
        const word = [...s.replaceAll(" ", "")];
        const advance = 198 / word.length;
        g.font = cjk
          ? 'bold 122px "TourSign-' + id + '",serif'
          : '900 136px "Arial",sans-serif';
        g.fillStyle = ink;
        g.scale(cjk ? 2.27 : 2.85, Math.min(0.71, advance / (cjk ? 136 : 110)));
        for (const [n, char] of word.entries())
          g.fillText(
            char,
            0,
            (n - (word.length - 1) * 0.5) * (cjk ? 136 : 110),
          );
        g.restore();
        return;
      }
      g.font = cjk
        ? 'bold 151px "TourSign-' + id + '",serif'
        : italic
          ? "italic bold 88px Georgia,serif"
          : '900 82px "Inter Variable",Arial,sans-serif';
      g.scale(
        Math.min(1.3, 425 / g.measureText(s).width),
        italic ? 1.35 : 1.13,
      );
      g.fillStyle = ink;
      g.fillText(s, 0, 3);
      g.shadowBlur = 0;
      g.fillStyle = "#ffffff88";
      g.fillText(s, 0, 3);
      g.restore();
    });
  });
}

// Four alpha-cut foliage samples. Individual strips bend around their own
// midrib in 3D. Keeping frond tips and blossom clumps in one atlas lets them
// share the block's ordinary depth buffer and reflected pass.
function foliage() {
  const rand = random(3571);
  return texture(2048, 1024, (g) => {
    for (let j = 0; j < 2; j++) {
      g.save();
      g.translate(j * 1024, 0);
      g.scale(1, 0.5);
      // Draw a tapering rachis and separate pinnae. A few of the blade
      // groups bend together as they would on a windward coconut palm.
      g.beginPath();
      g.moveTo(512, 7);
      g.lineTo(490, 1009);
      g.lineTo(532, 1009);
      g.closePath();
      g.fillStyle = "#c1a254";
      g.fill();
      for (const side of [-1, 1]) {
        for (let i = 0; i < 43; i++) {
          const t = (i + 0.42 * rand()) / 43,
            base = 967 - t * 880,
            x = 512;
          const reach =
            side *
            (Math.sin(t * Math.PI) ** 0.57 * (431 - j * 55) + 21) *
            (0.81 + rand() * 0.23);
          const y = Math.max(
            13,
            base -
              39 -
              (0.15 + 0.26 * t) * Math.abs(reach) +
              51 * rand() +
              34 * Math.sin(i * 0.58),
          );
          const curl = 41 + 19 * rand();
          const thick = (0.88 + 0.37 * rand()) * (1.13 - 0.54 * t) * 17;
          g.fillStyle = `rgb(${64 + rand() * 92} ${131 + rand() * 107} ${49 + rand() * 53})`;
          g.beginPath();
          g.moveTo(x, base);
          g.quadraticCurveTo(x + 0.56 * reach, y - curl, x + reach, y);
          g.quadraticCurveTo(
            x + 0.55 * reach,
            y - curl + thick * 1.84,
            x,
            base + thick * 0.74,
          );
          g.fill();
        }
      }
      g.restore();
    }
    // Lower row: a cloud of flowers and a wild thicket. Build up the dark
    // supporting twigs first and let brighter petals pick out the outline.
    for (let j = 0; j < 2; j++) {
      g.save();
      g.translate(512 + j * 1024, 768);
      g.scale(2, 1);
      const clusters = Array.from({ length: 88 }, (_, i) => {
        const a = i * 2.39996,
          r = 185 * Math.sqrt((i + 1) / 88) * (0.64 + 0.36 * rand());
        const x = Math.cos(a) * r,
          y = Math.sin(a) * r;
        g.strokeStyle = "#514047";
        g.lineWidth = 2.7;
        g.beginPath();
        g.moveTo(3, 28);
        g.lineTo(x, y);
        g.stroke();
        return [x, y];
      });
      for (const [x, y] of clusters.sort((a, b) => b[1] - a[1])) {
        for (let i = 0; i < 126; i++) {
          const a = rand() * tau,
            r = rand() ** 0.63 * 60;
          const q = x + r * Math.cos(a),
            w = y + r * Math.sin(a);
          const l = Math.max(
            0.38,
            Math.min(
              1.04,
              0.66 + rand() * 0.34 - (0.3 * w) / 238 - 0.005 * (w - y),
            ),
          );
          g.fillStyle = j
            ? `rgb(${100 * l + rand() * 56} ${198 * l + rand() * 57} ${83 * l})`
            : `rgb(${255 * l ** 0.42} ${235 * l ** 1.6} ${241 * l})`;
          g.beginPath();
          g.ellipse(
            q,
            w,
            (1.5 + rand() * 5) * 1.5,
            (3 + rand() * 5) * 1.6,
            a,
            0,
            tau,
          );
          g.fill();
        }
      }
      g.restore();
    }
  });
}
