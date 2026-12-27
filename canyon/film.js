import { encode, capabilities } from "../src/tour/encoder.js";
import { filmSound } from "./audio.js";
import { stageAt, stages, duration } from "./track.js";

function titles(ctx, w, t, { rank, p }) {
  const [, title, copy] = stages[stageAt(t)];
  const unit = w / 432;
  ctx.save();
  ctx.scale(unit, unit);
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "#200e03c9";
  ctx.shadowBlur = 10 * unit;
  ctx.shadowOffsetY = 2 * unit;
  ctx.font = '890 33px "Inter Variable", sans-serif';
  ctx.letterSpacing = "-1.4px";
  ctx.fillText(title, 20, 118, 370);
  ctx.font = '690 16px "Inter Variable", sans-serif';
  ctx.letterSpacing = "-.44px";
  ctx.fillText(copy, 21, 143, 375);
  ctx.font = 'italic 850 32px "Inter Variable", sans-serif';
  ctx.fillText(rank + (["th", "st", "nd", "rd"][rank] || "th"), 21, 628);
  ctx.textAlign = "right";
  ctx.font = 'italic 790 19px "Inter Variable", sans-serif';
  ctx.fillText(Math.round(p.speed * 2.23694) + " mph", 378, 628);
  ctx.restore();
}
export async function renderFilm({
  circuit,
  canvas,
  cut,
  width,
  mix,
  voiceFile,
  progress,
  signal,
  span,
}) {
  const story = cut === "breakdown";
  const [start, end] = span ?? (cut === "nitro" ? [33, 41] : [0, duration]);
  const format = await capabilities(width, 30, mix !== "silent");
  if (!format)
    throw Error(
      mix === "silent"
        ? "Video export needs WebCodecs. Open this link in a current version of Chrome or Edge."
        : "Audio encoding is unavailable here. Try Silent or use Chrome on a computer.",
    );
  await document.fonts.ready;
  signal.throwIfAborted();
  progress(
    0,
    format.ext.toUpperCase() +
      " · Preparing " +
      (mix === "silent" ? "frames" : "sound"),
  );
  const soundBuffer =
    mix === "silent"
      ? null
      : await filmSound(
          start,
          end,
          story,
          mix === "voice" ? voiceFile : null,
          signal,
        );
  signal.throwIfAborted();
  const output = document.createElement("canvas");
  output.width = width;
  output.height = format.height;
  const ctx = output.getContext("2d", { alpha: false });
  circuit.resize(width, output.height, true);
  const blob = await encode({
    canvas: output,
    format,
    start,
    end,
    signal,
    soundBuffer,
    paint(time, w, h, i) {
      if (canvas.getContext("webgl2")?.isContextLost())
        throw Error("Graphics interrupted. Try 720p after reloading.");
      const state = circuit.draw(time, story, null, !i);
      ctx.drawImage(canvas, 0, 0);
      if (story) titles(ctx, w, time, state);
      return i === 0 || (story && stageAt(time) !== stageAt(time - 1 / 30));
    },
    advance(i, n) {
      if (i === 1 || i === n || i % 3 === 0)
        progress(
          i / n,
          "Rendering " +
            format.ext.toUpperCase() +
            " · " +
            Math.floor((100 * i) / n) +
            "%",
        );
    },
  });
  return { blob, name: "Dustwake-" + cut + "-" + width + "p." + format.ext };
}
