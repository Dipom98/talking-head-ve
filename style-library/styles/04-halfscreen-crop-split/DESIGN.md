# Style 4 — Full-Body Cropped Split-Screen Studio (`04-halfscreen-crop-split`)

- **Best for:** Educational talking-head where graphics need half the screen
  **without shrinking the speaker small**.
- **Colour pipeline:** Native SDR bt709 (`avconvert -p Preset1920x1080` for
  HDR phone sources; keep SDR sources native).
- **Mechanism:** Two synchronised GPU `translateX` tweens —
  `#aroll-box {x:960}` + `#aroll-vid {x:-subjectCropX}` — cropping the
  full-height speaker into the right `960×1080` pane, split by a 5px
  gold/ivory seam. Calibrate `subjectCropX` per video from `raw_grid.jpg`
  so the eyes sit centred in `[960..1920]` (e.g. face centre x≈910px → cropX≈430;
  x≈1395px → cropX≈665). **Never hardcode another video's crop.**
- **Transient burst rule (mandatory):** Enter split ONLY when new info
  appears, hold ~5–8 s while the graphic lands, then `exitSplit()` back to
  full-screen speaker. Never park the split across talking segments.
- **Left stage:** `#FAF8F2` cream with custom SVG maps, search pills, white
  `✓`/`✕` tiles (radius 22px), charcoal + `#D99B00` gold headlines.
  Fade inactive map pin labels to `opacity:0` — labels never stack.
- **Tokens:** see `tokens.css`. **Template:** `template.html` (20 s demo timeline
  with `enterSplit/exitSplit`).
