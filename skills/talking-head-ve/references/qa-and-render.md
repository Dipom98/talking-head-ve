# QA gates & rendering (read before every final render)

## Pre-render gates (from project dir, all must pass)
```bash
npx hyperframes lint       # composition errors/warnings first
npx hyperframes validate   # console errors + text contrast (WCAG AA)
npx hyperframes inspect    # layout overflow/overlap sampling
```
Fix lint errors before rendering; warnings need a written reason if kept.

## Preview gate (never skip)
Render a 30 s preview (`PREVIEW_30s.mp4`) covering an opening + a mid beat.
Make ONE 2×2 preview grid and inspect it: framing/colour, face clearance,
caption legibility, beat transitions, audio level (mean/max volume). Get
approval, then render full. Skipping this is how 30-minute renders get wasted.

## Full render
```bash
npx hyperframes render . --output renders/<Slug>_FINAL.mp4
```
- Pass the project **folder** (`.`), never `index.html`. Flag is `--output`.
- Screenshot capture is slow: ~12 min of video ≈ 21k frames ≈ 30+ min on a
  fast laptop. Shell timeouts kill it mid-capture — that's recoverable.
- **Resume, don't restart:** re-run with `--resume`; cached frames are reused.
  Progress % is misleading across resumes (it recounts) — trust frame counts.
- Docker rendering (`--docker`) is more stable where available, but needs a
  running Docker daemon; local rendering is fine with `--resume`.
- Captions sub-compositions driven by CSS/rAF may warn
  `sub_timeline_readiness_timeout` — keep rendering (best-effort) unless the
  preview proves captions are actually missing/broken.
- If audio is lowered by the −1 dBTP guard, fix the master limiter upstream
  (see `color-and-audio.md`) instead of accepting a quiet master.

## Post-render verification (write into `VERIFY.md`)
```bash
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,color_space,color_transfer,r_frame_rate,sample_rate,channels -of default=noprint_wrappers=1 <final>
ffmpeg -i <final> -vn -af ebur128=peak=true -f null /dev/null          # LUFS + true peak
ffmpeg -i <final> -vf blackdetect=d=0.5:pix_th=0.10 -an -f null /dev/null
ffmpeg -i <final> -vf freezedetect=n=-60dB:d=2 -an -f null /dev/null
ffmpeg -i <final> -af silencedetect=noise=-45dB:d=1.2 -vn -f null /dev/null
```
Expected: h264 1920×1080 30fps bt709 (or 1080×1920 for Shorts), AAC 48 kHz,
duration = retimed transcript end (±0.5 s), ≈ −14 LUFS, TP ≤ −1.0 dBTP,
zero black/frozen frames, no unintended ≥1.2 s silences.

Then one combined `qa_grid.jpg` (intro/mid-A/mid-B/outro frames at full res)
in a single image read: face clearance, grade consistency, caption contrast,
B-roll integration, outro card. Listen across every cut boundary.
Record PASS/FAIL per check in `VERIFY.md` — never claim a check you didn't run.

## Failure patterns seen in production
- **Duration drift after a cut pass** → every later timestamp is wrong.
  Verify duration after silence AND mistake passes, before beats.
- **moov atom missing** (killed render) → kill/restart that pass; don't feed
  the file to the next stage.
- **Cards over face / parked split screen** → re-measure from `raw_grid.jpg`;
  apply Style 4 transient rule; re-preview, don't patch blind.
- **Washed-out grade** → wrong tonemapping path; use the documented pipeline
  for the source type (see `color-and-audio.md`).
