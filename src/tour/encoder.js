// This chunk is requested only when opening Export. CanvasSource reads
// the WebGL drawing buffer directly, so no DOM, scaling or screen capture
// enters the recording. Frames are submitted with explicit presentation times.
import {
  AudioBufferSource,
  BufferSource,
  BufferTarget,
  CanvasSource,
  EncodedAudioPacketSource,
  EncodedPacketSink,
  Input,
  MP4,
  Mp4OutputFormat,
  Output,
  WebMOutputFormat,
  canEncodeVideo,
  canEncodeAudio,
} from "mediabunny";

export async function capabilities(width, fps = 30, mixedAudio = false) {
  if (typeof VideoEncoder === "undefined" || typeof VideoFrame === "undefined")
    return null;
  const options = {
    width,
    height: (width * 16) / 9,
    frameRate: fps,
    bitrate:
      (width === 1080 ? 19_000_000 : 10_000_000) * (fps === 60 ? 1.5 : 1),
  };
  for (const codec of ["avc", "vp9", "vp8"]) {
    if (!(await canEncodeVideo(codec, options))) continue;
    const mp4 = codec === "avc";
    if (
      mixedAudio &&
      !(
        window.OfflineAudioContext &&
        (await canEncodeAudio(mp4 ? "aac" : "opus", {
          numberOfChannels: 2,
          sampleRate: 48000,
        }))
      )
    )
      continue;
    const music =
      mp4 ||
      !!(
        window.OfflineAudioContext &&
        (await canEncodeAudio("opus", {
          numberOfChannels: 2,
          sampleRate: 48000,
        }))
      );
    return { ...options, codec, mp4, music, ext: mp4 ? "mp4" : "webm" };
  }
  return null;
}

// The score is already AAC-LC. Copy the chosen span without transcoding or
// requiring a native AAC encoder (unavailable on many Linux browsers).
async function addSound(output, format, url, start, duration, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("Soundtrack unavailable");
  const bytes = await response.arrayBuffer();
  signal.throwIfAborted();
  if (format.mp4) {
    const source = new EncodedAudioPacketSource("aac");
    output.addAudioTrack(source);
    return async () => {
      const input = new Input({
        formats: [MP4],
        source: new BufferSource(bytes),
      });
      try {
        const track = await input.getPrimaryAudioTrack();
        const decoderConfig = await track.getDecoderConfig();
        const sink = new EncodedPacketSink(track);
        let offset = null;
        for await (const packet of sink.packets()) {
          if (packet.timestamp + packet.duration * 0.5 < start) continue;
          offset ??= packet.timestamp;
          const stamp = packet.timestamp - offset;
          if (stamp >= duration - 1e-6) break;
          const data = packet.clone({
            timestamp: stamp,
            duration: Math.min(packet.duration, duration - stamp),
          });
          signal.throwIfAborted();
          await source.add(data, stamp === 0 ? { decoderConfig } : undefined);
        }
        source.close();
      } finally {
        input.dispose();
      }
    };
  }
  const source = new AudioBufferSource({ codec: "opus", bitrate: 160000 });
  output.addAudioTrack(source);
  const ctx = new OfflineAudioContext(2, Math.round(duration * 48000), 48000);
  const buffer = ctx.createBufferSource();
  buffer.buffer = await ctx.decodeAudioData(bytes);
  buffer.connect(ctx.destination);
  buffer.start(0, start, duration);
  return async () => {
    await source.add(await ctx.startRendering());
    source.close();
  };
}

export async function encode({
  canvas,
  format,
  score,
  soundBuffer,
  start,
  end,
  signal,
  paint,
  advance,
}) {
  const fps = format.frameRate;
  const frames = Math.round((end - start) * fps);
  const target = new BufferTarget();
  const output = new Output({
    target,
    format: format.mp4
      ? new Mp4OutputFormat({ fastStart: "in-memory" })
      : new WebMOutputFormat(),
  });
  const video = new CanvasSource(canvas, {
    codec: format.codec,
    bitrate: format.bitrate,
    keyFrameInterval: 1,
    latencyMode: "quality",
    contentHint: "motion",
  });
  output.addVideoTrack(video, { frameRate: fps });
  try {
    let audio;
    if (soundBuffer) {
      const track = new AudioBufferSource({
        codec: format.mp4 ? "aac" : "opus",
        bitrate: 160000,
      });
      output.addAudioTrack(track);
      audio = async () => {
        await track.add(soundBuffer);
        track.close();
      };
    } else
      audio = score
        ? await addSound(output, format, score, start, frames / fps, signal)
        : null;
    signal.throwIfAborted();
    await output.start();
    if (audio) await audio();
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted();
      const keyFrame = await paint(
        start + i / fps,
        format.width,
        format.height,
        i,
      );
      signal.throwIfAborted();
      await video.add(i / fps, 1 / fps, { keyFrame });
      advance(i + 1, frames);
      // Yield for input, especially on phones where the GPU is shared
      // with the browser's compositor. No real-time frames are dropped.
      if (i % 3 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
    }
    signal.throwIfAborted();
    video.close();
    await output.finalize();
    return new Blob([target.buffer], { type: "video/" + format.ext });
  } finally {
    if (output.state === "started" || output.state === "pending")
      await output.cancel().catch(() => {});
  }
}
