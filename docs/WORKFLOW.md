# Workflow — long-form edit, step by step

Companion to `skills/talking-head-ve/SKILL.md` (the agent-facing version).
All paths relative to your workspace root (this pack's scripts/style-library
copied there). `<slug>` = short lowercase project name.

## 0. Ingest
```bash
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,color_space,color_transfer,r_frame_rate,sample_rate,channels -of json <raw>
mkdir -p video-projects/<slug>   # prep-project creates the rest
```
Copy (don't move) the raw into the project if your workflow keeps originals elsewhere.

## 1. Preflight (one command)
```bash
node scripts/prep-project.mjs <raw.mov> <slug> --mood "<topic mood>"
```
Creates `video-projects/<slug>/{assets,assets/{ref_frames,broll,music,sfx},compositions/beats,renders}`,
probes loudness, builds `assets/ref_frames/raw_grid.jpg` (2×2 framing grid),
transcribes to `assets/<slug>.json`, writes silence EDL + mistake candidates,
lists Freesound CC0 music candidates → `PREP_SUMMARY.json`.
Inspect `raw_grid.jpg` once: lock speaker box, eye-line, `focusX/Y`, Style-4 `subjectCropX`.

## 2. Silence pass
```bash
node skills/talking-head-ve/scripts/cut-silences.mjs assets/<slug>.json --video <raw> --out-dir assets --gap 0.65
node skills/talking-head-ve/scripts/cut-silences.mjs assets/<slug>.json --video <raw> --out-dir assets --gap 0.65 --apply --output assets/<slug>.silenced.mp4
```
Outputs `*.silence-edl.json`, `*.silence-transcript.json`, `*.silence-decisions.md`,
`*.silence-filter.txt`. **Verify duration vs retimed transcript end.**

## 3. Mistake pass (review-gated — do not skip the review)
```bash
node skills/talking-head-ve/scripts/find-cut-candidates.mjs assets/<slug>.silence-transcript.json --out-dir assets
# read <slug>.cut-candidates.md IN CONTEXT; reject emphasis false-positives;
# write assets/approved-cuts.json (templates/approved-cuts.example.json)
node skills/talking-head-ve/scripts/apply-cuts.mjs assets/<slug>.silence-transcript.json \
  --cuts assets/approved-cuts.json --video assets/<slug>.silenced.mp4 \
  --output assets/<slug>.clean.mp4 --apply
```
Verify duration again. Fix transcript domain spellings now (names, currency).

## 4. Colour + audio masters
- Colour per style (`references/color-and-audio.md`): avconvert/native SDR or
  Option-C grade → `-c:v libx264 … bt709` master at project spec.
- Vocal chain → `assets/<slug>.clean.wav` (−14 LUFS target).
- Music: download chosen CC0 track → loop to runtime → sidechain-duck →
  `assets/music/bgm_ducked.wav`. Copy SFX into `assets/sfx/`.

## 5. Composition
```bash
cp templates/DESIGN.md video-projects/<slug>/DESIGN.md       # fill beat sheet FIRST
cp style-library/styles/<style-id>/template.html video-projects/<slug>/index.html  # adapt
# beats → compositions/beats/NNN-<slug>.html · captions → compositions/captions.html
# hyperframes.json from templates/hyperframes.json.example (duration = clean master)
```
Wire every `data-start/data-duration` from the **retimed** transcript (never
the raw one). Obey `references/rules.md` + style `DESIGN.md`.

## 6. Gates + 30 s preview
```bash
npx hyperframes lint && npx hyperframes validate && npx hyperframes inspect   # in project dir
npx hyperframes render . --output renders/PREVIEW_30s.mp4 --start <t> --end <t+30>  # or preview clip
```
Contact-grid the preview, inspect in one read, **get approval**.

## 7. Final + QC + package (Turn 2)
```bash
npx hyperframes render . --output renders/<Slug>_FINAL.mp4        # --resume if interrupted
# export renders/<Slug>.srt from retimed transcript
# QC battery + qa_grid.jpg → templates/VERIFY.md filled as VERIFY.md
# deliverables: PRODUCTION_REPORT.md, ASSET_LICENSING.md, YOUTUBE_UPLOAD_PACKAGE.md
```
Shorts instead of (or after) long-form: follow `references/shorts.md`.
