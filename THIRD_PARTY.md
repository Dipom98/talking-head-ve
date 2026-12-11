# Third-party credits & licensing notes

This pack distils one creator's production workspace into a reusable skill.
Everything authored for the pack (master `SKILL.md`, references, docs,
templates, style templates/tokens, workspace scripts) is MIT-licensed (see
`LICENSE`). The items below are **not** covered by that licence expansion —
respect their original terms.

## Vendored pipeline scripts & skill docs
Vendored verbatim (paths adjusted) under `skills/talking-head-ve/scripts/` and
`references/cut-silences.md`, `references/cut-mistakes.md`,
`references/beats.md`:

- `cut-silences` — silence EDL + ffmpeg filtergraph renderer
- `cut-mistakes` — `find-cut-candidates.mjs` + `apply-cuts.mjs` (review-gated)
- `hyperframes-video-beats` — beat planning/timing/style guide

These originated from the *nateherkai-kit* skill set used in the source
workspace (see `skills-lock.json`). No explicit licence file shipped with the
copies used there, so **verify the upstream licence before redistributing
commercially**; if in doubt, keep usage personal or replace with your own
implementations of the same documented behaviour.

## Upstream skills the source workspace used (not vendored here)
Installed in the original workspace via a skills lockfile (`skills-lock.json`
in this repo, sanitised). Fetch current versions from their upstreams, e.g.:

- HyperFrames core: `hyperframes`, `hyperframes-cli`, `hyperframes-registry`,
  `gsap`, `media-use` — `npx hyperframes skills update` / HeyGen HyperFrames repo
- `edit-video`, `video-storytelling`, `short-form-edit`, `make-a-video` (orchestration)
- `auto-editor-transcribe` (WyattBlue/auto-editor), `broll` (Melvynx/video-agent-skills)
- `remotion-captions`, `remotion-create`, `remotion-render` (remotion-dev/skills)
- `youtube-scriptwriting`, `sound-design-foley`, `design-engineering`, others —
  see `skills-lock.json` for exact upstream repos/commits

The master skill in this pack is written to work **without** those optional
skills: it only hard-requires Node, FFmpeg/ffprobe and the HyperFrames CLI.

## Media & asset rules (apply to your own projects)
- **Fonts:** Fraunces, Plus Jakarta Sans, JetBrains Mono — Google Fonts, SIL OFL.
- **Music:** CC0 or Attribution only (Freesound). Never `CC BY-NC`. Record
  track ID, author and licence in `ASSET_LICENSING.md` for every video.
- **B-roll:** Pixabay Content License or equivalent royalty-free; no
  watermarked/cartoon stock. Log candidate IDs incl. rejected ones.
- **Bundled SFX** (`assets/sfx/*.wav`): documented in the source workspace's
  per-project licensing reports as royalty-free/CC0 local project assets. If
  you cannot verify provenance for your use case, replace with CC0 equivalents
  (e.g. from Freesound) keeping the same filenames/triggers in
  `references/playbook.md`.
- **YouTube upload:** OAuth client secrets/tokens are private credentials —
  never commit them; each user generates their own (see `docs/SETUP.md`).
