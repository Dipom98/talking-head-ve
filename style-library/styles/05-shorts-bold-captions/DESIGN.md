# Style 5 — Bold Catchy Shorts (`05-shorts-bold-captions`, 1080×1920)

- **Best for:** Turning long-form talking-head into standalone vertical clips.
- **Canvas:** 1080×1920 @30fps, deep slate `#0B1120` scrim. Face centred via
  `focusX/focusY` from the prep grid.
- **Safe box:** `x 64..940, y 140..1580` — leave bottom 340px(right 140px)
  free for platform buttons/title/handle. Captions at `bottom:350px`.
- **Hook (0.1–3.4 s only):** kicker + hook headline badge, punch-in, pop SFX.
- **Captions:** Plus Jakarta Sans 800–900, 64–82px uppercase, max-width 860px,
  white with heavy shadow/stroke; active word `#FACC15`, numbers/alerts
  `#EF4444`/`#FBBF24`, positives `#22C55E`. 2–4 words at a time.
- **Motion:** never static >3.5 s; alternate `100% ↔ 110%` punch-ins or cut
  to 2.5–3.5 s full-screen B-roll with whip/zoom/slide transitions + whoosh.
  Zero static info cards over B-roll.
- **Audio:** dialogue −14 LUFS, SFX −12…−16 dB rel., BGM ≈ −23 dB ducked.
- **Tokens:** see `tokens.css`. **Template:** `template.html`. Build via
  `scripts/build-short.mjs` + a clip-spec (see `templates/clip-spec.example.json`).
