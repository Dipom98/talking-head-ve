#!/usr/bin/env node
/**
 * Local word-level transcriber for cut-silences & cut-mistakes.
 * Uses `hyperframes transcribe` (Parakeet when installed, else Whisper)
 * and normalizes the output into:
 *   { words: [{ text, start, end, type: "word" }], audio_duration_secs, engine, model }
 *
 * Usage:
 *   node scripts/transcribe-local.mjs <source.mp4|wav|mp3> [out.json] [--engine auto|parakeet|whisper] [--model small.en] [--language en]
 */

import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { argv, exit } from "node:process";

const args = argv.slice(2);
if (args.length === 0 || args.includes("--help") || args.includes("-h")) {
  console.log(
    "Usage: node scripts/transcribe-local.mjs <source> [out.json] [--engine auto|parakeet|whisper] [--model small.en] [--language en]"
  );
  exit(args.length === 0 ? 1 : 0);
}

let sourceArg = null;
let outArg = null;
let engine = null;
let model = null;
let language = null;

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "--engine" || a === "-e") engine = args[++i];
  else if (a === "--model" || a === "-m") model = args[++i];
  else if (a === "--language" || a === "-l") language = args[++i];
  else if (!sourceArg) sourceArg = a;
  else if (!outArg) outArg = a;
}

if (!sourceArg) {
  console.error("Missing <source> input file.");
  exit(1);
}

const sourcePath = resolve(sourceArg);
const stem = basename(sourcePath, extname(sourcePath));
const outPath = resolve(outArg ?? join(dirname(sourcePath), `${stem}.json`));

const tempDir = mkdtempSync(join(tmpdir(), "hf-transcribe-"));
try {
  const hfArgs = ["transcribe", sourcePath, "--json", "--dir", tempDir];
  if (engine) hfArgs.push("--engine", engine);
  if (model) hfArgs.push("--model", model);
  if (language) hfArgs.push("--language", language);

  const res = spawnSync("hyperframes", hfArgs, { encoding: "utf8" });
  if (res.status !== 0) {
    console.error(res.stderr || res.stdout || "hyperframes transcribe failed");
    exit(res.status ?? 1);
  }

  const lines = (res.stdout || "").trim().split(/\r?\n/).filter(Boolean);
  let meta = null;
  for (let i = lines.length - 1; i >= 0; i--) {
    try {
      const parsed = JSON.parse(lines[i]);
      if (parsed && typeof parsed === "object" && "transcriptPath" in parsed) {
        meta = parsed;
        break;
      }
    } catch {
      // ignore non-JSON log lines
    }
  }

  if (!meta?.ok || !meta.transcriptPath) {
    console.error("Unexpected hyperframes transcribe output:\n", res.stdout);
    exit(1);
  }

  const rawWords = JSON.parse(readFileSync(meta.transcriptPath, "utf8"));
  const words = (Array.isArray(rawWords) ? rawWords : rawWords.words ?? []).map((w) => ({
    text: String(w.text ?? "").trim(),
    start: Number(w.start),
    end: Number(w.end),
    type: w.type ?? "word",
  }));

  const payload = {
    engine: meta.engine ?? engine ?? "auto",
    model: meta.model ?? model ?? null,
    language_code: meta.detectedLanguage ?? language ?? null,
    audio_duration_secs: Number(meta.durationSeconds ?? 0),
    words,
  };

  writeFileSync(outPath, JSON.stringify(payload, null, 2));
  console.log(
    JSON.stringify(
      {
        ok: true,
        output: outPath,
        engine: payload.engine,
        model: payload.model,
        wordCount: words.length,
        durationSeconds: payload.audio_duration_secs,
      },
      null,
      2
    )
  );
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
