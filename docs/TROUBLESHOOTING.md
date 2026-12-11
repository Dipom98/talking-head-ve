# Troubleshooting

## Render killed / timed out mid-capture
Screenshot capture renders **every frame** — a 12-min video is ~21k frames
and can take 30+ min. If your shell/tool times out, the render is cancelled
but frames are cached. Re-run the identical command with `--resume`:
```bash
npx hyperframes render . --output renders/<Slug>_FINAL.mp4 --resume
```
Don't restart from zero, don't change flags mid-render, and don't trust the
percentage after a resume (it recounts) — watch absolute frame counts.
Give long renders a generous timeout up front. Docker (`--docker`) avoids
some local capture stalls but needs a running Docker daemon.

## Wrong flags / paths (seen in production)
- `--out` → correct flag is **`--output`**.
- `render index.html` → pass the **project folder**: `render .` from inside it.
- Progress stuck at N% during "audio" phase → audio processing is a separate
  multi-minute stage before capture; it is not hung if CPU is busy.

## Duration wrong after a cut pass
Recompute: ffprobe the output **and** compare with the retimed transcript end.
Common cause: stale/wrong filtergraph or cutting the wrong input file
(match every transcript to its actual video). Re-render that pass only;
never patch durations by hand in `hyperframes.json`.

## File unplayable / moov missing
The encoder was killed before finalising. Discard and re-render that pass —
do not feed it downstream.

## Washed-out or over-saturated grade
Wrong pipeline for the source. HDR/HLG phone `.mov` → avconvert native SDR
(Styles 2–5) or the documented Option-C FFmpeg grade (Style 1). SDR `.mp4`
sources stay native. Check `color_transfer` with ffprobe before/after.

## Cards cover the face / split screen parked too long
Re-measure from `raw_grid.jpg`. Style 2: move cards into the verified flank
(≤500px). Style 4: apply the transient rule — enter on new info, exit after
~5–8 s. Re-preview 30 s; never eyeball-fix blind.

## Detector deleted real content
False-positive cuts are normal (emphasis = "stutter" to a machine). Reject
them in `approved-cuts.json` and note why in the production report. If a pass
already rendered with a bad cut, re-render from the previous stage's output.

## Audio: windy noise / harsh / quiet master
Windy: raise highpass + afftdn one notch, re-listen, don't stack passes.
Quiet master after render guard: add/raise a true-peak limiter (−1.5 dB,
ceiling −1 dBTP) in the vocal/mix chain and re-measure with `ebur128`.

## Captions warning: `sub_timeline_readiness_timeout`
CSS/rAF-driven caption compositions may never register a timeline. If the
30 s preview shows captions rendering correctly, ship it (best-effort mode)
and note the warning in `VERIFY.md`. If captions are missing, register the
timeline in the composition or mark the host `data-no-timeline` per
HyperFrames docs, then re-preview.

## `avconvert` unavailable (Windows/Linux)
Use the FFmpeg SDR conversion in `references/color-and-audio.md`. Rendition
differs slightly from Apple ColorSync — pick one and stay consistent.
