# Colour & audio recipes

## Colour pipelines
### Native SDR — Styles 2/3/4/5 (default)
Preserves the phone's look exactly (skin, sky, contrast). Zero LUTs/curves.
Run the cross-platform helper — it automatically detects the OS and picks the right pipeline:
```bash
node scripts/convert-sdr.mjs <in.mov> <out.mov>
```
- **macOS (`darwin` + `/usr/bin/avconvert`)**: automatically runs `/usr/bin/avconvert -p Preset1920x1080 -s <in.mov> -o <out.mov>` for HDR (HLG) sources. Verify: `color_transfer=bt709` (not `arib-std-b67`).
- **Windows / Linux (automatic FFmpeg fallback)**: when `avconvert` is not present, automatically runs FFmpeg SDR conversion:
  `colorspace=all=bt709:iall=bt2020:itrc=bt2020-10:trc=bt709:format=yuv420p`
  — expect a slightly different (ffmpeg-neutral) rendition vs Apple ColorSync; pick one pipeline per project and stay consistent.
- **SDR source (already bt709 `.mp4`)**: kept native with no tone-mapping.

### Option C grade — Style 1
For flat HDR footage that needs documentary contrast:
```
colorspace=all=bt709:iall=bt2020:itrc=bt2020-10:trc=bt709:format=yuv420p,
curves (subtle R/G/B S-curves), eq=contrast=1.05:saturation=1.12, vignette=angle=PI/8
```
Avoid `tonemap=mobius` without zscale/libzimg — it washes out on stock FFmpeg 9.x.
Normalise every B-roll clip to the master spec (below) so HyperFrames stays on
one SDR path. Master spec: `1920x1080, 30fps, bt709, yuv420p, -g 30`.

## Vocal chain (broadcast, −14 LUFS)
Order matters. Adapt levels to the recording; measure, don't guess.
```
adeclick (decrackle, only if needed)
→ highpass=f=80        (rumble/wind)
→ afftdn=nf=-25        (gentle noise reduction; overdoing it = underwater)
→ presence EQ          (shelf/peaking ~+2–3 dB @ 3–3.2 kHz)
→ acompressor          (2.4–2.8:1, gentle)
→ limiter ≈ −1.5 dB
→ loudnorm=I=-14:TP=-1.0:LRA=11 (measure with ebur128 after)
```
Windy/outdoor takes: stronger highpass + afftdn first pass, re-listen before
committing. Deliver dialogue mono-compatible, 48 kHz.

## Music ducking (sidechain)
Loop/trim the CC0 track to runtime (crossfade loops to hide seams), then
duck with the cleaned voice as the key:
```
ffmpeg -i bgm.wav -i voice.wav -filter_complex \
"[1:a]asplit=2[key][vox];[0:a][key]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=250[duck];[duck][vox]amix=inputs=2:normalize=0[a]" \
-map "[a]" bgm_ducked.wav
```
Target ≈ −22…−24 dB under speech; swell ≈ −18 dB in non-speaking gaps.
Final mix check: integrated ≈ −14 LUFS (±1), true-peak ≤ −1.0 dBTP
(`ffmpeg -af ebur128=peak=true`). If HyperFrames' guard lowers the whole mix
to fit the ceiling, fix the limiter upstream rather than re-rendering blind.

## SFX
Place per the trigger matrix in `playbook.md` (−12…−16 dB rel. dialogue).
Whoosh on punch-ins/transitions, pop on card entrances, ding on ticks,
coin on money numbers, paper_slide on document highlights. Sparse is premium.
