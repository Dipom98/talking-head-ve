#!/usr/bin/env node
/**
 * One-command project preflight for talking-head videos.
 * Creates folders, probes raw .mov, runs local transcription, silence/mistake EDL,
 * extracts a single 2x2 framing grid (raw_grid.jpg), and queries Freesound CC0 music.
 *
 * Usage:
 *   node scripts/prep-project.mjs <raw.mov> <slug> [--mood "ambient chill minimal"]
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { argv, exit } from "node:process";

const args = argv.slice(2);
if (args.length < 2 || args.includes("--help") || args.includes("-h")) {
  console.log('Usage: node scripts/prep-project.mjs <raw.mov> <slug> [--mood "ambient minimal chill"]');
  exit(args.length < 2 ? 1 : 0);
}

const rawPath = resolve(args[0]);
const slug = args[1];
let mood = "warm ambient minimal documentary";
for (let i = 2; i < args.length; i++) {
  if (args[i] === "--mood" && args[i + 1]) mood = args[++i];
}

if (!existsSync(rawPath)) {
  console.error(`Source file not found: ${rawPath}`);
  exit(1);
}

const root = resolve(".");
const projDir = resolve(root, "video-projects", slug);
const assetsDir = resolve(projDir, "assets");
const refDir = resolve(assetsDir, "ref_frames");
const rendersDir = resolve(projDir, "renders");
for (const d of [projDir, assetsDir, refDir, rendersDir, resolve(assetsDir, "broll"), resolve(assetsDir, "music"), resolve(assetsDir, "sfx"), resolve(projDir, "compositions/beats")]) {
  mkdirSync(d, { recursive: true });
}

// Load .env keys cleanly without extra packages
const env = { ...process.env };
const envPath = resolve(root, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

// 1. Probe metadata + audio loudness
const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration,size:stream=codec_name,width,height,color_space,color_transfer,r_frame_rate,sample_rate,channels", "-of", "json", rawPath], { encoding: "utf8" });
const probeJson = JSON.parse(probe.stdout || "{}");
const dur = parseFloat(probeJson.format?.duration || "0");

const nullSink = process.platform === "win32" ? "NUL" : "/dev/null";
const ebur = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", rawPath, "-vn", "-af", "ebur128=peak=true", "-f", "null", nullSink], { encoding: "utf8" });
const eburTail = (ebur.stderr || "").split(/\r?\n/).slice(-12).join("\n");

// 2. Extract 1 combined 2x2 framing contact sheet (Apple ColorSync-safe via neutral colorspace for instant crop measurement)
const timestamps = [Math.min(12, dur * 0.1), dur * 0.35, dur * 0.65, Math.max(0, dur - 20)].map(t => Math.max(1, t).toFixed(1));
for (let i = 0; i < timestamps.length; i++) {
  spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-ss", timestamps[i], "-i", rawPath, "-vf", ((probeJson.streams?.[0]?.color_transfer === "arib-std-b67" || probeJson.streams?.[0]?.color_space === "bt2020nc") ? "colorspace=all=bt709:iall=bt2020:itrc=bt2020-10:trc=bt709:format=yuv420p,scale=960:540" : "scale=960:540"), "-frames:v", "1", resolve(refDir, `f_${i}.jpg`)]);
}
spawnSync("ffmpeg", [
  "-y", "-hide_banner", "-loglevel", "error",
  "-i", resolve(refDir, "f_0.jpg"), "-i", resolve(refDir, "f_1.jpg"),
  "-i", resolve(refDir, "f_2.jpg"), "-i", resolve(refDir, "f_3.jpg"),
  "-filter_complex", "xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0",
  resolve(refDir, "raw_grid.jpg")
]);

// 3. Transcribe + Silence/Mistake EDL
const transcriptPath = resolve(assetsDir, `${slug}.json`);
if (!existsSync(transcriptPath)) {
  spawnSync("node", [resolve(root, "scripts/transcribe-local.mjs"), rawPath, transcriptPath], { stdio: "inherit" });
}
spawnSync("node", [resolve(root, "skills/talking-head-ve/scripts/cut-silences.mjs"), transcriptPath, "--out-dir", assetsDir, "--gap", "0.65"], { stdio: "inherit" });
const silTranscript = resolve(assetsDir, `${slug}.silence-transcript.json`);
if (existsSync(silTranscript)) {
  spawnSync("node", [resolve(root, "skills/talking-head-ve/scripts/find-cut-candidates.mjs"), silTranscript, "--out-dir", assetsDir, "--min-pause", "0.70"], { stdio: "inherit" });
}

// 4. Search Freesound CC0 / Attribution tracks (excluding CC-NC and any IDs in EXCLUDED_FREESOUND_IDS)
let musicHits = [];
if (env.FREESOUND_API_KEY) {
  const url = `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(mood)}&filter=${encodeURIComponent('duration:[45 TO 300] (license:"Creative Commons 0" OR license:"Attribution")')}&fields=id,name,duration,license,username,previews&page_size=8&token=${encodeURIComponent(env.FREESOUND_API_KEY)}`;
  try {
    const res = await fetch(url);
    const data = await res.json();
    musicHits = (data.results || [])
      .filter(r => !(process.env.EXCLUDED_FREESOUND_IDS||"").split(",").map(Number).includes(r.id))
      .slice(0, 6)
      .map(r => ({ id: r.id, name: r.name, duration: +r.duration.toFixed(1), license: r.license, user: r.username, mp3: r.previews?.["preview-hq-mp3"] }));
  } catch (e) {
    musicHits = [{ error: String(e) }];
  }
}

const summary = {
  project: projDir,
  durationSeconds: dur,
  streams: probeJson.streams,
  ebur128Summary: eburTail,
  framingGrid: resolve(refDir, "raw_grid.jpg"),
  transcript: transcriptPath,
  musicCandidates: musicHits
};
writeFileSync(resolve(projDir, "PREP_SUMMARY.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
