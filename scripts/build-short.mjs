#!/usr/bin/env node
/**
 * Builds a self-contained 1080x1920 HyperFrames Short composition from a clip-spec.json.
 *
 * Usage:
 *   node scripts/build-short.mjs <path/to/clip-spec.json> [--skip-trim]
 */
import { copyFileSync, existsSync, linkSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { basename, dirname, join, resolve } from "node:path";
import { argv, exit } from "node:process";

const args = argv.slice(2);
if (args.length < 1 || args.includes("--help")) {
  console.log("Usage: node scripts/build-short.mjs <clip-spec.json> [--skip-trim]");
  exit(args.length < 1 ? 1 : 0);
}

const skipTrim = args.includes("--skip-trim");
const specPath = resolve(args[0]);
const specDir = dirname(specPath);
const spec = JSON.parse(readFileSync(specPath, "utf8"));

const clipId = spec.id || "clip-01";
const clipDir = resolve(specDir, clipId);
const assetsDir = resolve(clipDir, "assets");
const brollOutDir = resolve(assetsDir, "broll");
const sfxOutDir = resolve(assetsDir, "sfx");
const musicOutDir = resolve(assetsDir, "music");
const compsDir = resolve(clipDir, "compositions");

for (const d of [clipDir, assetsDir, brollOutDir, sfxOutDir, musicOutDir, compsDir]) {
  mkdirSync(d, { recursive: true });
}

function safeLinkOrCopy(src, dest) {
  if (!existsSync(src)) {
    throw new Error(`Missing asset: ${src}`);
  }
  if (existsSync(dest)) unlinkSync(dest);
  try {
    linkSync(src, dest);
  } catch {
    copyFileSync(src, dest);
  }
}

const start = Number(spec.start);
const end = Number(spec.end);
const duration = Number((end - start).toFixed(2));
if (!(duration > 2)) {
  throw new Error(`Invalid duration (${duration}s) for ${clipId}`);
}

// 1. Trim & loudness-normalize A-roll segment (-14 LUFS)
const sourceVideo = resolve(specDir, spec.sourceVideo);
const arollOut = resolve(assetsDir, "aroll.mp4");
if (!skipTrim || !existsSync(arollOut)) {
  console.log(`[${clipId}] Trimming & normalizing A-roll (${start}s -> ${end}s, ${duration}s)...`);
  const ff = spawnSync(
    "ffmpeg",
    [
      "-y", "-hide_banner", "-loglevel", "error",
      "-ss", start.toFixed(3),
      "-i", sourceVideo,
      "-t", duration.toFixed(3),
      "-r", "30",
      "-c:v", "libx264", "-crf", "16", "-preset", "fast", "-pix_fmt", "yuv420p",
      "-af", "loudnorm=I=-14:TP=-1.0:LRA=11",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
      "-movflags", "+faststart",
      arollOut,
    ],
    { stdio: "inherit" }
  );
  if (ff.status !== 0) {
    throw new Error(`ffmpeg trim failed for ${clipId}`);
  }
}

// 2. Link/copy B-roll, BGM, and SFX into clipDir/assets so HyperFrames serves locally
const brollItems = (spec.broll || []).map((b, idx) => {
  const srcAbs = resolve(specDir, b.src);
  const fileName = basename(srcAbs);
  const destAbs = join(brollOutDir, fileName);
  safeLinkOrCopy(srcAbs, destAbs);
  return {
    id: `br-${idx + 1}`,
    wrapId: `br-wrap-${idx + 1}`,
    driftId: `br-drift-${idx + 1}`,
    relSrc: `assets/broll/${fileName}`,
    start: Number(b.start),
    duration: Number(b.duration),
    mediaStart: Number(b.mediaStart ?? 0),
    transition: b.transition || "whip-right",
    focus: b.focus || "50% 50%",
  };
});

let bgmRel = null;
if (spec.bgm) {
  const bgmAbs = resolve(specDir, spec.bgm);
  const bgmName = basename(bgmAbs);
  safeLinkOrCopy(bgmAbs, join(musicOutDir, bgmName));
  bgmRel = `assets/music/${bgmName}`;
}

const sfxItems = (spec.sfx || []).map((s, idx) => {
  const srcAbs = resolve(specDir, s.src || `../assets/sfx/${s.file}`);
  const fileName = basename(srcAbs);
  safeLinkOrCopy(srcAbs, join(sfxOutDir, fileName));
  let measuredDur = Number(s.duration ?? 0);
  if (!measuredDur) {
    const p = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", srcAbs], { encoding: "utf8" });
    measuredDur = Math.max(0.1, Number((parseFloat(p.stdout || "0.45") - 0.02).toFixed(2)));
  }
  return {
    id: `sfx-${idx + 1}`,
    relSrc: `assets/sfx/${fileName}`,
    time: Number(s.time),
    duration: measuredDur,
    volume: Number(s.volume ?? 0.24),
  };
});

// 3. Slice & re-time words from transcript, then group into catchy 2-3 word chunks
const transcriptAbs = resolve(specDir, spec.transcriptPath);
const tr = JSON.parse(readFileSync(transcriptAbs, "utf8"));
let allWords = [];
if (Array.isArray(tr.words)) {
  allWords = tr.words;
} else if (Array.isArray(tr.groups)) {
  for (const g of tr.groups) {
    if (Array.isArray(g.words)) allWords.push(...g.words);
  }
}

const clippedWords = allWords
  .filter((w) => (!w.type || w.type === "word") && Number(w.end) > start + 0.02 && Number(w.start) < end - 0.05)
  .map((w) => {
    const ws = Math.max(0, Number((Number(w.start) - start).toFixed(2)));
    const we = Math.min(duration - 0.05, Number((Number(w.end) - start).toFixed(2)));
    return {
      text: String(w.text || "").trim(),
      start: ws,
      end: Math.max(ws + 0.08, we),
    };
  })
  .filter((w) => w.text.length > 0);

const groups = [];
let cur = [];
for (let i = 0; i < clippedWords.length; i++) {
  const w = clippedWords[i];
  const prev = cur[cur.length - 1];
  const charLen = cur.map((x) => x.text).join(" ").length + 1 + w.text.length;
  const pauseGap = prev ? w.start - prev.end : 0;
  const prevEndsSentence = prev ? /[.!?]$/.test(prev.text) : false;

  if (cur.length > 0 && (cur.length >= 3 || charLen > 21 || pauseGap > 0.28 || prevEndsSentence)) {
    groups.push({
      start: cur[0].start,
      end: cur[cur.length - 1].end,
      text: cur.map((x) => x.text).join(" "),
      words: cur,
    });
    cur = [];
  }
  cur.push(w);
}
if (cur.length > 0) {
  groups.push({
    start: cur[0].start,
    end: cur[cur.length - 1].end,
    text: cur.map((x) => x.text).join(" "),
    words: cur,
  });
}

// Extend each group's end slightly to next group's start (up to 0.20s) for smoother reading without overlap
for (let i = 0; i < groups.length; i++) {
  const next = groups[i + 1];
  const maxEnd = next ? Math.max(groups[i].end, Math.min(groups[i].end + 0.18, next.start - 0.02)) : Math.min(duration - 0.02, groups[i].end + 0.25);
  groups[i].end = Number(maxEnd.toFixed(2));
}

// 4. Write SRT
function fmtSrtTime(sec) {
  const ms = Math.round(sec * 1000);
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const r = ms % 1000;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(r).padStart(3, "0")}`;
}
const srtText = groups
  .map((g, i) => `${i + 1}\n${fmtSrtTime(g.start)} --> ${fmtSrtTime(g.end)}\n${g.text}\n`)
  .join("\n");
writeFileSync(resolve(clipDir, "clip.srt"), srtText);

// 5. Write hyperframes.json
writeFileSync(
  resolve(clipDir, "hyperframes.json"),
  JSON.stringify(
    {
      name: `${spec.slugPrefix || "short"}-${clipId}`,
      version: "1.0.0",
      width: 1080,
      height: 1920,
      fps: 30,
      duration,
    },
    null,
    2
  )
);

// 6. Write compositions/captions.html (Big Catchy Shorts Captions)
const captionsHtml = `<template id="captions-template">
  <div data-composition-id="captions" data-width="1080" data-height="1920">
    <style>
      [data-composition-id="captions"] {
        position: relative;
        width: 1080px;
        height: 1920px;
        overflow: visible;
        pointer-events: none;
        font-family: "Plus Jakarta Sans", sans-serif;
      }
      .cap-stage {
        position: absolute;
        left: 64px;
        right: 130px;
        bottom: 340px;
        height: 280px;
        display: flex;
        justify-content: center;
        align-items: center;
        overflow: visible;
      }
      .cap-group {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        justify-content: center;
        align-items: center;
        opacity: 0;
        visibility: hidden;
        overflow: visible;
      }
      .cap-pill {
        display: inline-flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 14px 26px;
        padding: 18px 28px;
        border-radius: 22px;
        background: rgba(11, 17, 32, 0.78);
        border: 2px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 16px 40px rgba(2, 6, 23, 0.55);
        max-width: 870px;
        overflow: visible;
      }
      .cap-word {
        font-family: "Plus Jakarta Sans", sans-serif;
        font-weight: 900;
        font-size: 74px;
        line-height: 1.08;
        letter-spacing: 0.01em;
        text-transform: uppercase;
        color: #FFFFFF;
        text-shadow: 0 4px 12px rgba(2, 6, 23, 0.85);
        display: inline-block;
        transform-origin: center center;
      }
    </style>
    <div class="cap-stage" id="cap-stage" data-layout-ignore></div>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <script>
      (function () {
        const GROUPS = ${JSON.stringify(groups)};
        const stage = document.getElementById("cap-stage");
        const tl = gsap.timeline({ paused: true });

        function isAlertWord(txt) {
          const clean = txt.replace(/[^a-zA-Z0-9€$%]/g, "").toLowerCase();
          return /\\d/.test(clean) || clean.includes("€") || ["10x", "free", "cancelled", "mandatory", "fail", "huge", "discrimination"].includes(clean);
        }

        GROUPS.forEach(function (group, gi) {
          const gEl = document.createElement("div");
          gEl.className = "cap-group";
          gEl.id = "cg-" + gi;

          const pill = document.createElement("div");
          pill.className = "cap-pill";

          let computedSize = 76;
          if (window.__hyperframes && typeof window.__hyperframes.fitTextFontSize === "function") {
            const fit = window.__hyperframes.fitTextFontSize(group.text.toUpperCase(), {
              fontFamily: "Plus Jakarta Sans",
              fontWeight: 900,
              maxWidth: 740,
              baseFontSize: 82,
              minFontSize: 48,
              step: 2,
            });
            computedSize = Math.min(82, fit.fontSize || 76);
          } else if (group.text.length > 18) {
            computedSize = 58;
          } else if (group.text.length > 13) {
            computedSize = 66;
          }

          group.words.forEach(function (w, wi) {
            const span = document.createElement("span");
            span.className = "cap-word";
            span.id = "cw-" + gi + "-" + wi;
            span.textContent = w.text;
            span.style.fontSize = computedSize + "px";
            pill.appendChild(span);
          });

          gEl.appendChild(pill);
          stage.appendChild(gEl);

          const gIn = Math.max(0, group.start - 0.04);
          const gSpan = Math.max(0.08, group.end - gIn);
          const inDur = Math.min(0.11, gSpan * 0.35);
          tl.set(gEl, { visibility: "visible", opacity: 0, y: 18, scale: 0.94 }, gIn);
          tl.to(gEl, { opacity: 1, y: 0, scale: 1, duration: inDur, ease: "back.out(1.9)" }, gIn);

          group.words.forEach(function (w, wi) {
            const wEl = document.getElementById("cw-" + gi + "-" + wi);
            const popColor = isAlertWord(w.text) ? "#FF5757" : "#FACC15";
            const wDur = Math.max(0.08, w.end - w.start);
            tl.to(wEl, { color: popColor, scale: 1.11, duration: 0.08, ease: "back.out(2.2)" }, w.start);
            if (wi < group.words.length - 1) {
              tl.to(wEl, { color: "#FFFFFF", scale: 1.0, duration: 0.08, ease: "power2.out" }, w.start + wDur);
            }
          });

          const exitDur = Math.min(0.09, Math.max(0.04, gSpan * 0.25));
          tl.to(gEl, { opacity: 0, scale: 0.95, duration: exitDur, overwrite: "auto", ease: "power2.in" }, Math.max(gIn + inDur + 0.01, group.end - exitDur));
          tl.set(gEl, { opacity: 0, visibility: "hidden" }, group.end);
        });

        // Self-lint caption exit guarantee
        GROUPS.forEach(function (group, gi) {
          const el = document.getElementById("cg-" + gi);
          if (!el) return;
          tl.seek(group.end + 0.01);
          const computed = window.getComputedStyle(el);
          if (computed.opacity !== "0" && computed.visibility !== "hidden") {
            console.warn("[caption-lint] group " + gi + " still visible at t=" + (group.end + 0.01).toFixed(2) + "s");
          }
        });
        tl.seek(0);

        window.__timelines = window.__timelines || {};
        window.__timelines["captions"] = tl;
      })();
    </script>
  </div>
</template>
`;
writeFileSync(resolve(compsDir, "captions.html"), captionsHtml);

// 7. Build root index.html (1080x1920)
const compId = `${clipId}-root`;
const focusX = spec.focusX || "60%";
const focusY = spec.focusY || "25%";

const brollHtml = brollItems
  .map(
    (b) => `      <div class="broll-wrap" id="${b.wrapId}" data-layout-allow-overflow>
        <div class="broll-drift" id="${b.driftId}" data-layout-allow-overflow>
          <video id="${b.id}" data-start="${b.start.toFixed(2)}" data-duration="${b.duration.toFixed(2)}" data-media-start="${b.mediaStart.toFixed(2)}" data-track-index="1" src="${b.relSrc}" style="object-position: ${b.focus};" muted playsinline></video>
        </div>
      </div>`
  )
  .join("\n");

const bgmHtml = bgmRel
  ? `    <audio id="bgm-1" data-timeline-role="music" data-start="0" data-duration="${duration.toFixed(2)}" data-track-index="5" src="${bgmRel}" data-volume="0.08"></audio>`
  : "";

const sfxHtml = sfxItems
  .map(
    (s) => `    <audio id="${s.id}" data-start="${s.time.toFixed(2)}" data-duration="${s.duration.toFixed(2)}" data-track-index="6" src="${s.relSrc}" data-volume="${s.volume}"></audio>`
  )
  .join("\n");

const tweenLines = [];
// Hook card entrance & clean exit (0.12s -> 3.30s)
tweenLines.push(`        tl.from('#hook-card', { y: -48, scale: 0.90, opacity: 0, duration: 0.32, ease: 'back.out(1.7)' }, 0.12);`);
tweenLines.push(`        tl.to('#hook-card', { y: -28, opacity: 0, duration: 0.25, ease: 'power2.in' }, 3.10);`);

// Punch-in camera scale moves
for (const p of spec.punchIns || []) {
  tweenLines.push(`        tl.to('#aroll-cam', { scale: ${Number(p.scale).toFixed(2)}, duration: 0.28, ease: 'power2.inOut' }, ${Number(p.time).toFixed(2)});`);
}

// B-roll transitions + continuous slow drift
for (const b of brollItems) {
  const tOut = Math.max(b.start + 0.35, b.start + b.duration - 0.24);
  if (b.transition === "whip-left") {
    tweenLines.push(`        tl.from('#${b.wrapId}', { x: -1080, duration: 0.24, ease: 'power3.out' }, ${b.start.toFixed(2)});`);
    tweenLines.push(`        tl.to('#${b.wrapId}', { x: 1080, duration: 0.24, ease: 'power3.in' }, ${tOut.toFixed(2)});`);
  } else if (b.transition === "zoom-in") {
    tweenLines.push(`        tl.from('#${b.wrapId}', { scale: 1.24, opacity: 0, duration: 0.26, ease: 'power3.out' }, ${b.start.toFixed(2)});`);
    tweenLines.push(`        tl.to('#${b.wrapId}', { scale: 0.92, opacity: 0, duration: 0.24, ease: 'power2.in' }, ${tOut.toFixed(2)});`);
  } else if (b.transition === "slide-up") {
    tweenLines.push(`        tl.from('#${b.wrapId}', { y: 1920, duration: 0.26, ease: 'power3.out' }, ${b.start.toFixed(2)});`);
    tweenLines.push(`        tl.to('#${b.wrapId}', { y: -1920, duration: 0.24, ease: 'power3.in' }, ${tOut.toFixed(2)});`);
  } else {
    // whip-right default
    tweenLines.push(`        tl.from('#${b.wrapId}', { x: 1080, duration: 0.24, ease: 'power3.out' }, ${b.start.toFixed(2)});`);
    tweenLines.push(`        tl.to('#${b.wrapId}', { x: -1080, duration: 0.24, ease: 'power3.in' }, ${tOut.toFixed(2)});`);
  }
  tweenLines.push(`        tl.fromTo('#${b.driftId}', { scale: 1.00 }, { scale: 1.08, duration: ${b.duration.toFixed(2)}, ease: 'none' }, ${b.start.toFixed(2)});`);
}

const indexHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${spec.title || clipId}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700;800&family=Plus+Jakarta+Sans:wght@700;800;900&display=swap');
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      background: #0B1120;
      overflow: hidden;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    [data-composition-id="${compId}"] {
      position: relative;
      width: 1080px;
      height: 1920px;
      overflow: hidden;
      background: #0B1120;
    }
    .aroll-stage {
      position: absolute;
      inset: 0;
      z-index: 1;
      overflow: hidden;
    }
    .aroll-cam {
      width: 100%;
      height: 100%;
      transform-origin: 50% 34%;
    }
    .aroll-cam video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: ${focusX} ${focusY};
      display: block;
    }
    .broll-stage {
      position: absolute;
      inset: 0;
      z-index: 2;
      overflow: hidden;
      pointer-events: none;
    }
    .broll-wrap, .broll-drift {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
    }
    .broll-wrap video {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .caption-scrim {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 640px;
      z-index: 3;
      pointer-events: none;
      background: linear-gradient(
        to top,
        rgba(11, 17, 32, 0.88) 0%,
        rgba(11, 17, 32, 0.45) 55%,
        rgba(11, 17, 32, 0) 100%
      );
    }
    .hook-layer {
      position: absolute;
      top: 295px;
      left: 90px;
      right: 140px;
      z-index: 5;
      pointer-events: none;
      display: flex;
      justify-content: flex-start;
    }
    .hook-card {
      background: rgba(11, 17, 32, 0.92);
      border: 3px solid #FACC15;
      border-radius: 24px;
      padding: 22px 30px;
      box-shadow: 0 18px 42px rgba(2, 6, 23, 0.52);
      max-width: 820px;
    }
    .hook-kicker {
      font-family: 'JetBrains Mono', monospace;
      font-size: 28px;
      font-weight: 800;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #FACC15;
      margin-bottom: 8px;
    }
    .hook-title {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: 50px;
      font-weight: 900;
      line-height: 1.12;
      color: #FFFFFF;
    }
    .captions-layer {
      position: absolute;
      inset: 0;
      z-index: 6;
      pointer-events: none;
    }
  </style>
</head>
<body>
  <div data-composition-id="${compId}" data-start="0" data-duration="${duration.toFixed(2)}" data-width="1080" data-height="1920" data-fps="30">
    <div class="aroll-stage">
      <div class="aroll-cam" id="aroll-cam" data-layout-allow-overflow>
        <video id="aroll-video" data-start="0" data-duration="${duration.toFixed(2)}" data-track-index="0" src="assets/aroll.mp4" muted playsinline></video>
      </div>
    </div>

    <div class="broll-stage">
${brollHtml}
    </div>

    <div class="caption-scrim" data-layout-ignore></div>

    <div class="hook-layer">
      <div class="hook-card" id="hook-card">
        <div class="hook-kicker">${spec.kicker || "SHORTS"}</div>
        <div class="hook-title">${spec.hookTitle || spec.title || ""}</div>
      </div>
    </div>

    <div class="captions-layer">
      <div id="captions-clip" data-track-kind="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${duration.toFixed(2)}" data-track-index="3"></div>
    </div>

    <audio id="aroll-audio" data-start="0" data-duration="${duration.toFixed(2)}" data-track-index="4" src="assets/aroll.mp4" data-volume="1"></audio>
${bgmHtml}
${sfxHtml}

    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <script>
      (function () {
        const tl = gsap.timeline({ paused: true });
${tweenLines.join("\n")}
        window.__timelines = window.__timelines || {};
        window.__timelines['${compId}'] = tl;
      })();
    </script>
  </div>
</body>
</html>
`;

writeFileSync(resolve(clipDir, "index.html"), indexHtml);
console.log(`[${clipId}] Built composition at ${clipDir} (${duration}s, ${groups.length} caption groups, ${brollItems.length} B-roll cuts).`);
