# Animated Shorts Starter

A brand-neutral starter for 55-70 s vertical animated explainer shorts (3D cartoon world, burned-in captions, synthesized music, free voice) built on Remotion + three.js. **Claude Code drives it**: open this folder in Claude Code and say "start", and it interviews you for your brand details and asks for your assets (see `CLAUDE.md`).

- `brand.config.json`: your name/watermark, palette, voice, caption style (filled in by Claude)
- `projects/<topic>/`: script, voice, captions, audio, and `assets/` (git-ignored)
- `app/`: Remotion project; `app/src/videos/demo/` is a working demo scene
- `pipeline/`: voice (edge-tts), captions (.srt + word timings), audio mix

Quick start: `cd app && npm install`, `pip install -r requirements.txt`, then `node scripts/stills.mjs Demo out/d_ 100,700 0.5`.

Credits: renderer and templates from [claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (MIT), see `NOTICE.md`.
