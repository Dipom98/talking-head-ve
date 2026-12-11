# Shorts workflow — long-form/local video → vertical clips

Turn a YouTube URL or local file into 3–5 high-retention `1080×1920` clips
(Style 5): hook badge, punch-ins, noun-matched B-roll, SFX, ducked music,
big active-word captions.

## Turn 1 — ingest, mine hooks, preview clip 1
```bash
node scripts/prep-youtube-clips.mjs --url "<youtube-url>" --slug "<slug>" --mood "clean upbeat minimal"
node scripts/prep-youtube-clips.mjs --file "<video.mp4>" --slug "<slug>" [--transcript "<captions.json>"]
```
Creates `video-projects/<slug>/` with `assets/ref_frames/raw_grid.jpg`
(lock `focusX/focusY` on the face for 9:16), `assets/transcript.json` +
`CANDIDATE_TRANSCRIPT.txt`, SFX, and music/B-roll candidates in
`PREP_SUMMARY.json`.

Mine 3–5 standalone 30–60 s moments: curiosity/controversy/number hook in the
first 3 s, complete self-contained payoff (never cut mid-sentence), high
B-roll density. Write each into `clips/<clip-id>-spec.json` (schema example:
`templates/clip-spec.example.json`): `start/end`, `focusX/focusY`, punch-ins
(`100% ↔ 110%`), B-roll cutaways (2.5–3.5 s: `whip-right/whip-left/zoom-in/slide-up`),
SFX cues with times/volumes, title/kicker/hookTitle, bgm path.

Build + preview **clip 1 first**:
```bash
node scripts/build-short.mjs video-projects/<slug>/clips/clip-01-spec.json
npx hyperframes lint video-projects/<slug>/clips/clip-01
npx hyperframes validate video-projects/<slug>/clips/clip-01
npx hyperframes inspect video-projects/<slug>/clips/clip-01
npx hyperframes render video-projects/<slug>/clips/clip-01 --output video-projects/<slug>/renders/PREVIEW_clip-01.mp4
```
Extract a 2×2 contact sheet from the preview; inspect once; fix, then batch.

## Turn 2 — batch render & deliver
Build/validate/render the rest; deliver final MP4s
(`renders/<slug>_clip-01_FINAL.mp4`…), `.srt` per clip (`clips/<id>/clip.srt`),
and Shorts titles/hashtags. Optional auto-upload:
`node scripts/upload-youtube-shorts.mjs <upload-manifest.json>` (own OAuth —
see `docs/SETUP.md`).

## Style 5 non-negotiables
Safe box `x 64..940, y 140..1580` (bottom 340 px + right 140 px stay clear for
platform UI); hook badge 0.1–3.4 s only; captions `bottom:350px`, 64–82 px
ExtraBold uppercase, active word pops yellow; never hold a static frame
> 3.5 s; zero static info cards over B-roll; dialogue −14 LUFS, BGM ≈ −23 dB.
