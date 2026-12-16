---
name: talking-head-ve
description: Edit a raw talking-head video end-to-end (long-form YouTube and/or Shorts) — transcribe, cut silences, review and cut mistakes, apply the chosen colour pipeline, clean/broadcast-grade the audio, add transcript-synced motion-graphic beats in Styles 1–5, captions, B-roll, SFX and ducked CC0 music, render a verified HyperFrames final, and deliver a complete YouTube upload package. Use whenever the user drops a raw recording and asks to edit it, cut silences/mistakes, add beats/captions/B-roll, make Shorts from a long video, or says "edit this with Style N".
---

# Talking Head VE — all-in-one editing skill

One workflow: **raw talking head → finished, verified video + upload package.**
Keep every project in `video-projects/<slug>/`. Never modify the raw original.

This skill is self-contained: vendored scripts live next to it in `scripts/`,
references in `references/`, styles in the workspace `style-library/`, and
one-command helpers in the workspace `scripts/`. Read references lazily —
only the file the current step needs.

## Routing (pick first, don't do everything)

| User wants | Path |
|---|---|
| Full long-form edit | § Workflow below (Turn 1 + Turn 2) |
| Only cut silences | `references/cut-silences.md` |
| Only cut mistakes/stutters | `references/cut-mistakes.md` (after silences) |
| Add/improve beats only | `references/beats.md` + chosen style `DESIGN.md` |
| Shorts from a finished/local long video | `references/shorts.md` |
| Script/research help | Out of scope — finish the edit; note script gaps, don't invent facts |

## Inputs to lock before touching anything

1. Raw file path + slug. Probe it:
   `ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,color_space,color_transfer,r_frame_rate,sample_rate,channels -of json <raw>`
2. Style: `Style 1`–`5` or a hybrid from the user; if unspecified, recommend
   from the table in `references/rules.md` based on footage (indoor/outdoor,
   speaker position, HDR `.mov` vs SDR `.mp4`) and proceed — do not block on
   questions. Read `style-library/registry.json`, then the chosen style's
   `DESIGN.md`, `tokens.css`, `template.html`, and its `ref/` frames if present.
3. Measure the speaker from the framing grid (`assets/ref_frames/raw_grid.jpg`):
   head/face bounding box + eye-line. This decides every safe zone and, for
   Style 4, `subjectCropX`. **Cards never cover face, headphones, jacket or hands.**

## Turn 1 — prep, cleanup, composition, 30 s preview (autopilot)

Run autonomously; no setup back-and-forth.

```bash
node scripts/prep-project.mjs <raw.mov> <slug> --mood "<topic mood>"
```
This scaffolds the project, probes loudness, makes `raw_grid.jpg`, transcribes
(word-level JSON), writes silence + mistake EDLs, and lists CC0/Attribution
Freesound candidates (excluding `CC BY-NC` and any `EXCLUDED_FREESOUND_IDS`).

Then, in order:

1. **Transcribe** (if missing/stale): `node scripts/transcribe-local.mjs <source> [out.json]`
   → `{words:[{text,start,end}], audio_duration_secs}`. HyperFrames Parakeet
   preferred, Whisper fallback. Fix domain spellings yourself (product/place
   names, currency) — junk tokens poison captions and cuts.
2. **Silence pass** — `references/cut-silences.md`. Default `--gap 0.65` in
   prep (0.55 general default). Render, then **verify**: ffprobe duration must
   match the retimed transcript's end (±0.5 s) and the file must be playable
   (moov written). A wrong duration here silently breaks every later timestamp.
3. **Mistake pass (review-gated)** — `references/cut-mistakes.md`. Read every
   candidate *in context*; keep intentional emphasis/rhetoric, cut true
   stutters/false starts/retakes. Write `assets/approved-cuts.json`, apply,
   verify duration again.
4. **Colour** — `references/color-and-audio.md`. Styles 2/3/4: native SDR — run
   `node scripts/convert-sdr.mjs <in> <out>` for HDR phone footage (it
   automatically uses macOS `avconvert -p Preset1920x1080` when available and
   falls back to FFmpeg `bt709` SDR conversion on Windows/Linux without manual
   troubleshooting; keep already-SDR sources native). Style 1: FFmpeg
   HLG→bt709 Option-C grade. Zero stylised LUT/vignette unless the style says
   so.
5. **Audio** — vocal chain + loudnorm to **−14 LUFS / −1.0 dBTP** (recipe in
   `references/color-and-audio.md`). BGM: fresh, mood-matched CC0 track,
   looped/trimmed to length, **sidechain-ducked under speech**; SFX from the
   trigger matrix in `references/playbook.md` at −12…−16 dB rel. dialogue.
6. **Beats** — write `DESIGN.md` beat sheet first (transcript anchors, one
   visual idea per beat), scaffold from `style-library/styles/<style>/`,
   copy the template, localise every asset, wire `data-start/duration` from
   the **retimed** transcript. Follow `references/beats.md` + the hard rules
   in `references/rules.md` (esp. Style 4 transient bursts, zero cards over
   B-roll, 4-second visual rule). Captions: word-highlight groups over the
   whole runtime — they stay on even over B-roll.
7. **B-roll** — noun-matched, commercial-safe stock. Pack candidates into ONE
   labelled contact-sheet grid and inspect it in one image read; reject
   blurry/watermarked/cartoon/off-topic hits and log them.
8. **Gates + preview**: `npx hyperframes lint`, `validate`, `inspect` from
   the project dir, then render **one 30-second preview**
   (`renders/PREVIEW_30s.mp4`) + preview contact grid. Show both.

**Stop after Turn 1 and get approval on the preview** (unless approval was
already given for this exact edit).

## Turn 2 — final render + QC + upload package

1. `npx hyperframes render . --output renders/<Slug>_FINAL.mp4`
   (project **folder**, not `index.html`; flag is `--output`).
   Long renders are slow and may be killed by shell timeouts — resume with
   `--resume` (frames are cached) instead of restarting. See
   `references/qa-and-render.md`.
2. Export `renders/<Slug>.srt` from the retimed transcript.
3. QC (all of it, from `references/qa-and-render.md`): ffprobe streams/duration,
   `ebur128` loudness, `blackdetect`, `freezedetect`, `silencedetect`, plus
   one combined `qa_grid.jpg` inspected in one image read. Listen across every
   cut boundary. Write `VERIFY.md` from `templates/VERIFY.md`.
4. Deliver the upload package (spec: `references/upload-package.md`):
   `YOUTUBE_UPLOAD_PACKAGE.md` (3 titles ≤60 chars, 3 thumbnail prompts,
   chapters, description, tags <500 chars, pinned comment),
   `PRODUCTION_REPORT.md`, `ASSET_LICENSING.md` (every asset + licence).
5. Report: final MP4 path, duration/size, style used, cuts summary, QC results,
   and any remaining limitation. Never claim checks you didn't run.

## Hard rules (non-negotiable — full list in `references/rules.md`)

- No graphic parked forever: every card pops for its spoken cue, then exits.
- Never cover the speaker; measure the bounding box first, then place cards.
- Style 4 split is **transient** (~5–8 s bursts on new info only, then back to
  full-screen speaker). Never park it across talking segments.
- Zero cards over B-roll (captions excepted). Fade inactive map pin labels to
  `opacity: 0` — labels never stack.
- −14 LUFS dialogue, true-peak ≤ −1 dBTP. Music CC0/Attribution only, ducked.
- Verify duration after **every** ffmpeg pass. Match every transcript to its
  actual video file before cutting.
- Raw originals and finished projects are read-only.

## Deliverables checklist

- [ ] `renders/<Slug>_FINAL.mp4` + `renders/<Slug>.srt`
- [ ] `DESIGN.md` (beat sheet) · `VERIFY.md` · `PRODUCTION_REPORT.md`
- [ ] `ASSET_LICENSING.md` · `YOUTUBE_UPLOAD_PACKAGE.md`
- [ ] retimed transcript + EDLs in `assets/` (auditable edit history)
