# Playbook — pacing, typography, sound design (generic)

Distilled production rules for talking-head retention editing. Channel-specific
palettes/profiles belong in your own project brief, not here.

## Reference formats these rules come from
| Reference | Technique | Implementation |
|---|---|---|
| Fast-cut educational creators | 1–5 s attention reset, jump cuts | Trim pauses >0.3 s; alternate 100% ↔ 112% scale on jump cuts (fake 2-camera) |
| Remote-recording best practice | Framing + audio presence | Eye-line in upper third; cleaned, presence-EQ'd, −14 LUFS voice |
| Short-form pacing channels | 60/40 rule, "match the noun" | Visual change every 3–5 s; B-roll/graphics never interrupt the voice |
| Document-callout channels | Marker highlights, listicles | Yellow/green marker sweeps, numbered checklists, animated ticks |

## Cadence template
```
0–3s   Hook sentence (100% wide) + dynamic subtitle
3–5s   Punch-in zoom (112%) + whoosh SFX
5–8s   B-roll cutaway matching the spoken noun (voice continuous)
8–11s  Reset (100%) + stat/checklist card + pop SFX
```

## The 4-second rule
Raw talking head must **never stay completely static > 4 s**. If no jump cut
lands within 4 s, trigger one of: slow push-in drift (100%→105% / 3 s), a
2.0–3.5 s B-roll cutaway, or a graphic card with an SFX pop. (Style 4 splits
are the exception that proves it: enter only on new info, ~5–8 s, exit.)

## Cut rules
- Dead air: slice gaps > 0.30 s down to a natural breath (never hard zero-gap).
- Alternating punch-in: never cut 100%→100% within one thought; alternate
  **100% wide ↔ 112% tight** (transform-origin on the eyes/face).
- Mistakes are review-gated: detectors propose, humans decide (see
  `cut-mistakes.md`). Emphasis ("never, never") is not a stutter.

## Typography & captions
- Display: expressive serif (Fraunces 700–900) for documentary styles;
  heavy sans (Plus Jakarta Sans 800–900) for studio/shorts styles.
- Data/tags: monospace with `tabular-nums` (JetBrains Mono).
- Captions: lower-third (y ≈ 78–82%), 3–5 words on screen, ExtraBold,
  high-contrast shadow/pill. Spoken word highlights yellow `#FACC15`
  (or cyan `#38BDF8`); numbers/alerts red `#EF4444`, positives green `#22C55E`.
- Never put `<br>` in wrapping timeline text; never overlap labels/tags.

## Audio hierarchy
| Bus | Level |
|---|---|
| Dialogue | **−14 LUFS**, peak ≤ −1.0 dBTP |
| SFX | −12 … −16 dB relative to dialogue |
| BGM under speech | −22 … −28 dB (sidechain-ducked) |
| BGM swell (non-speaking B-roll) | ≈ −18 dB |

## SFX trigger matrix (bundled files in `assets/sfx/`)
| Visual event | SFX | File | Duration |
|---|---|---|---|
| Zoom punch-in (112%) | subtle whoosh | `whoosh_subtle.wav` | 0.43 s |
| Text/stat popup | crisp pop | `pop_clean.wav` | 0.65 s |
| Checklist tick | gentle ding | `ding.wav` | 0.73 s |
| Money/number gain | coin chime | `coin.wav` | 0.45 s |
| Document/form highlight | paper slide | `paper_slide.wav` | 1.64 s |

## Music by topic mood (vary every video — reuse is audible)
- Policy/legal/deep breakdown: warm documentary strings, soft investigative pulse
  (`"warm ambient minimal documentary"`, `"soft synth pad chill"`)
- Money/math/finance: clean lo-fi, marimba/kalimba pulse, corporate groove
  (`"clean minimal corporate background"`, `"chill lofi instrumental beat"`)
- Travel/campus/life: warm acoustic guitar, uplifting indie chill
  (`"acoustic chill indie background"`)
- Rules: CC0/Attribution only (never CC BY-NC); keep an exclusion list of
  recently used tracks (`EXCLUDED_FREESOUND_IDS`) and rotate.
