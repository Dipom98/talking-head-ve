# Style 2 — Clean Left-Flank Native Overlay (`02-iphone-clean-left`)

- **Best for:** Outdoor/phone talking-head where you love the native camera
  colour and want zero distractions over the speaker or B-roll.
- **Colour pipeline:** Native ColorSync SDR via
  `/usr/bin/avconvert -p Preset1920x1080` (bt709) with **zero** curves,
  saturation or vignette. Keep SDR sources native.
- **Safe zone (the whole point):** Measure the speaker box first. If the
  speaker sits right-of-centre, lock every card to the open flank:
  `left:48px; max-width:500px` — never over face/headphones/jacket/hands.
  Long (>10 s) breakdowns become a vertical side ledger that grows
  row-by-row with the narration.
- **Transparent editorial type:** Open text with drop shadow over open
  background (no dark card box), e.g. myth numbers with animated strike-through.
- **Zero cards over B-roll:** all beats exit before B-roll; captions remain.
- **Palette:** ivory `#F8FAFC`, azure `#38BDF8`, gold `#FACC15`, red `#EF4444`,
  green `#4ADE80`, paper `#F6F1E7`. Type: Fraunces / Plus Jakarta Sans /
  JetBrains Mono.
- **Tokens:** see `tokens.css`. **Template:** `template.html`.
