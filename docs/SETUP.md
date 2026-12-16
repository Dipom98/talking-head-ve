# Setup

## Required tools
| Tool | Why | Install |
|---|---|---|
| Node.js 18+ | scripts + HyperFrames CLI | nodejs.org / package manager |
| FFmpeg + ffprobe | probe, cuts, grade, loudness, QC | `brew install ffmpeg` (macOS) / ffmpeg.org |
| HyperFrames CLI | transcribe, lint/validate/inspect, render | `npm i -g hyperframes` (or `npx hyperframes`) |
| SDR conversion | native SDR conversion for Styles 2–5 | Automatic via `node scripts/convert-sdr.mjs` (`avconvert` on macOS, FFmpeg SDR fallback on Windows/Linux) |

`scripts/convert-sdr.mjs` automatically detects your OS and uses Apple
`avconvert` on macOS or falls back to FFmpeg `bt709` SDR conversion on
Windows/Linux (no manual troubleshooting needed).

## API keys (`.env` — copy `.env.example`)
- `PIXABAY_API_KEY` — B-roll search (free Pixabay account → API access).
  Optional: the pipeline works without it; you just pick B-roll manually.
- `FREESOUND_CLIENT_ID` + `FREESOUND_API_KEY` — CC0/Attribution music search
  in `prep-project.mjs`. Optional but recommended.
- `EXCLUDED_FREESOUND_IDS` — comma-separated track IDs to skip (tracks you've
  already used recently; rotate music every video).

Never commit `.env`. It is gitignored in this pack.

## Optional agent skills
This pack's master skill (`skills/talking-head-ve/`) is self-sufficient.
For richer motion work, also install upstream skills (see `THIRD_PARTY.md` /
`skills-lock.json`): HyperFrames core + GSAP via `npx hyperframes skills update`,
plus any orchestration/design skills your agent supports. Refresh them
periodically: `npx hyperframes skills update`.

## YouTube auto-upload (Shorts only, optional)
`scripts/upload-youtube-shorts.mjs` uses YouTube Data API v3 + OAuth 2.0 loopback:
1. Google Cloud Console → enable **YouTube Data API v3** → create an
   **OAuth 2.0 Desktop App** client → download JSON to
   `.youtube-oauth/client_secret.json` (gitignored — never commit/share it).
2. `node scripts/upload-youtube-shorts.mjs --auth-only` → browser consent →
   `.youtube-oauth/tokens.json` (also private; regenerate per machine/user).
3. Upload: `node scripts/upload-youtube-shorts.mjs <upload-manifest.json> [--privacy private|unlisted|public] [--dry-run]`

On a new device, repeat from scratch — do **not** copy tokens between people.

## First-run smoke test
```bash
node scripts/prep-project.mjs --help
node scripts/transcribe-local.mjs --help
npx hyperframes --version
ffmpeg -hide_banner -filters | grep -E "loudnorm|sidechaincompress"   # both must exist
```
