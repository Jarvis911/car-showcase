import { random, texture } from "./scenery";

export function palms() {
  const rand = random(132);
  return texture(2048, 1024, (g) => {
    g.lineCap = "round";
    for (let variant = 0; variant < 4; variant++) {
      g.save();
      g.translate(variant * 512, 0);
      const curve = (variant % 2 ? 1 : -1) * (28 + rand() * 57);
      for (let y = 255; y < 1024; y += 4) {
        const x = 256 + curve * Math.sin((y - 255) * 0.0027),
          w = 10 + y * 0.009;
        g.fillStyle = rand() < 0.37 ? "#6c4947" : "#533941";
        g.fillRect(x - w * 0.5, y, w, 5);
        g.fillStyle = "#311f3a";
        g.fillRect(x + w * 0.24, y, w * 0.3, 5);
        g.fillStyle = "#c59256";
        g.fillRect(x - w * 0.42, y, w * 0.19, 5);
      }
      for (let i = 0; i < 23; i++) {
        const a = i * 2.4 + variant * 0.51;
        const dx = Math.cos(a) * (145 + rand() * 88);
        const dy = 100 + Math.sin(a) * 111 - i * 5.1;
        const arch = 90 + rand() * 155 + i * 5;
        const point = (t) => [
          256 + dx * t,
          257 + dy * t - arch * t * (1 - t) * 1.44,
        ];
        const color = ["#38502f", "#41542e", "#32462f", "#202b32", "#3b5d3c"][
          Math.floor(rand() * 5)
        ];
        const light = ["#aec454", "#889834", "#b2a53b", "#829638"][variant];
        const grad = g.createLinearGradient(0, 72, 0, 324);
        grad.addColorStop(0, light);
        grad.addColorStop(0.76, color);
        grad.addColorStop(1, "#283437");
        g.strokeStyle = grad;
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(256, 257);
        for (let j = 1; j <= 40; j++) g.lineTo(...point(j / 40));
        g.stroke();
        for (let j = 2; j <= 44; j++) {
          const t = j / 45,
            [x, y] = point(t);
          for (let side of [-1, 1]) {
            const len = (21 + rand() * 56) * Math.sin(t * Math.PI) ** 0.65;
            const fall = side === 1 ? len : -len * 0.52;
            g.fillStyle = rand() < 0.16 ? color : grad;
            g.beginPath();
            g.moveTo(x, y);
            g.quadraticCurveTo(
              x + dx * 0.13,
              y + fall * 0.23,
              x + dx * 0.134 * (1 - t),
              y + fall,
            );
            g.lineTo(...point(t + 0.05));
            g.fill();
          }
        }
      }
      g.restore();
    }
  });
}

// Independent local brands on the digital billboards. Each panel is painted
// once and carried on real sign frames in the scene.
export function posters() {
  return texture(1024, 2048, (g) => {
    const names = [
      "TIDAL",
      "VICE",
      "AURORA",
      "92.1 FM",
      "OCEANA",
      "APEX",
      "SOL",
      "FLUX",
    ];
    for (let i = 0; i < 8; i++) {
      g.save();
      g.translate((i % 2) * 512, Math.floor(i / 2) * 512);
      g.beginPath();
      g.rect(0, 0, 512, 512);
      g.clip();
      const colors = [
        ["#024a87", "#50d6cb"],
        ["#531161", "#e62d87"],
        ["#d44862", "#fe965a"],
        ["#35277b", "#426bca"],
        ["#12619c", "#30ccca"],
        ["#600e4c", "#fe4536"],
        ["#a13252", "#ff9945"],
        ["#672796", "#cb3195"],
      ][i];
      const grad = g.createLinearGradient(0, 0, 180, 512);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(1, colors[1]);
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = "#fffbbb";
      if (i % 2 === 0) {
        g.beginPath();
        g.arc(i === 4 ? 319 : 235, 226, 146, 0, Math.PI * 2);
        g.fill();
        for (let j = 0; j < 11; j++) {
          g.fillStyle = colors[j % 2];
          g.beginPath();
          g.moveTo(0, 512);
          for (let x = 0; x <= 512; x += 4)
            g.lineTo(x, 231 + 18 * j + Math.sin(x * 0.016 + j * 0.4) * 23);
          g.lineTo(512, 512);
          g.fill();
        }
      } else {
        g.lineWidth = 12;
        for (let j = 0; j < 14; j++) {
          g.strokeStyle = j % 3 ? "#ffa589" : "#ffd8db";
          g.beginPath();
          g.moveTo(-20, 47 + j * 22);
          g.bezierCurveTo(
            180,
            -86 + j * 34,
            285,
            305 + j * 9,
            543,
            124 + j * 21,
          );
          g.stroke();
        }
      }
      g.font = "italic 900 90px Arial";
      g.textAlign = "center";
      g.fillStyle = "#fff";
      g.fillText(names[i], 256, 466, 480);
      g.restore();
    }
  });
}

export function boards() {
  return texture(1024, 1024, (g) => {
    for (const [i, name] of [
      "Brickell",
      "Biscayne Bay",
      "Downtown",
      "Miami River",
    ].entries()) {
      const y = (3 - i) * 256;
      g.fillStyle = "#075350";
      g.fillRect(0, y, 1024, 256);
      g.strokeStyle = "#c3efe7";
      g.lineWidth = 6;
      g.strokeRect(10, y + 10, 1004, 236);
      g.fillStyle = "white";
      g.font = "bold 88px Arial";
      g.textAlign = "center";
      g.fillText(name, 512, y + 112, 900);
      g.lineWidth = 12;
      for (const x of [256, 768]) {
        g.beginPath();
        g.moveTo(x, y + 145);
        g.lineTo(x, y + 213);
        g.moveTo(x - 39, y + 177);
        g.lineTo(x, y + 213);
        g.lineTo(x + 39, y + 177);
        g.stroke();
      }
    }
  });
}

export function trainWindows() {
  const rand = random(811);
  return texture(1024, 256, (g, w, h) => {
    g.fillStyle = "#18243f";
    g.fillRect(0, 0, w, h);
    const grad = g.createLinearGradient(0, 37, 0, 165);
    grad.addColorStop(0, "#ffffdf");
    grad.addColorStop(0.58, "#ffe7ab");
    grad.addColorStop(1, "#bf7570");
    for (let j = 0; j < 10; j++) {
      const x = 26 + 98 * j;
      g.fillStyle = grad;
      g.fillRect(x, 40, 90, 126);
      g.fillStyle = "#fff";
      g.fillRect(x, 43, 90, 7);
      g.fillStyle = "#534451";
      if (j === 1 || j === 7) g.fillRect(x + 40, 27, 8, 142);
      if (rand() > 0.29) {
        const dx = x + 14 + rand() * 52;
        g.beginPath();
        g.arc(dx, 116, 11, 0, 7);
        g.fill();
        g.beginPath();
        g.ellipse(dx, 162, 20, 36, 0, 0, 7);
        g.fill();
      }
    }
    g.fillStyle = "#ebedff";
    g.fillRect(8, 166, w - 16, 85);
    g.fillStyle = "#23bcc5";
    g.fillRect(8, 178, w - 16, 55);
    g.fillStyle = "#e9ecff";
    g.fillRect(7, 4, w - 14, 21);
    g.fillStyle = "#72fff9";
    g.fillRect(7, 237, w - 14, 6);
  });
}

// Glass-fronted restaurants, boutiques and hotel lobbies. Parallax between
// this interior layer and the exterior columns is handled in the shader.
export function interiors() {
  const r = random(1751);
  return texture(2048, 512, (g, w, h) => {
    const marble = g.createLinearGradient(0, 0, 0, h);
    marble.addColorStop(0, "#43263f");
    marble.addColorStop(0.24, "#f1b78d");
    marble.addColorStop(0.74, "#efa172");
    marble.addColorStop(1, "#fcdfad");
    g.fillStyle = marble;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16; i++) {
      const x = i * 128;
      g.fillStyle = i % 3 === 1 ? "#553041" : "#ce8672";
      g.fillRect(x, 172, 117, 216);
      for (let k = 0; k < 6; k++) {
        g.fillStyle = "#43213d";
        g.fillRect(x, 211 + k * 29, 118, 5);
        for (let j = 0; j < 9; j++) {
          const h = 7 + r() * 17;
          g.fillStyle = r() > 0.4 ? "#fee1a5" : "#a45349";
          g.fillRect(x + 2 + 12 * j, 211 + k * 29 - h, 6 + r() * 5, h);
        }
      }
      g.fillStyle = "#664c58";
      g.fillRect(x + 118, 102, 13, 285);
      g.fillStyle = "#ffdf99";
      g.fillRect(x + 114, 135, 4, 260);
    }
    for (let k = 0; k < 12; k++) {
      const x = (k * w) / 12;
      g.fillStyle = "#160e27";
      g.fillRect(x, 24, 5, 133);
      g.fillStyle = "#51233c";
      g.beginPath();
      g.arc(x, 179, 37, Math.PI, 2 * Math.PI);
      g.fill();
      g.fillStyle = "#ffffeb";
      g.fillRect(x - 32, 179, 64, 6);
      const glow = g.createRadialGradient(x, 191, 12, x, 191, 88);
      glow.addColorStop(0, "#fffac6e4");
      glow.addColorStop(1, "#fff0c600");
      g.fillStyle = glow;
      g.fillRect(x - 94, 113, 188, 185);
      g.fillStyle = "#412638";
      g.fillRect(x - 63, 348, 128, 14);
      g.fillRect(x - 6, 360, 12, 63);
      for (const side of [-1, 1]) {
        g.fillStyle = "#522138";
        g.fillRect(x + side * 67 - 11, 314, 23, 108);
        g.fillRect(x + side * 46 - 21, 376, 40, 13);
      }
    }
    g.fillStyle = "#693443";
    g.fillRect(0, 118, w, 17);
    g.fillStyle = "#fff8c6";
    g.fillRect(0, 113, w, 6);
    for (let i = 0; i < 7; i++) {
      const x = 180 + i * 294;
      g.fillStyle = "#783647";
      g.fillRect(x - 29, 362, 58, 71);
      g.strokeStyle = "#373732";
      g.lineWidth = 15;
      g.lineCap = "round";
      for (let j = 0; j < 16; j++) {
        g.beginPath();
        g.moveTo(x, 369);
        g.quadraticCurveTo(
          x + (r() - 0.5) * 39,
          273,
          x + (r() - 0.5) * 126,
          303 - r() * 72,
        );
        g.stroke();
      }
    }
  });
}
