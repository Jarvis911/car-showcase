import { credit } from "../src/tour/credits.js";
const $ = (id) => document.getElementById(id);

export function exportPanel({ circuit, canvas, lock, restore }) {
  const dlg = $("exporter"),
    link = $("download"),
    msg = $("exportStatus"),
    meter = $("renderProgress");
  let job,
    objectUrl,
    closing = false;
  const caption = credit("porsche");
  $("sourceCredit").textContent = caption;
  $("modelCredit").ontoggle = () => {
    if ($("modelCredit").open)
      $("modelCredit").scrollIntoView({ block: "nearest" });
  };
  $("copyCredit").onclick = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      $("copyCredit").textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("sourceCredit"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      $("copyCredit").textContent = "Select Copy to save the credit";
    }
  };
  function forget() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = null;
    link.removeAttribute("href");
    link.hidden = true;
  }
  function refresh() {
    $("options").hidden = !!job || !!objectUrl;
    $("exportStart").hidden = !!job || !!objectUrl;
    $("cancelExport").hidden = meter.hidden = !job;
    $("voicebox").hidden = $("mix").value !== "voice";
  }
  function cancel() {
    if (!job) return;
    msg.textContent = "Stopping…";
    job.abort();
  }
  $("save").onclick = () => {
    if (job || dlg.open) return;
    closing = false;
    forget();
    msg.textContent = "";
    lock();
    refresh();
    $("modelCredit").open = false;
    $("copyCredit").textContent = "Copy credit";
    dlg.showModal();
  };
  $("mix").onchange = refresh;
  $("closeExport").onclick = () => {
    if (job) {
      closing = true;
      cancel();
    } else dlg.close();
  };
  dlg.oncancel = (e) => {
    if (job) {
      e.preventDefault();
      closing = true;
      cancel();
    }
  };
  dlg.onclose = () => {
    forget();
    restore();
  };
  $("cancelExport").onclick = cancel;
  $("exportStart").onclick = async () => {
    const mix = $("mix").value,
      voiceFile = $("voicefile").files[0];
    if (job) return;
    if (mix === "voice" && !voiceFile) {
      msg.textContent = "Choose your voice recording first.";
      return;
    }
    job = new AbortController();
    refresh();
    meter.value = 0;
    msg.textContent = "Preparing export…";
    try {
      const { renderFilm } = await import("./film.js");
      const result = await renderFilm({
        canvas,
        circuit,
        cut: $("cut").value,
        width: Number($("resolution").value),
        mix,
        voiceFile,
        signal: job.signal,
        progress(value, status) {
          meter.value = value;
          msg.textContent = status;
        },
      });
      job.signal.throwIfAborted();
      objectUrl = URL.createObjectURL(result.blob);
      link.href = objectUrl;
      link.download = result.name;
      msg.textContent =
        "Ready · " +
        result.name +
        " · " +
        (result.blob.size / 1e6).toFixed(1) +
        " MB";
    } catch (err) {
      msg.textContent = job.signal.aborted
        ? "Export canceled."
        : err.message || "Export failed. Try 720p.";
    } finally {
      job = null;
      refresh();
      if (closing) dlg.close();
    }
  };
}
