# Verification Ledger — `<Slug>_FINAL.mp4`

## 1. Pre-render gates
- `npx hyperframes lint`: PASS/FAIL (`_` errors, `_` warnings)
- `npx hyperframes validate`: PASS/FAIL (`_` console errors; text contrast `_`)
- `npx hyperframes inspect`: PASS/FAIL (`_` samples, `_` issues)
- Preview: `renders/PREVIEW_30s.mp4` inspected (frames + audio levels) — approver/date: ___

## 2. Final render verification
- Render: PASS/FAIL (`_` frames, elapsed `_`, exit `_`; `--resume` used? Y/N)
- ffprobe — Video: codec/res/fps/colour: ___ · Audio: codec/Hz/channels: ___
- Duration & size: `_s` / `_ bytes` (expected from retimed transcript: `_s`)
- Loudness (`ebur128`): Integrated `_ LUFS`, LRA `_`, True-peak `_ dBFS` (≤ −1.0)
- `blackdetect`: PASS/FAIL · `freezedetect`: PASS/FAIL · `silencedetect`: PASS/FAIL

## 3. Visual QA (one combined grid)
- `renders/qa_grid.jpg` — framing, grade, face clearance, captions, B-roll, outro: PASS/FAIL
- Cut-boundary listen: PASS/FAIL (list any boundary re-rendered: ___)

## 4. Safety
- Raw original preserved untouched: YES
- Other finished projects untouched: YES
- Known limitations / accepted warnings: ___
