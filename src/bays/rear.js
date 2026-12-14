import { kit, up } from "../engine/parts.js";
import { sides, child, hose, filler, coolingFan } from "./hardware.js";

export function rearBay(body, lid, m, fans) {
  const k = kit(body, m);
  // The heat shield follows the upper edge of the bumper below the lamp strip.
  k.box(m.black, [0, 563, -1644], [1160, 485, 68], 22);
  k.box(m.iron, [0, 557, -2081], [710, 256, 26], 9);
  k.box(m.black, [0, 686, -2066], [711, 26, 34], 10);

  for (const s of sides) {
    const P = (x, y, z) => [s * x, y, -z];
    k.box(m.black, P(213, 721, 2063), [285, 63, 32], 9);
    k.box(m.iron, P(213, 754, 2064), [285, 9, 17], 4);
    for (let i = 0; i < 6; i++) k.bolt(P(86 + 51 * i, 758, 2064), up, 4.8);
    // Moulded side infill, cable trough and rubber seal below each quarter panel.
    k.box(m.black, P(546, 707, 1850), [148, 132, 167], 30);
    k.box(m.iron, P(538, 768, 1873), [114, 13, 112], 6);
    for (let j = -3; j <= 3; j++)
      k.box(m.polymer, P(538, 777, 1873 + j * 14), [93, 13, 8], 3);
    k.pipe(
      m.rubber,
      11,
      [
        P(495, 789, 1801),
        P(562, 797, 1846),
        P(604, 776, 1869),
        P(577, 767, 1911),
        P(523, 755, 1946),
        P(448, 751, 1973),
      ],
      26,
    );
    for (const x of [500, 573]) k.bolt(P(x, 777, 1918), up, 5);
    k.box(m.black, P(485, 620, 1817), [107, 320, 300], 26);
    k.box(m.polymer, P(440, 781, 1867), [126, 64, 258], 23);
    k.box(m.iron, P(433, 812, 1864), [116, 9, 252], 4);
    k.box(m.black, P(431, 724, 1961), [122, 33, 65], 16);
    for (const z of [1770, 1852, 1929, 1982]) k.bolt(P(477, 818, z), up, 5);
    for (let j = 0; j < 7; j++)
      k.box(m.black, P(432, 818, 1923 + j * 11), [56, 5, 6], 2);
    k.cyl(m.black, P(418, 818, 1850), 53, 38);
    filler(k, m, P(418, 861, 1850), 36, s < 0 ? m.blue : m.gold);
    hose(
      k,
      m,
      [
        P(409, 833, 1875),
        P(370, 828, 1913),
        P(335, 797, 1980),
        P(321, 722, 2015),
        P(263, 678, 2010),
      ],
      13,
      [[0.19, 0.52]],
    );
    const line = k.pipe(
      m.steel,
      6,
      [
        P(469, 807, 1986),
        P(445, 814, 2002),
        P(376, 783, 2041),
        P(318, 727, 2052),
        P(266, 655, 2030),
      ],
      26,
    );
    for (const t of [0.08, 0.45, 0.86]) k.band(m.alloy, line, t, 8, 10);
    k.box(m.black, P(350, 815, 1773), [67, 51, 68], 7);
    k.box(m.polymer, P(350, 819, 1808), [58, 37, 19], 4);
    k.box(m.red, P(350, 839, 1810), [26, 6, 10], 2);
    for (let j = -2; j <= 2; j++)
      k.pipe(
        [m.wire, m.rubber, m.teal, m.black, m.brass][j + 2],
        2.3,
        [
          P(350 + j * 7, 818, 1817),
          P(347 + j * 7, 819, 1850),
          P(329 + j * 4, 782, 1890),
          P(318 + j * 3, 732, 1900),
        ],
        14,
        7,
      );
    k.box(m.alloy, P(342, 812, 1856), [48, 11, 8], 2, [0, 0, -s * 0.19]);
    k.box(m.cast, P(413, 817, 1754), [49, 20, 61], 5);
    k.bolt(P(427, 828, 1739));
    k.bolt(P(427, 828, 1771));
    k.pipe(m.rubber, 10, [
      P(487, 799, 1790),
      P(503, 818, 1888),
      P(468, 797, 1973),
      P(354, 746, 2028),
      P(297, 727, 2058),
    ]);
    for (const z of [1728, 1770, 1812])
      k.box(m.iron, P(301, 760, z), [24, 50, 24], 5);
  }
  k.finish();
  // Fan cassette fixed to the underside of the raised deck.
  const pack = child(lid, [0, -114, -185], Math.PI - 0.135);
  const shroud = kit(pack, m);
  shroud.box(m.black, [0, -33, 0], [795, 64, 269], 23);
  shroud.box(m.iron, [0, -3, 0], [782, 17, 246], 8);
  for (const s of sides) {
    const x = s * 173;
    shroud.cyl(m.void, [x, 6, 0], 111, 12, undefined, 52);
    fans.push(coolingFan(pack, m, [x, 25, 0], 103));
    for (const h of sides) {
      shroud.strut(m.black, [s * 69, 7, h * 91], [s * 310, 7, h * 101], 9);
      for (const dx of [64, 307, 366]) shroud.bolt([s * dx, 14, h * 94], up, 6);
    }
    shroud.box(m.black, [s * 330, 9, 0], [71, 36, 134], 6);
    for (let i = -4; i <= 4; i++)
      shroud.box(m.polymer, [s * 330, 28, i * 13], [57, 7, 6], 2);
    for (const f of sides)
      shroud.pipe(f === 1 ? m.wire : m.rubber, 3.5, [
        [x - 43, 25, -103],
        [x, 26, -115 + f * 4],
        [s * 293, 25, -115 + f * 4],
        [s * 338, 25, -68],
      ]);
    shroud.box(m.rubber, [s * 330, 18, -70], [35, 24, 24], 4);
  }
  for (let j = -3; j <= 3; j++)
    shroud.box(m.black, [j * 11, 12, 0], [6, 14, 202], 2);
  shroud.finish();
}
