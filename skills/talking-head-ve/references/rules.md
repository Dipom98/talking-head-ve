# Hard rules — visual, layout, workflow (generic)

Learned from production reviews. Violating these is the #1 cause of rework.

## Workflow rules
1. **2-turn autopilot.** Turn 1: prep → audited cuts → colour/audio → beats →
   30 s preview. Turn 2 (after approval): full render → QC → upload package.
   No setup-question ping-pong when style + file are given.
2. **Audit every automated cut in context.** Detectors produce false positives
   that delete real explanations. Reject those; fix domain spellings in the
   transcript before captions/cuts depend on it.
3. **Verify after every pass.** ffprobe duration vs retimed-transcript end
   (±0.5 s), playable file (moov atom written), A/V sync at boundaries.
4. **One grid, one look.** Contact sheets (`raw_grid.jpg`, `broll_grid.jpg`,
   `preview_grid.jpg`, `qa_grid.jpg`) — inspect each in a single image read,
   never frame-by-frame token burn.
5. Raw originals and finished `video-projects/*/` are read-only. Never use
   CC BY-NC audio or watermarked/cartoon stock.

## Visual & layout rules
1. **No permanent parked cards.** Graphics pop in only for their spoken cue
   and exit cleanly. Long lists (>10 s) grow row-by-row and collapse behind
   the narration instead of freezing a wall of text.
2. **Never cover the speaker** — face, headphones, jacket, hands. Measure the
   pixel bounding box from `raw_grid.jpg` first; place cards only in verified
   negative space (e.g. Style 2: open flank, `left:48px`, width ≤500px).
3. **Style 4: transient bursts only (~5–8 s).** Enter split only when new
   info appears; exit to full-screen speaker while commentary continues.
   Re-enter at the next distinct visual item. Never park the split.
4. **Side-only long cards; zero label stacking.** No wide bottom cards across
   the torso. On maps, fade inactive pin labels to `opacity:0` before the
   next pin activates.
5. **Zero cards over B-roll.** Graphics exit before B-roll starts; bottom
   captions remain. B-roll windows carry no diagrams, ever.
6. **Fit check at max copy.** Lint/render the card at real resolution with
   longest expected text; check hero frame + transition, not just code.

## Style picker
| Style | Colour pipeline | Speaker | Graphics | Pick when |
|---|---|---|---|---|
| 1 Classic Documentary | FFmpeg HLG→709 Option C grade | Full-screen, 108–112% punch-ins | Frosted dark glass, pathway, paper takeover, full B-roll | Policy/explainer needing graded contrast + varied diagrams |
| 2 Clean Left-Flank | Native phone SDR (avconvert), zero grade | Full-screen native, body uncovered | Transparent type (no box), ≤500px flank cards, side ledger | Outdoor/phone footage; love the native look; zero distraction |
| 3 Warm-Cream Morphing PiP | Native SDR | Morphs full → card → PiP → full | Cream stage, white ✓/✕ tiles, framed B-roll splits | Hooks, fast storytelling, software/tool explainers |
| 4 Cropped Split-Screen | Native SDR | 100% height crop on right pane, transient bursts | Cream stage: maps, search pills, tiles, headlines | Explainers needing big graphics without shrinking the speaker |
| 5 Bold Shorts | Native SDR (9:16 crop) | Centred face, 100↔110% punch-ins | Hook badge (0–3.4 s), huge active-word captions | Vertical clips from long-form |

Hybrids work (e.g. Style 3 hook → Style 1 body; Style 4 bursts over Style 2
commentary) — state the mix in `DESIGN.md` and obey both rule sets where they meet.

## Adding a style
Create `style-library/styles/0N-<slug>/{DESIGN.md,tokens.css,template.html,ref/}`,
register it in `style-library/registry.json`, and document it (best-for,
pipeline, motion grammar, reference render) in the catalog section of your
project brief. Keep library cards generic; project copy stays in the project.
