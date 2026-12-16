import { size } from "../tour/kit";
import "./race.css";

const $ = (id) => document.getElementById(id);
const number = new Intl.NumberFormat("en-US");
const format = (n) => number.format(n);

function dial() {
  const el = $("rev-dial");
  function point(r, i) {
    const a = ((198 + i * 16) * Math.PI) / 180;
    return [120 + Math.cos(a) * r, 140 + Math.sin(a) * r];
  }
  function arc(r, a, b) {
    return "M" + point(r, a) + " A" + r + " " + r + " 0 0 1 " + point(r, b);
  }
  let marks = `
    <path d="${arc(92, 0, 9)}" stroke="#ffffff49" stroke-width="6"/>
    <path d="${arc(92, 8, 9)}" stroke="#ff2143" stroke-width="6"/>
    <path id="revs" d="${arc(92, 0, 9)}" pathLength="9000" stroke="#fff" stroke-width="6"/>
    <path d="${arc(101, 8, 9)}" stroke="#ff2143" stroke-width="2"/>`;
  for (let j = 0; j <= 45; j++) {
    const i = j * 0.2;
    const color = i >= 8 ? "#ff3650" : "white";
    marks +=
      '<path d="M' +
      point(j % 5 ? 98 : 96, i) +
      " L" +
      point(j % 5 ? 101 : 105, i) +
      '" stroke="' +
      color +
      '" stroke-width="' +
      (j % 5 ? 1 : 2.15) +
      '"/>';
    if (j % 5 === 0) {
      const [x, y] = point(117, i);
      marks +=
        '<text x="' +
        x +
        '" y="' +
        (y + 5) +
        '" fill="' +
        (i < 8 ? "white" : "#ff4652") +
        '">' +
        i +
        "</text>";
    }
  }
  el.innerHTML = marks;
}

function radar() {
  const ctx = $("radar").getContext("2d");
  ctx.scale(2, 2);
  const shade = ctx.createRadialGradient(96, 84, 10, 96, 84, 95);
  shade.addColorStop(0, "#0c0928ab");
  shade.addColorStop(1, "#0e0b2400");
  const fade = ctx.createLinearGradient(0, 0, 0, 156);
  fade.addColorStop(0, "transparent");
  fade.addColorStop(0.18, "white");
  fade.addColorStop(0.9, "white");
  fade.addColorStop(1, "transparent");
  return (state, curve, route) => {
    const x = 96 - state.x * 1.73,
      y = 118;
    ctx.clearRect(0, 0, 192, 156);
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 192, 156);
    const shift = (state.distance * 0.92) % 35;
    ctx.save();
    ctx.translate(x, y);
    // Stations along the actual waterfront and bridge sections.
    const station = state.distance % size;
    ctx.fillStyle = "#3896ae61";
    ctx.beginPath();
    ctx.moveTo(205, -128);
    for (let d = 137; d >= -52; d -= 12) {
      const s = (station + d + size) % size;
      const coast = route.water.includes(Math.floor(s / 48));
      ctx.lineTo(
        curve(d) * 1.42 +
          (coast ? 22 : 70) +
          Math.sin((d + station) * 0.034) * 6,
        -d * 0.92,
      );
    }
    ctx.lineTo(205, 46);
    ctx.fill();
    ctx.strokeStyle = "#ebeaff52";
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    for (let j = -5; j <= 2; j++) {
      const v = j * 35 + shift;
      ctx.moveTo(-120, v);
      ctx.lineTo(128, v);
    }
    for (let k = -3; k <= 3; k++) {
      const u = k * 36;
      ctx.moveTo(u + curve(135) * 1.42, -125);
      for (let j = 136; j >= -60; j -= 12)
        ctx.lineTo(u + 1.42 * curve(j), -0.92 * j);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(curve(145) * 1.42, -133);
    for (let j = 136; j >= -60; j -= 6) ctx.lineTo(curve(j) * 1.42, -0.92 * j);
    ctx.strokeStyle = "#ffffffcc";
    ctx.lineWidth = 36;
    ctx.stroke();
    ctx.strokeStyle = "#20192e";
    ctx.lineWidth = 32;
    ctx.stroke();
    ctx.strokeStyle = "#745159";
    ctx.lineWidth = 28;
    ctx.stroke();
    ctx.strokeStyle = "#e8e1d77a";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (const { x: cx, gap } of state.cars) {
      if (gap > 134 || gap < -35) continue;
      ctx.fillStyle =
        gap < 31 && Math.abs(state.x - cx) < 2 ? "#ff3a45" : "#ffb546";
      ctx.fillRect(
        cx * 1.73 + 1.42 * curve(gap) - 2.15,
        -gap * 0.92 - 3.5,
        4.3,
        7,
      );
    }
    ctx.translate(state.x * 1.73, 0);
    ctx.rotate(state.vx * 0.032);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#1b162a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7.5, 8);
    ctx.lineTo(0, 5);
    ctx.lineTo(-7.5, 8);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 192, 156);
    ctx.globalCompositeOperation = "source-over";
  };
}
export function hud() {
  dial();
  const drawMap = radar();
  let previousMarker = -1,
    enteredAt = -Infinity;
  function set(id, value) {
    const el = $(id);
    if (el.textContent !== String(value)) el.textContent = value;
  }
  let districts;
  function district(d) {
    return districts[Math.floor((d % size) / (size / 3))];
  }
  function update(state, curve, high, cockpit, route) {
    districts = route.districts;
    const {
      distance,
      passed,
      speed,
      gear,
      rpm,
      score,
      flash,
      reward,
      chain,
      remaining,
    } = state;
    $("race").classList.toggle("inside", cockpit);
    set("district", district(distance));
    set("score", format(score));
    set("best-score", format(high));
    set("trip", (distance / 1000).toFixed(2));
    set("passes", passed);
    set("kmh", Math.round(speed));
    set("gear", gear);
    $("revs").style.strokeDasharray = Math.round(rpm) + " 9000";
    $("dash").classList.toggle("shift", rpm > 8270);
    $("combo").hidden = chain < 2;
    if (chain >= 2) {
      set("chain", "×" + chain);
      $("combo").lastElementChild.style.transform =
        "scaleX(" + remaining / 3.5 + ")";
    }
    // Keep the district cue above the vanishing point.
    const marker = distance < 106 ? -1 : Math.floor(distance / (size / 3));
    if (marker !== previousMarker) {
      previousMarker = marker;
      enteredAt = marker < 0 ? -Infinity : state.time;
    }
    const age = state.time - enteredAt;
    const welcome = age >= 0 && age < 1.55;
    const banner = $("rush");
    banner.hidden = !welcome && flash <= 0;
    if (welcome) {
      set("rush", district(distance));
      banner.style.opacity = Math.min(age * 7, 1, (1.55 - age) * 3.5);
    } else if (flash > 0) {
      set("rush", "Close pass +" + format(reward));
      banner.style.opacity = Math.min(flash * 3.3, 1);
    }
    drawMap(state, curve, route);
  }
  function results(state, best, high) {
    set("run-district", district(state.distance));
    set("run-title", state.crashed ? "Run complete" : "Paused");
    set("run-score", format(state.score) + " pts");
    set(
      "run-result",
      [
        (state.distance / 1000).toFixed(2) + " km",
        state.passed + " overtake" + (state.passed === 1 ? "" : "s"),
        state.near + " close pass" + (state.near === 1 ? "" : "es"),
      ].join("  ·  "),
    );
    set(
      "run-best",
      "Best  " + format(high) + " pts  ·  " + (best / 1000).toFixed(2) + " km",
    );
  }
  return { update, results };
}
