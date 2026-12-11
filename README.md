# Talking Head VE (Video Editing)

An all-in-one agent skill + production toolkit that turns a raw talking-head
recording into a finished, retention-edited YouTube long-form video (and
vertical Shorts) — transcription, silence/mistake cutting, colour, broadcast
audio, motion-graphic beats, captions, B-roll, SFX, music ducking, verified
render, and a complete upload package.

Built around [HyperFrames](https://hyperframes.studio) compositions, FFmpeg,
and Node scripts. Works with Kilo / Claude Code / Codex / Cursor-style agent
tools that support skills, or manually with the included scripts.

## What's inside

| Path | What it is |
|---|---|
| `skills/talking-head-ve/SKILL.md` | **The all-in-one skill.** Drop this into your agent's skills folder and it drives the whole pipeline. |
| `skills/talking-head-ve/references/` | Playbook, hard rules, colour/audio recipes, beats guide, cut-silences/cut-mistakes docs, Shorts workflow, QA/render gates, upload-package spec. |
| `skills/talking-head-ve/scripts/` | Vendored `cut-silences.mjs`, `find-cut-candidates.mjs`, `apply-cuts.mjs` (see `THIRD_PARTY.md`). |
| `style-library/` | 5 production styles (Style 1–5): `DESIGN.md` rules, `tokens.css`, full `template.html` per style, `registry.json`. |
| `scripts/` | `prep-project.mjs` (long-form preflight), `transcribe-local.mjs`, `prep-youtube-clips.mjs` + `build-short.mjs` (Shorts), `upload-youtube-shorts.mjs` (YouTube Data API v3). |
| `templates/` | Copy-ready `DESIGN.md`, `VERIFY.md`, `PRODUCTION_REPORT.md`, `ASSET_LICENSING.md`, upload-package, clip-spec and approved-cuts examples. |
| `assets/sfx/` | The 5 standard project SFX (`whoosh_subtle`, `pop_clean`, `ding`, `paper_slide`, `coin`). |
| `docs/` | Setup, step-by-step workflow, troubleshooting (incl. long-render resume), and a full inventory of the original production workspace this pack was distilled from. |
| `.env.example` | API key placeholders — never commit real keys. |

## The 5 styles

| Style | Name | Use it when |
|---|---|---|
| 1 | Classic Documentary Overlay | Graded documentary explainers, frosted-glass cards, paper takeovers |
| 2 | Clean Left-Flank Native Overlay | Native phone colour, transparent text, cards locked to the open flank, zero cards over B-roll |
| 3 | Warm-Cream Morphing PiP Studio | Fast hooks, morphing speaker card/PiP beside tiles and framed B-roll |
| 4 | Full-Body Cropped Split-Screen Studio | Speaker stays 100% life-size; transient split bursts (~5–8 s) only when new info appears |
| 5 | Bold Catchy Shorts (1080×1920) | Vertical clips from long-form: hook badge, punch-ins, big active-word captions |

Full rules per style live in `style-library/styles/<style>/DESIGN.md` (filled
from the style references) and `skills/talking-head-ve/references/`.

## Quick start

### 1. Requirements
- Node.js 18+, FFmpeg + ffprobe on PATH
- HyperFrames CLI: `npm i -g hyperframes` (or use `npx hyperframes …`)
- macOS `avconvert` (ships with macOS) for the native-colour styles 2/3/4 — on
  Windows/Linux use the FFmpeg SDR conversion in `references/color-and-audio.md`
- Optional API keys in `.env`: `PIXABAY_API_KEY`, `FREESOUND_CLIENT_ID`,
  `FREESOUND_API_KEY` (see `.env.example`); YouTube OAuth only for auto-upload

### 2. Install the skill
Copy `skills/talking-head-ve/` into your agent's skills directory, e.g.:

```bash
# Kilo / Claude-style workspace skills
cp -R skills/talking-head-ve/ .agents/skills/talking-head-ve/
# keep the toolkit at your project root so its scripts resolve:
cp -R style-library scripts templates assets .env.example ./
```

### 3. Edit a video (agent-driven)
Give your agent: *"Edit `<raw-file>` with Style 4"* — the skill then runs the
2-turn autopilot: prep → audited cuts → colour/audio → beats → 30 s preview
for approval → full render + QC + upload package. See
`skills/talking-head-ve/SKILL.md`.

### 4. Or run it manually
```bash
node scripts/prep-project.mjs <raw.mov> <slug> --mood "warm minimal documentary"
node scripts/transcribe-local.mjs <source.mp4>
# silence + mistake passes, beats, hyperframes lint/validate/inspect,
# 30s preview, then full render — full commands in docs/WORKFLOW.md
```

## Project layout the skill creates
```
video-projects/<slug>/
  assets/        raw copy, transcripts, EDLs, clean master, broll/, music/, sfx/, ref_frames/
  compositions/  captions.html + beats/*.html
  renders/       PREVIEW_30s.mp4, <Slug>_FINAL.mp4, <Slug>.srt, QA frames
  DESIGN.md  VERIFY.md  PRODUCTION_REPORT.md  ASSET_LICENSING.md  YOUTUBE_UPLOAD_PACKAGE.md
  hyperframes.json  index.html
```

## Publishing this pack to GitHub
This folder is a self-contained repo root:
```bash
cd "talking head VE"
git init && git add . && git commit -m "Talking Head VE — all-in-one talking-head editing skill"
gh repo create talking-head-ve --public --source=. --push   # or create the repo in the GitHub UI and push
```
`.gitignore` already excludes `.env`, renders, OAuth tokens and raw media.
Never commit `client_secret.json` / `tokens.json` (see `docs/SETUP.md`).

## Honest limitations
- An automated detector *proposes* cuts; a human/agent must audit every
  candidate in context (emphasis looks like a stutter mechanically).
- Full-length HyperFrames renders are screenshot-capture bound and slow
  (a ~12 min video can take 30+ min). Always gate with a 30 s preview and use
  `--resume` after interruptions — see `docs/TROUBLESHOOTING.md`.
- Style templates include demo timing/copy; replace with your beat sheet.

## Licence
MIT for this pack's own docs, scripts and templates (`LICENSE`). Upstream
skills/scripts and stock assets keep their own licences — see `THIRD_PARTY.md`.
