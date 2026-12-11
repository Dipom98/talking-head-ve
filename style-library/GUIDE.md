# Style Library Guide

Read `skills/talking-head-ve/references/rules.md` (hard rules + style picker)
and `style-library/registry.json` before starting any new composition.

1. Match the requested style (`Style 1`–`5`, or a documented hybrid).
2. Read the chosen folder's `DESIGN.md`, `tokens.css`, `template.html`.
   (Inspect `ref/` frames if your workspace includes them.)
3. Enforce every hard rule in `references/rules.md` before rendering.
4. Copy the chosen template into the project, localise CSS/fonts/GSAP and all
   media, fill slots with real copy, wire timing from the retimed transcript.
   Copying a template without its dependencies produces an incomplete asset.
5. New style? Add `style-library/styles/0N-<slug>/`, register it in
   `registry.json`, and document best-for / pipeline / motion grammar / rules.

Templates ship with demo timing and placeholder copy — never render them
as-is into a client video. Library files stay generic; project-specific copy,
handles, and framing calibrations live in the project's own `DESIGN.md`.
