# Style 1 — Classic Documentary Overlay (`01-doc-classic`)

- **Best for:** Policy/visa/finance explainers (5–10 min) needing rich graded
  contrast and varied full-screen documentary diagrams.
- **Colour pipeline:** FFmpeg HLG→Rec.709 Option C —
  `colorspace=all=bt709:iall=bt2020:itrc=bt2020-10:trc=bt709:format=yuv420p`
  + subtle R/G/B curves + `eq=contrast=1.05:saturation=1.12` +
  `vignette=angle=PI/8`. Normalise all B-roll to the same SDR master spec.
- **Typography:** Fraunces 700–900 (serif headlines) + Plus Jakarta Sans
  500–800 (body) + JetBrains Mono 600–800 `tabular-nums` (data/tags).
- **Palette:** Deep slate glass `rgba(15,23,42,0.86)`, ivory `#F8FAFC`,
  azure `#38BDF8`, gold `#FACC15`, alert red `#EF4444`, green `#22C55E`,
  warm paper `#F6F1E7` / ink `#111827`.
- **Camera:** Subject framed per `raw_grid.jpg` (measure, don't assume);
  strategic 108% & 112% punch-ins on key statements only. Speaker visible
  ~65%+ of runtime.
- **Beat grammar:** location pin, kinetic headline, crumpled-paper roadmap
  takeover (sparse, 4–12 s), comparison bars, pathway diagram (above
  captions), glass cards, full-screen outro end card.
- **Tokens:** see `tokens.css`. **Template:** `template.html` (demo timing/copy
  — replace with your beat sheet).
