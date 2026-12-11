# Project inventory — where this pack came from

This pack was distilled from a real long-form production workspace
(creator-owned, ~15 GB including raw/rendered media). This file records what
existed so nothing important is lost in translation. Creator/channel-specific
details were intentionally **removed** from this public pack (they belong in
the creator's private brief, not here).

## Workspace shape (source)
```
<root>/
  STYLE_CATALOG.md            # style handbook (Styles 1–4 + hybrids) → genericised into style-library/ + references/rules.md
  EDITING_PLAYBOOK.md         # pacing/typography/audio rules → references/playbook.md (channel profiles removed)
  CLIPPING_WORKFLOW.md        # Shorts pipeline → references/shorts.md
  ai_memory/PROJECT_MEMORY.md # permanent rules → references/rules.md + color-and-audio.md (2-turn autopilot kept)
  style-library/              # registry.json + styles/01–05 {DESIGN.md, tokens.css, template.html, cards/, ref/}
  scripts/                    # prep-project, transcribe-local, prep-youtube-clips, build-short, upload-youtube-shorts
  assets/sfx/                 # 5 SFX wavs (shipped here) · assets/{broll,music}/ empty caches
  video rsearch and scriipting/  # research + scripts for finished videos (creator-private; NOT in this pack)
  video-projects/<slug>/      # one folder per finished video (structure below)
  .agents/skills/             # 31 installed upstream skills, 117 MB (NOT vendored wholesale — see THIRD_PARTY.md)
  .env                        # PIXABAY_API_KEY, FREESOUND_CLIENT_ID, FREESOUND_API_KEY (names only; values never copied)
  .youtube-oauth/             # private OAuth credentials (never copied anywhere)
  <raw recordings>            # creator footage at root (never copied)
```

## Finished projects in the source workspace (6)
| Slug | Length (final) | Style | Notes preserved in this pack |
|---|---|---|---|
| Documentary explainer A | ~5:24 | Style 1 | Option-C grade; false-positive cut rejection; domain-spelling fixes |
| Salary-math explainer | ~7:16 | Style 2 (+ Style 3/4 tests) | Left-flank safe zone; side ledger; zero cards over B-roll; native colour tests A/B/C |
| Places-guide explainer | ~9:38 | Style 4 | Custom vector-map beats replacing stock B-roll; transient bursts |
| Budget-guide explainer | ~11–13 min class | Style 1/4 hybrid class | Left-rail discipline; no parked cards (review fix) |
| Visa-guide explainer | ~11:42 | Style 4 | `subjectCropX` measured per-video (430 here — method kept, value not); render `--resume` after timeouts |
| Shorts pack (from budget video) | 4 clips | Style 5 | clip-spec → build-short pipeline; upload manifest |

Each project carried: `assets/` (transcripts, EDLs, clean master, broll/music/sfx,
ref_frames), `compositions/{captions.html,beats/*.html}`, `renders/` (final,
srt, previews, QA grids), `hyperframes.json`, `index.html`, and
`DESIGN.md / VERIFY.md / PRODUCTION_REPORT.md / ASSET_LICENSING.md /
YOUTUBE_UPLOAD_PACKAGE.md`. Those report formats are the `templates/` here.

## Skills in the source workspace (31, from its skills lockfile)
Core pipeline (vendored/adapted here): `edit-video`, `cut-silences`,
`cut-mistakes`, `hyperframes-video-beats`, `style-library`, `short-form-edit`.
Platform: `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, `gsap`,
`media-use`, `remotion-captions/create/render`, `website-to-hyperframes`,
`make-a-video`, `video-storytelling`, `auto-editor-transcribe`, `broll`,
`motion-showreel`, `product-launch-motion`, `saas-motion-video`, `reelforge`,
`animated-svg`, `huashu-design`, `design-engineering`, `sound-design-foley`,
`video-edit`, `short-form-video`, `youtube-scriptwriting`, plus 5×CGE
(`lite-cge-*`) YouTube packaging skills. Sanitised lockfile: `skills-lock.json`.

## What was deliberately excluded from this public pack
- Creator/channel names, handles, domains, faces in reference frames, and all
  finished-video media (raws, renders, B-roll, music tracks).
- Research/script documents tied to the creator's channels and topics.
- `.env` values, `.youtube-oauth/` credentials, `.venv/`, caches, `render/` leftovers.
- Project-specific beat cards (topic-specific copy) — only generic style
  templates + tokens ship; cards are authored per project.
- The vendor `ref/*.jpg` frames (they show the creator) — templates carry
  demo timing instead; add your own refs per project.
