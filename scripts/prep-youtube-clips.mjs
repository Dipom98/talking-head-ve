#!/usr/bin/env node
/**
 * Preflight script for YouTube-to-Shorts or Local-Video-to-Shorts clipping.
 * Accepts either --url <youtube-url> (via yt-dlp) or --file <local.mp4> (no download).
 *
 * Usage:
 *   node scripts/prep-youtube-clips.mjs --url "https://youtu.be/..." --slug my-video [--mood "upbeat minimal"] [--broll "city street,bus"]
 *   node scripts/prep-youtube-clips.mjs --file path/to/video.mp4 --slug my-video [--transcript path/to/captions.json]
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, join, resolve } from "node:path";
import { argv, exit } from "node:process";

const args = argv.slice(2);
let url = null;
let localFile = null;
let slug = null;
let transcriptIn = null;
let mood = "clean upbeat minimal documentary";
let brollQueries = [];

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--url" && args[i + 1]) url = args[++i];
  else if (a === "--file" && args[i + 1]) localFile = args[++i];
  else if (a === "--slug" && args[i + 1]) slug = args[++i];
  else if (a === "--transcript" && args[i + 1]) transcriptIn = args[++i];
  else if (a === "--mood" && args[i + 1]) mood = args[++i];
  else if (a === "--broll" && args[i + 1]) brollQueries = args[++i].split(",").map((s) => s.trim()).filter(Boolean);
}

if ((!url && !localFile) || !slug) {
  console.error("Usage: node scripts/prep-youtube-clips.mjs (--url <yt> | --file <mp4>) --slug <slug> [--transcript <json>] [--mood <str>] [--broll q1,q2]");
  exit(1);
}

const root = resolve(".");
const projDir = resolve(root, "video-projects", slug);
const sourceDir = resolve(projDir, "source");
const assetsDir = resolve(projDir, "assets");
const refDir = resolve(assetsDir, "ref_frames");
const brollDir = resolve(assetsDir, "broll");
const musicDir = resolve(assetsDir, "music");
const sfxDir = resolve(assetsDir, "sfx");
const clipsDir = resolve(projDir, "clips");
const rendersDir = resolve(projDir, "renders");

for (const d of [projDir, sourceDir, assetsDir, refDir, brollDir, musicDir, sfxDir, clipsDir, rendersDir]) {
  mkdirSync(d, { recursive: true });
}

// Load .env cleanly without external dependencies
const env = { ...process.env };
const envPath = resolve(root, ".env");
if (existsSync(envPath)) {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

// 1. Acquire or reference source video
let videoPath = null;
let ytMeta = null;

if (localFile) {
  videoPath = resolve(localFile);
  if (!existsSync(videoPath)) {
    console.error(`Local source file not found: ${videoPath}`);
    exit(1);
  }
} else if (url) {
  const outTmpl = join(sourceDir, "source.%(ext)s");
  const existing = resolve(sourceDir, "source.mp4");
  if (!existsSync(existing)) {
    const dl = spawnSync(
      "yt-dlp",
      [
        "--no-playlist",
        "-f",
        "bv*[ext=mp4][height<=1080]+ba[ext=m4a]/b[ext=mp4]/bv*+ba/b",
        "--merge-output-format",
        "mp4",
        "--write-info-json",
        "-o",
        outTmpl,
        url,
      ],
      { stdio: "inherit" }
    );
    if (dl.status !== 0) {
      console.error("yt-dlp download failed.");
      exit(dl.status ?? 1);
    }
  }
  videoPath = existing;
  const infoPath = resolve(sourceDir, "source.info.json");
  if (existsSync(infoPath)) {
    const rawInfo = JSON.parse(readFileSync(infoPath, "utf8"));
    ytMeta = {
      id: rawInfo.id,
      title: rawInfo.title,
      channel: rawInfo.channel,
      duration: rawInfo.duration,
      chapters: rawInfo.chapters || [],
    };
  }
}

// 2. Probe source video
const probe = spawnSync(
  "ffprobe",
  ["-v", "error", "-show_entries", "format=duration,size:stream=codec_name,width,height,r_frame_rate,sample_rate,channels", "-of", "json", videoPath],
  { encoding: "utf8" }
);
const probeJson = JSON.parse(probe.stdout || "{}");
const dur = parseFloat(probeJson.format?.duration || "0");

// 3. Extract 2x2 speaker framing grid
const ts = [0.08, 0.32, 0.60, 0.85].map((r) => Math.max(1, dur * r).toFixed(1));
for (let i = 0; i < ts.length; i++) {
  spawnSync("ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error",
    "-ss", ts[i], "-i", videoPath,
    "-frames:v", "1", "-vf", "scale=960:540",
    resolve(refDir, `f_${i}.jpg`),
  ]);
}
spawnSync("ffmpeg", [
  "-y", "-hide_banner", "-loglevel", "error",
  "-i", resolve(refDir, "f_0.jpg"),
  "-i", resolve(refDir, "f_1.jpg"),
  "-i", resolve(refDir, "f_2.jpg"),
  "-i", resolve(refDir, "f_3.jpg"),
  "-filter_complex", "xstack=inputs=4:layout=0_0|960_0|0_540|960_540",
  "-frames:v", "1", "-update", "1",
  resolve(refDir, "raw_grid.jpg"),
]);

// 4. Copy shared SFX
const sharedSfx = resolve(root, "assets/sfx");
if (existsSync(sharedSfx)) {
  for (const f of readdirSync(sharedSfx)) {
    if (f.endsWith(".wav")) {
      copyFileSync(join(sharedSfx, f), join(sfxDir, f));
    }
  }
}

// 5. Load or generate word-level transcript
const transcriptOut = resolve(assetsDir, "transcript.json");
if (transcriptIn && existsSync(resolve(transcriptIn))) {
  copyFileSync(resolve(transcriptIn), transcriptOut);
} else if (!existsSync(transcriptOut)) {
  spawnSync("node", [resolve(root, "scripts/transcribe-local.mjs"), videoPath, transcriptOut], { stdio: "inherit" });
}

// Build readable CANDIDATE_TRANSCRIPT.txt for fast hook mining
if (existsSync(transcriptOut)) {
  const tr = JSON.parse(readFileSync(transcriptOut, "utf8"));
  const lines = [];
  if (Array.isArray(tr.groups)) {
    for (const g of tr.groups) {
      lines.push(`[${Number(g.start).toFixed(2)} - ${Number(g.end).toFixed(2)}] ${g.text}`);
    }
  } else if (Array.isArray(tr.words)) {
    let buf = [];
    let s = null;
    for (const w of tr.words) {
      if (w.type && w.type !== "word") continue;
      if (s === null) s = Number(w.start);
      buf.push(w.text);
      if (buf.length >= 12 || /[.!?]$/.test(w.text)) {
        lines.push(`[${s.toFixed(2)} - ${Number(w.end).toFixed(2)}] ${buf.join(" ")}`);
        buf = [];
        s = null;
      }
    }
    if (buf.length) lines.push(`[${s.toFixed(2)}] ${buf.join(" ")}`);
  }
  writeFileSync(resolve(projDir, "CANDIDATE_TRANSCRIPT.txt"), lines.join("\n") + "\n");
}

// 6. Query Freesound & Pixabay candidates
let musicHits = [];
if (env.FREESOUND_API_KEY) {
  try {
    const fUrl = `https://freesound.org/apiv2/search/text/?query=${encodeURIComponent(mood)}&filter=${encodeURIComponent('duration:[35 TO 240] (license:"Creative Commons 0" OR license:"Attribution")')}&fields=id,name,duration,license,username,previews&page_size=6&token=${encodeURIComponent(env.FREESOUND_API_KEY)}`;
    const res = await fetch(fUrl);
    const data = await res.json();
    musicHits = (data.results || [])
      .filter((r) => r.id !== 733406)
      .slice(0, 5)
      .map((r) => ({ id: r.id, name: r.name, duration: +r.duration.toFixed(1), license: r.license, user: r.username, mp3: r.previews?.["preview-hq-mp3"] }));
  } catch (e) {
    musicHits = [{ error: String(e) }];
  }
}

const brollHits = {};
if (env.PIXABAY_API_KEY && brollQueries.length) {
  for (const q of brollQueries) {
    try {
      const pUrl = `https://pixabay.com/api/videos/?key=${encodeURIComponent(env.PIXABAY_API_KEY)}&q=${encodeURIComponent(q)}&per_page=4&safesearch=true`;
      const res = await fetch(pUrl);
      const data = await res.json();
      brollHits[q] = (data.hits || []).map((h) => ({
        id: h.id,
        duration: h.duration,
        tags: h.tags,
        url: h.videos?.large?.url || h.videos?.medium?.url,
        width: h.videos?.large?.width || h.videos?.medium?.width,
        height: h.videos?.large?.height || h.videos?.medium?.height,
      }));
    } catch (e) {
      brollHits[q] = [{ error: String(e) }];
    }
  }
}

const summary = {
  slug,
  sourceVideo: videoPath,
  youtubeMetadata: ytMeta,
  durationSeconds: dur,
  streams: probeJson.streams,
  framingGrid: resolve(refDir, "raw_grid.jpg"),
  transcript: transcriptOut,
  candidateTranscript: resolve(projDir, "CANDIDATE_TRANSCRIPT.txt"),
  musicCandidates: musicHits,
  brollCandidates: brollHits,
};

writeFileSync(resolve(projDir, "PREP_SUMMARY.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary, null, 2));
