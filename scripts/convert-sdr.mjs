#!/usr/bin/env node
/**
 * Cross-platform HDR -> SDR (bt709) converter for Styles 2, 3, and 4.
 * Automatically uses macOS `avconvert` (Apple ColorSync) when available,
 * and falls back to FFmpeg SDR conversion on Windows and Linux.
 *
 * Usage:
 *   node scripts/convert-sdr.mjs <input> <output>
 */
import { existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { argv, exit, platform } from "node:process";

const args = argv.slice(2);
if (args.length < 2 || args.includes("--help") || args.includes("-h")) {
  console.log("Usage: node scripts/convert-sdr.mjs <input> <output>");
  exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
}

const inPath = resolve(args[0]);
const outPath = resolve(args[1]);

if (!existsSync(inPath)) {
  console.error(`Input file not found: ${inPath}`);
  exit(1);
}

// Probe colour metadata
const probe = spawnSync(
  "ffprobe",
  [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "stream=color_space,color_transfer",
    "-of", "json",
    inPath,
  ],
  { encoding: "utf8" }
);
const stream = JSON.parse(probe.stdout || "{}").streams?.[0] || {};
const isHdr =
  stream.color_transfer === "arib-std-b67" ||
  stream.color_transfer === "smpte2084" ||
  stream.color_space === "bt2020nc";

const hasAvconvert = platform === "darwin" && existsSync("/usr/bin/avconvert");

if (isHdr && hasAvconvert) {
  console.log("[convert-sdr] macOS detected: using native Apple ColorSync (avconvert)...");
  const res = spawnSync(
    "/usr/bin/avconvert",
    ["-p", "Preset1920x1080", "-s", inPath, "-o", outPath],
    { stdio: "inherit" }
  );
  exit(res.status ?? 1);
}

if (isHdr) {
  console.log(`[convert-sdr] ${platform} detected (no avconvert): using FFmpeg HDR->bt709 SDR fallback...`);
  const res = spawnSync(
    "ffmpeg",
    [
      "-y", "-hide_banner",
      "-i", inPath,
      "-vf", "colorspace=all=bt709:iall=bt2020:itrc=bt2020-10:trc=bt709:format=yuv420p",
      "-c:v", "libx264", "-crf", "16", "-preset", "medium",
      "-pix_fmt", "yuv420p",
      "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
      "-c:a", "copy",
      outPath,
    ],
    { stdio: "inherit" }
  );
  exit(res.status ?? 1);
}

console.log("[convert-sdr] Source is already SDR (bt709); normalizing container without tone-mapping...");
const res = spawnSync(
  "ffmpeg",
  [
    "-y", "-hide_banner",
    "-i", inPath,
    "-c:v", "libx264", "-crf", "16", "-preset", "medium",
    "-pix_fmt", "yuv420p",
    "-c:a", "copy",
    outPath,
  ],
  { stdio: "inherit" }
);
exit(res.status ?? 1);
