import { credit, tourCredit } from "./credits";
import { routes, vehicleList } from "./palettes";
import { tourDuration, worldCut } from "./world-cut";
import { take, marks, length } from "./timeline";

const tourTrack = "/tour/afterglow-tour.m4a";
export const trackURL = "/tour/afterglow.m4a";
const $ = (id) => document.getElementById(id);
function durationRange(id, car, lens, stamp) {
  const duration = $("export-duration").value;
  if (duration === "tour") return [0, tourDuration];
  if (duration === "full") return [0, length];
  if (duration === "custom")
    return [$("trim-start").valueAsNumber, $("trim-end").valueAsNumber];
  const { cutIndex } = take(id, car, lens, stamp);
  return [marks[cutIndex], marks[cutIndex + 1]];
}
function description(done, count, started) {
  const pct = Math.round((done / count) * 100);
  const remaining = Math.ceil(
    (((performance.now() - started) / 1000) * (count - done)) / done,
  );
  const eta =
    done < 8
      ? ""
      : remaining >= 60
        ? " · about " + Math.ceil(remaining / 60) + " min left"
        : " · " + remaining + " s left";
  return done < count
    ? `${pct}% · ${done} of ${count} frames${eta}`
    : "Finishing file…";
}
export function exportPanel({ renderer, stage, modalState }) {
  const sheet = $("export-sheet"),
    startButton = $("export-start"),
    info = $("export-format");
  const download = $("export-download"),
    message = $("export-message"),
    frame = $("frame-count");
  const sound = $("export-sound"),
    size = $("export-size"),
    fps = $("export-fps");
  const duration = $("export-duration"),
    trim = $("export-trim");
  const from = $("trim-start"),
    until = $("trim-end");
  let format,
    id,
    vehicle,
    lens,
    time,
    task,
    video,
    generation = 0,
    errorCheck = 0;
  const dismiss = sheet.querySelector("[data-dismiss]"),
    preview = $("export-preview");
  // Keep one completed file in this tab. Closing Export, cancelling a
  // replacement or changing cars must never throw the last take away.
  let lastFile;
  function status(mode) {
    for (const name of ["settings", "progress", "result"])
      $("export-" + name).hidden = name !== mode;
    dismiss.hidden = mode === "progress";
    message.hidden = true;
    $("export-last").hidden = !lastFile;
    sheet.scrollTop = 0;
  }
  function clearLink() {
    if (video) {
      const player = preview.querySelector("video");
      if (player) {
        player.pause();
        player.removeAttribute("src");
        player.load();
      }
      preview.replaceChildren();
      URL.revokeObjectURL(download.href);
      download.removeAttribute("href");
      video = null;
    }
  }
  function warn(text) {
    message.hidden = false;
    message.textContent = text;
  }
  function summary() {
    const tour = duration.value === "tour";
    $("export-summary").textContent = tour
      ? "Four locations · Four cars · 16 shots"
      : routes[id].label +
        " · " +
        vehicleList[vehicle].name +
        " " +
        vehicleList[vehicle].model;
    $("world-places").hidden = !tour;
    sound.options[0].textContent = tour
      ? "Phonk + engines"
      : "Afterglow · Phonk";
    $("export-still").hidden = tour;
    $("copy-credit").textContent = tour ? "Copy credits" : "Copy credit";
    $("credit-text").value = tour ? tourCredit() : credit(vehicle);
    $("credit-text").hidden = true;
  }
  function settings() {
    const custom = duration.value === "custom";
    trim.hidden = !custom;
    if (!format) return;
    const [start, end] = durationRange(id, vehicle, lens, time);
    const valid =
      !custom ||
      (from.validity.valid && until.validity.valid && end - start > 0.09999);
    const seconds =
      Math.round((end - start) * format.frameRate) / format.frameRate;
    info.textContent = valid
      ? [
          format.ext.toUpperCase(),
          format.frameRate + " fps",
          "9:16",
          Number(seconds.toFixed(2)) + " s",
          sound.value === "music" ? "With sound" : "Silent",
        ].join(" · ")
      : "Select at least 0.1 s between 0 and 15 seconds.";
    startButton.disabled = !valid;
  }
  async function check() {
    const token = ++errorCheck;
    startButton.disabled = true;
    info.textContent = "Checking video support…";
    sound.disabled = true;
    format = null;
    try {
      const { capabilities } = await import("./encoder");
      const result = await capabilities(Number(size.value), Number(fps.value));
      if (token !== errorCheck) return;
      format = result;
    } catch (error) {
      console.warn("Video support check unavailable", error);
    }
    if (token !== errorCheck) return;
    const worldOption = duration.querySelector('[value="tour"]');
    worldOption.disabled = !format;
    if (format) {
      sound.disabled = !format.music;
      if (!format.music) sound.value = "silent";
      settings();
    } else {
      if (duration.value === "tour") {
        duration.value = "full";
        summary();
        trim.hidden = true;
      }
      info.textContent =
        "This browser can save a still. For video, try 720p at 30 fps or use a recent version of Chrome or Safari on HTTPS.";
    }
  }
  function open(location, model, angle, stamp) {
    if (sheet.open) return;
    id = location;
    vehicle = model;
    lens = angle;
    time = stamp;
    generation++;
    modalState(true);
    const selection = duration.querySelector('[value="shot"]');
    selection.disabled = lens !== "auto";
    if (
      duration.value === "tour" ||
      (selection.disabled && duration.value === "shot")
    )
      duration.value = "full";
    summary();
    from.value = Math.min(time, length - 0.1).toFixed(2);
    until.value = Math.min(time + 3.75, length).toFixed(2);
    trim.hidden = duration.value !== "custom";
    if (!selection.disabled) {
      const i = take(id, vehicle, lens, time).cutIndex;
      selection.textContent =
        "Shot " +
        (i + 1) +
        " · " +
        Number((marks[i + 1] - marks[i]).toFixed(2)) +
        " s";
    }
    status("settings");
    check();
    sheet.showModal();
  }
  function close() {
    generation++;
    errorCheck++;
    task?.abort();
    task = null;
    document.body.classList.remove("render-output");
    clearLink();
    if (sheet.open) sheet.close();
    modalState(false);
  }
  function finish(blob, name, still) {
    if (!blob?.size) throw Error("Empty output");
    lastFile = {
      file: new File([blob], name, { type: blob.type }),
      still,
      summary: $("export-summary").textContent,
      attribution: $("credit-text").value,
      tour: duration.value === "tour",
    };
    review();
  }
  function review() {
    if (!lastFile || !sheet.open) return;
    const { file, still, summary, attribution, tour } = lastFile;
    clearLink();
    video = file;
    $("export-summary").textContent = summary;
    $("credit-text").value = attribution;
    $("credit-text").hidden = true;
    $("copy-credit").textContent = tour ? "Copy credits" : "Copy credit";
    download.href = URL.createObjectURL(video);
    const media = document.createElement(still ? "img" : "video");
    if (still) media.alt = summary;
    else {
      media.controls = true;
      media.playsInline = true;
      media.loop = true;
      media.preload = "auto";
      media.setAttribute("aria-label", "Preview of " + summary);
    }
    media.onerror = () => {
      if (media.parentNode === preview)
        warn(
          "Preview unavailable here. Save the file to open it in a media player.",
        );
    };
    media.src = download.href;
    preview.replaceChildren(media);
    download.download = video.name;
    download.lastChild.textContent = still ? "Save photo" : "Save video";
    $("export-name").textContent =
      video.name + " · " + (video.size / 1e6).toFixed(1) + " MB";
    try {
      $("export-share").hidden = !navigator.canShare?.({ files: [video] });
    } catch {
      $("export-share").hidden = true;
    }
    $("export-share").lastChild.textContent = still
      ? "Share photo"
      : "Share video";
    status("result");
    download.focus({ preventScroll: true });
  }
  function name() {
    return id + "-" + vehicle + "-" + lens;
  }
  async function run(still = false) {
    if (task || !sheet.open || (!still && (!format || startButton.disabled)))
      return;
    const attempt = ++generation,
      controller = new AbortController();
    task = controller;
    const { signal } = controller;
    status("progress");
    frame.max = 1;
    frame.value = 0;
    $("export-percent").textContent = still
      ? "Rendering still…"
      : "Preparing video…";
    $("export-stop").focus({ preventScroll: true });
    let lock;
    try {
      const canvas = renderer.domElement;
      if (!still && navigator.wakeLock)
        lock = await navigator.wakeLock.request("screen").catch(() => null);
      signal.throwIfAborted();
      if (still) {
        const width = Number(size.value);
        document.body.classList.add("render-output");
        stage.shoot(time, lens, width, (width * 16) / 9, true);
        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/png"),
        );
        signal.throwIfAborted();
        finish(blob, name() + "-" + time.toFixed(2) + ".png", true);
      } else {
        const { encode } = await import("./encoder");
        const [start, end] = durationRange(id, vehicle, lens, time);
        const started = performance.now();
        const edit =
          duration.value === "tour" ? worldCut(format.frameRate) : null;
        const score =
          sound.value === "music" ? (edit ? tourTrack : trackURL) : null;
        let prior,
          place = id,
          model = vehicle,
          blob;
        try {
          blob = await encode({
            canvas,
            format,
            start,
            end,
            signal,
            score,
            async paint(t, w, h, i) {
              signal.throwIfAborted();
              if (!i) document.body.classList.add("render-output");
              if (edit) {
                const shot = edit[i];
                if (shot.route !== place || shot.vehicle !== model) {
                  place = shot.route;
                  model = shot.vehicle;
                  const ready = await stage.load(place, model, false);
                  signal.throwIfAborted();
                  if (!ready) throw Error("Location changed during export");
                }
                stage.shoot(shot.frame / 60, shot.lens, w, h, true);
                return shot.key;
              }
              const cut = stage.shoot(t, lens, w, h, true).cutIndex;
              const key = lens === "auto" && cut !== prior;
              prior = cut;
              return key;
            },
            advance(i, n) {
              if (signal.aborted) return;
              frame.max = n;
              frame.value = i;
              $("export-percent").textContent = description(i, n, started);
            },
          });
        } finally {
          // A render can be cancelled on any route. Put the exact selected
          // setup back unless navigation already took over the stage.
          if (attempt === generation && (place !== id || model !== vehicle)) {
            $("export-percent").textContent = "Restoring preview…";
            await stage.load(id, vehicle, false);
          }
        }
        signal.throwIfAborted();
        const range =
          end - start < length
            ? "-" + start.toFixed(2) + "-" + end.toFixed(2)
            : "";
        finish(
          blob,
          (edit ? "World-Tour" : name()) +
            range +
            "-" +
            format.frameRate +
            "fps." +
            format.ext,
          false,
        );
      }
    } catch (error) {
      if (attempt !== generation) return;
      status("settings");
      if (!signal.aborted) {
        console.warn("Export failed", error);
        warn(
          still
            ? "Couldn’t save this frame. Try the smaller size."
            : "Couldn’t finish the video. Try 720p or a silent export.",
        );
      }
    } finally {
      lock?.release().catch(() => {});
      if (attempt === generation) {
        task = null;
        // Restore the preview aspect when the sheet closes.
        modalState(true);
      }
    }
  }
  sound.onchange = settings;
  size.onchange = fps.onchange = check;
  duration.onchange = () => {
    summary();
    settings();
  };
  from.oninput = until.oninput = settings;
  startButton.onclick = () => run(false);
  $("export-still").onclick = () => run(true);
  $("export-last").onclick = review;
  $("export-again").onclick = () => {
    clearLink();
    summary();
    status("settings");
    check();
    size.focus({ preventScroll: true });
  };
  $("export-stop").onclick = () => task?.abort();
  $("export-share").onclick = async () => {
    if (!video) return;
    try {
      await navigator.share({ files: [video] });
    } catch (error) {
      if (error.name !== "AbortError")
        warn("Sharing is unavailable here. Save the file instead.");
    }
  };
  $("copy-credit").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("credit-text").value);
      $("copy-credit").textContent = "Copied";
    } catch {
      const box = $("credit-text");
      box.hidden = false;
      box.select();
    }
  };
  dismiss.onclick = close;
  sheet.oncancel = (e) => {
    e.preventDefault();
    task ? task.abort() : close();
  };
  sheet.onclick = (e) => {
    if (e.target !== sheet || task) return;
    const r = sheet.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      close();
  };
  return {
    open,
    close,
    get busy() {
      return !!task;
    },
    get last() {
      return lastFile?.file;
    },
  };
}
