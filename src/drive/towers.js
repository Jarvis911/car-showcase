import * as T from "three";
import { batch, cityVertex, haze, mesh, random, texture } from "./scenery";

// The same sheet encodes occupied rooms, shaded blinds, floor slabs and
// window mullions. Different towers have different structures over the glass.
export function windows() {
  return texture(1024, 1024, (g, w, h) => {
    const r = random(112);
    g.fillStyle = "#080919";
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      const office = r() < 0.3;
      let tint;
      for (let x = 0; x < w; x += 32) {
        if (!tint || r() < 0.5) {
          tint = r() < 0.68 ? null : r() < 0.66 ? "#ffba71" : "#b4d7ff";
        }
        const on = tint !== null;
        const brightness = r() * (on ? 0.3 : 0.1);
        const c = g.createLinearGradient(0, y, 0, y + 60);
        c.addColorStop(0, on ? tint : "#474c6a");
        c.addColorStop(0.33, on ? (r() < 0.5 ? "#fff3cc" : tint) : "#2a2a54");
        c.addColorStop(1, on ? tint : "#23243d");
        g.fillStyle = c;
        g.globalAlpha = on ? 0.72 + brightness : 0.74 + brightness;
        g.fillRect(x + 1, y + 2, 30, 56);
        g.globalAlpha = 1;
        if (on && r() < 0.72) {
          g.fillStyle = "#fff9df";
          g.fillRect(x + 1, y + 9 + r() * 6, 30, 2 + r() * 3);
        }
        if (r() < 0.52) {
          g.fillStyle = on ? "#b557384c" : "#d7e9fe23";
          const shade = r() * 42;
          g.fillRect(x + 1, y + 2, 30, shade);
          for (let k = 4; k < shade; k += 4) g.fillRect(x + 1, y + k, 30, 1);
        }
        if (!office) {
          g.fillStyle = "#23133275";
          for (let j = 0; j < 4; j++) {
            let s = r() * 19;
            g.fillRect(x + 1 + r() * 18, y + 58 - s, 4 + r() * 8, s);
          }
        } else {
          g.fillStyle = "#24203295";
          g.fillRect(x + 1, y + 37, 30, 1);
        }
        g.fillStyle = "#11112c95";
        g.fillRect(x + 1, y + 2, 1, 56);
        g.fillStyle = "#fff1e058";
        g.fillRect(x + 3, y + 2, 1, 56);
        g.fillRect(x, y + 58, 32, 1);
      }
    }
  });
}

const glassShader =
  haze +
  `
 varying vec3 p,base;varying vec2 st;
 flat varying float type; flat varying vec2 side;
 uniform sampler2D panes,noiseMap,shops;
 // Micro-edges disappear at distance, instead of sparkling when moving.
 float bar(float u,float width){
   float edge=clamp(.6*fwidth(u),.001,.28);
   return 1.-smoothstep(width-edge,width+edge,abs(fract(u+.5)-.5));
 }
 void main(){
   vec3 c=base;
   if(type>.5 && type<7.5) {
     vec2 cell=st/vec2(type==7.?2.05:1.66,type==7.?5.65:3.22);
     vec2 tex=cell/vec2(32.,16.)+floor(base.rb*39.)/vec2(32.,16.);
     vec3 room=texture2D(panes,tex).rgb;
     float light=smoothstep(.23,.66,room.r+room.b*.22);
     vec3 direction=normalize(p-cameraPosition);
     vec2 normal=vec2(side.x*-sign(p.x),side.y);
     float grazing=abs(dot(direction.xz,normal));
     vec2 r=reflect(direction.xz,normal);
     float az=r.x*.24+r.y*.32;
     float warp=sin(st.x*.47+base.b*53.)*.006+.004*cos(st.x*3.);
     vec2 reflected=vec2(az+warp,direction.y*.49);
     float skyline=texture2D(noiseMap,reflected*vec2(2.,.65)).g;
     float tower=texture2D(noiseMap,vec2(floor((az+warp)*42.)/13.,.27)).g;
     float sky=smoothstep(.52,.76,direction.y+.65*tower);
     vec3 skyColor=mix(vec3(1.,.61,.47),vec3(.49,.45,.98),smoothstep(.1,.81,direction.y));
     vec3 reflectedColor=mix(vec3(.13,.1,.24)+vec3(.46,.29,.41)*skyline,skyColor,sky);
     float sunset=exp(-abs(r.x+.055)*6.)*max(0.,-r.y);
     reflectedColor+=vec3(.56,.326,.133)*sunset;
     float floorLight=exp(-abs(p.y-6.)*.14);
     float slab=bar(cell.y,.054);
     float vertical=bar(cell.x,.032);
     float frame=max(slab,vertical);
     float pane=1.-frame;
     vec3 glass=base*.53 + reflectedColor*(.318+.364*(1.-grazing));
     glass+=.31*(room-vec3(.17,.17,.28));
     glass+=vec3(.10,.034,.042)*floorLight;
     glass+=.075*vec3(.68,.57,1.)*cos(st.x*.44+p.y*.08);
     glass=mix(glass,room*1.13+glass*.17,light*(.64+.24*grazing));
     c=mix(glass,base*.38,frame*.77);
     if(type==1.){
       c+=vec3(.47,.42,.53)*bar(cell.y-.064,.027);
       c+=vec3(.37,.47,.55)*bar(cell.x*.125,.007);
     } else if(type==2.||type==5.) {
       float band=bar(cell.y,.092);
       vec3 fascia=mix(vec3(.45,.37,.48),vec3(1.,.83,.68),.21+.6*side.y);
       if(type==5.)fascia*=vec3(.55,.65,.84);
       c=mix(c,fascia,band);
       c+=vec3(.44,.26,.13)*bar(cell.y+.074,.018);
       c=mix(c,c*.54+vec3(.08,.063,.11),bar(cell.y-.24,.127)*.66);
       c+=vec3(.17,.15,.22)*bar(cell.y-.37,.012);
     } else if(type==3.) {
       float a=(st.x+base.r*7.)/15.5;
       float b=(st.y+.6)/26.;
       float white=max(bar(a+b,.011),bar(a-b,.011));
       float glow=max(bar(a+b,.042),bar(a-b,.042));
       c=c*vec3(.84,.93,1.11)+vec3(.84,.95,1.16)*white+vec3(.17,.22,.34)*glow;
     } else if(type==4.) {
       float rib=bar(cell.x*.5,.037);
       c=mix(c,vec3(.21,.17,.27)+side.y*.33,rib);
       c+=vec3(.52,.35,.24)*bar(cell.x*.5+.029,.009);
     } else if(type==6.) {
       c+=vec3(.55,.44,.56)*bar(cell.x*.33,.011);
       c+=vec3(.36,.24,.17)*bar(cell.y*.2,.008);
     } else {
       float shift=direction.z*(1.-grazing)*1.33;
       vec2 storeUV=vec2((st.x+shift)*.044,clamp(p.y*.188,.02,.985));
       vec3 interior=texture2D(shops,storeUV).rgb;
       vec3 shop=(.58+.33*room.r)*base*mix(vec3(.46),interior+.173,.77);
       shop+=.19*reflectedColor+.095*room+.034*cos(st.x*2.);
       shop*=.59+.41*smoothstep(0.,1.9,p.y);
       c=mix(shop,vec3(.082,.067,.113),frame*.84);
       c+=vec3(.52,.41,.23)*bar(cell.y-.74,.026)*pane;
       c*=1.-.51*smoothstep(3.3,5.7,p.y);
     }
   } else if(type==8.) c*=1.39;
   else if(type==9.) c*=1.87;
   else c*=.71+.29*side.y;
   gl_FragColor=vec4(linearLight(mist(c,p)),1.);
 }`;

const palette = [
  0x334266, 0x673c62, 0x45477b, 0x414573, 0x4e4063, 0x7f6571, 0x283861,
  0x26315a,
];

// Four useful elevations per footprint, with a configurable corner radius.
// Only build the part seen from the carriageway. The rounded hotel balconies
// genuinely project out over the glass rather than being painted bands.
function contour(x, z, w, d, r, s) {
  const a = x - w / 2,
    b = x + w / 2,
    f = z + d / 2,
    k = z - d / 2;
  const steps = r > 1 ? 6 : 1;
  const path = [[s * b, f - r]];
  function corner(cx, cz, angle) {
    for (let j = 0; j <= steps; j++) {
      const t = angle + (j * Math.PI * 0.5) / steps;
      path.push([s * (cx + r * Math.cos(t)), cz + r * Math.sin(t)]);
    }
  }
  corner(b - r, f - r, 0);
  corner(a + r, f - r, Math.PI / 2);
  corner(a + r, k + r, Math.PI);
  path.push([s * (b - r), k]);
  return path;
}
function wrap(q, path, base, top, color, kind = 0, offset = 0) {
  let u = 0;
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [xx, zz] = path[i];
    const w = Math.hypot(x - xx, z - zz);
    if (w > 0.001)
      q.quad(
        [
          [x, base, z],
          [xx, base, zz],
          [xx, top, zz],
          [x, top, z],
        ],
        color,
        kind,
        w,
        top - base,
        u,
        offset,
      );
    u += w;
  }
}

function tower(q, rand, s, edge, z, w, d, floors, type, base = 5.7) {
  const x = edge + w / 2,
    h = 3.22 * floors;
  const curved = type === 2 || type === 5;
  const radius = Math.min(w, d) * (curved ? 0.38 : type === 3 ? 0.22 : 0.054);
  const tone =
    type === 3 ? 0x273265 : palette[Math.floor(rand() * palette.length)];
  const strip = [0xffd6a1, 0x92d6ff, 0xffaca0, 0xffdfbe, 0xd7bbff][
    Math.floor(rand() * 5)
  ];
  const path = contour(x, z, w, d, radius, s);
  const lid = contour(x, z, w + 0.36, d + 0.36, radius + 0.16, s);
  const top = base + h;
  wrap(q, path, base, top, tone, type);
  if (curved && edge < 35) {
    const rail = contour(x, z, w + 1.37, d + 1.37, radius + 0.64, s);
    for (let j = 1; j <= Math.min(floors, 16); j++) {
      const y = base + j * 3.22;
      wrap(q, rail, y - 0.26, y + 0.13, type === 2 ? 0xe4c1b1 : 0x617094);
      // Shaded soffits close the underside of every balcony.
      for (let i = 1; i < rail.length; i++) {
        const pt = ([x, z]) => [x, y - 0.26, z];
        q.quad(
          [pt(rail[i - 1]), pt(rail[i]), pt(path[i]), pt(path[i - 1])],
          0x49425e,
        );
      }
      if (j % 4 === 0) wrap(q, rail, y + 0.13, y + 0.21, strip, 8);
    }
  }
  if (type === 3 && floors > 14) {
    // Stepped, lit crowns and a slim spike on the high-rises.
    for (let j = 0; j < 5; j++) {
      const ring = contour(
        x,
        z,
        w * (1 - j * 0.137),
        d * (1 - j * 0.137),
        radius * (1 - j * 0.146),
        s,
      );
      const foot = top + j * 3.22;
      wrap(q, ring, foot, foot + 3.22, tone, 1);
      wrap(q, ring, foot + 3.025, foot + 3.22, 0xadddff, 8);
    }
    q.box(s * x, top + 20, z, 0.35, 18, 0.35, 0x63598a);
    q.box(s * x, top + 29, z, 0.66, 0.44, 0.66, 0xff5232, 9);
  }
  if (type === 4 || type === 6) {
    for (let i = 1; i <= 3; i++) {
      q.box(
        s * (edge + (w * i) / 4),
        base + h / 2,
        z + d / 2 + 0.17,
        0.23,
        h,
        0.36,
        0x816982,
      );
      if (i !== 2)
        q.box(
          s * (edge + (w * i) / 4),
          base + h / 2,
          z + d / 2 + 0.36,
          0.09,
          h,
          0.025,
          strip,
          8,
        );
    }
  }
  wrap(q, lid, top - 0.1, top + 0.65, 0x36304b);
  wrap(q, lid, top + 0.32, top + 0.59, strip, 8);
  if (rand() < 0.49 && type !== 3) {
    const roof = contour(x, z, w * 0.72, d * 0.71, radius * 0.67, s);
    wrap(q, roof, top, top + 3.22, 0x4a4765, 1);
    wrap(q, roof, top + 3.22, top + 3.42, strip, 9);
  }
  if (floors > 19 && rand() < 0.7) {
    const mast = 4 + rand() * 14;
    q.box(s * x, top + mast / 2, z, 0.32, mast, 0.32, 0x5f5273);
    q.box(s * x, top + mast, z, 0.34, 0.34, 0.34, 0xff5036, 9);
  }
}

function podium(q, rand, s, x, z, d, type) {
  const base = [0xfec585, 0x6e89c2, 0xe5cbee, 0xf69c7d, 0xf4cd9c, 0x79a5c4][
    type
  ];
  const trim = [0xffdb81, 0x84ddff, 0xf8efff, 0xff689c, 0xffcd85, 0x79f6ee][
    type
  ];
  const path = contour(x + 10, z, 20, d, 2.35, s);
  wrap(q, path, -0.1, 5.65, base, 7);
  const awning = contour(x + 10, z, 22, d + 1, 3, s);
  wrap(q, awning, 4.14, 4.95, 0x25213a);
  wrap(q, awning, 4.13, 4.23, trim, 9);
  wrap(q, awning, 5.03, 5.28, 0x90819f);
  q.box(s * (x + 9.3), 5.55, z, 21, 0.32, d, 0x463b56);
  for (let i = -d / 2 + 2.6; i <= d / 2 - 2; i += 5.7) {
    q.box(s * (x - 0.3), 2.13, z + i, 0.48, 4.25, 0.5, 0x39304a);
    if (rand() < 0.46)
      q.box(s * (x - 0.55), 2.24, z + i, 0.037, 3.97, 0.06, trim, 8);
  }
}

// A curated first avenue with two illuminated lattice towers and rounded
// residential blocks. Other blocks vary their setbacks, crowns and heights.
const entrance = [
  [
    [6, 2, 4],
    [4, 1, 2],
  ],
  [
    [1, 3, 2],
    [5, 4, 1],
  ],
  [
    [3, 5, 4],
    [2, 6, 2],
  ],
  [
    [2, 1, 6],
    [1, 4, 5],
  ],
];
export function towers(scene, uniforms, i) {
  const rand = random(7382 + i * 621);
  const q = batch();
  const waterfront = i >= 8 && i < 16;
  for (const s of [-1, 1]) {
    if (waterfront && s === 1) continue;
    const curb = s < 0 ? 23.5 : 16.5;
    const inner = curb + (waterfront ? rand() * 12 : 0);
    const slots = [0, 26 + rand() * 11, 59 + rand() * 10, 96];
    for (let j = 0; j < 3; j++) {
      const d = slots[j + 1] - slots[j],
        z = -slots[j] - d * 0.5;
      const type =
        entrance[i]?.[s === 1 ? 1 : 0][j] || 1 + Math.floor(rand() * 6);
      let h =
        i % 4 === 1 && j === 0
          ? 4
          : type === 3
            ? 24
            : 4 + Math.floor(rand() * (i >= 16 ? 20 : 11));
      if (i === 0 && s < 0 && j === 2) h = 12;
      if (i === 0 && s > 0 && j === 2) h = 7;
      if (i === 1 && s > 0) h = [8, 6, 11][j];
      const gap = rand() < 0.2 || j === 2 ? 8 : 1;
      const edge = inner + rand() * 3.5;
      if (!(waterfront && j === 2)) {
        podium(q, rand, s, edge, z, d - gap, Math.floor(rand() * 6));
        tower(
          q,
          rand,
          s,
          edge + 0.4 + rand() * 7,
          z,
          15 + rand() * 13,
          d - 3 - gap,
          h,
          type,
        );
      }
      if (j !== 1 || rand() < 0.6) {
        const far = inner + 33 + rand() * 33;
        tower(
          q,
          rand,
          s,
          far,
          z,
          24 + rand() * 12,
          d - 2,
          11 + Math.floor(rand() * 21),
          1 + Math.floor(rand() * 6),
          0,
        );
      }
    }
  }
  return mesh(scene, q.finish(), {
    uniforms,
    vertexShader: cityVertex,
    fragmentShader: glassShader,
    side: T.DoubleSide,
  });
}
