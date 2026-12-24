<div align="center">

# 🎬 Animated Shorts Starter

**Turn an idea, an article or a product update into a 60-second animated short, with Claude doing the heavy lifting.**

3D cartoon world · flat characters · burned-in captions · synthesized music · free AI voice · all rendered on your own PC

![Remotion](https://img.shields.io/badge/Remotion-4-0b84f3) ![three.js](https://img.shields.io/badge/three.js-0.187-black) ![Claude Code](https://img.shields.io/badge/built%20for-Claude%20Code-d97757) ![License](https://img.shields.io/badge/license-MIT-green)

<img src="docs/preview.jpg" alt="Frames from the demo scene" width="100%">

<img src="docs/office-preview.jpg" alt="Frames from the Office template" width="100%">

<sub>The <b>Office</b> template (any topic, your brand colors) and the original bridge demo above it.</sub>

</div>

---

## 🎛️ Three engines, one workflow

| | **Office template** (ours) | **claude-animation-skills** (bundled) |
|---|---|---|
| Best for | full 60 s explainers: acting characters, in-world screens, your screenshots | quick distinctive clips in 16 looks (PS2, Sims, Roblox, Vox, Kurzgesagt, Minecraft, graph, map route...) |
| Output | video + voice + music + captions | silent clip, finished by `pipeline/finish.py` |
| Brand | `brand.config.json` palette, watermark, voice | same, applied at the finish step |

**Plus `styles/code-explainer/`**, built for software knowledge: typed code, Setup-style UI with a clicking cursor, before/after bars and tables, all timed to the voice and fed with the real examples from your source doc.

<img src="docs/breakdown-example.jpg" alt="Example: the breakdown style explaining app layers, finished with captions" width="260" align="right">

Example: the `breakdown` style explaining the layers of a mobile app, finished with voice and captions by `finish.py`.

Claude asks for your topic, recommends a style, builds it, and runs everything through the same brand, captions, audio and QA steps.

## ✨ What you get

| | |
|---|---|
| 🧠 **Claude-guided setup** | Open the folder in Claude Code and say *"start"*. Claude interviews you (brand, colors, voice, platforms) and tells you which assets to drop where. |
| 🎙️ **Free voice + captions** | [edge-tts](https://github.com/rany2/edge-tts) voice-over with word-level timing → karaoke-style burned-in captions and an `.srt` file. |
| 🎵 **Generated audio** | Music bed, whooshes and pops are synthesized in Python: no samples, no licensing worries. |
| 🎥 **Cinematic 3D look** | Ink outlines, depth-of-field, bloom, gliding cameras, via three.js inside [Remotion](https://www.remotion.dev/). |
| 🔒 **Your brand stays yours** | Everything personal lives in `brand.config.json` and `projects/<topic>/assets/` (git-ignored). The engine is brand-neutral. |
| ✅ **Built-in QA habits** | Stills before renders, loudness target (-14 LUFS), frozen/black-frame checks, accessibility captions on by default. |

## 🚀 Quick start

```bash
git clone https://github.com/cersosimo7/animated-shorts-starter
cd animated-shorts-starter
cd app && npm install && cd ..
pip install -r requirements.txt

# check that everything works: render two frames of the demo scene
cd app && node scripts/stills.mjs Office out/office_ 150,560 0.5
```

You need **Node 20+, Python 3.10+, ffmpeg and Google Chrome**. If Chrome isn't found, set `CHROME_PATH`. Set `REMOTION_TMP` to a folder on a roomy drive, because Remotion bundles are big.

## 🤖 Make your first video (let Claude drive)

1. Open the folder in [Claude Code](https://claude.com/claude-code).
2. Say **"start"**. Claude reads [`CLAUDE.md`](CLAUDE.md) and runs the onboarding:
   - 🏷️ brand or channel name and an optional faint watermark
   - 🎨 your palette (or it picks one from your logo or site)
   - 🗣️ voice, language and speed
   - 📱 platforms and length
   - 🖼️ the assets you'll provide (logos, screenshots, article text), and exactly where to put them
3. Give it a topic. It drafts a script, **waits for your OK**, then voices, captions, builds the scenes, checks stills, renders, mixes audio and writes the post copy.
4. You review the video and post it yourself. Claude never posts for you.

## 🗂️ How it's organized

```
brand.config.json        your name, watermark, palette, voice, caption style
CLAUDE.md                the playbook Claude follows (onboarding + per-video loop)
app/                     Remotion project
  src/videos/office/     default template: modern office, acting characters, in-world screens
  src/videos/demo/       original bridge demo scene
  scripts/               stills, render, events
pipeline/                voice, captions, audio mix; finish.py makes ANY silent clip post-ready
claude-animated-shorts/  upstream 3D skill the Office engine grew from (SKILL.md, style bible, references)
claude-animation-skills/ 16 quick styles (PS2, Sims, Roblox, Vox, Kurzgesagt, graph, map route...)
projects/<topic>/        SCRIPT.md, voice, captions, audio
  assets/                YOUR images and logos (never committed)
```

## 🎞️ The pipeline at a glance

```
topic + source ─▶ SCRIPT.md ─▶ voice + word timings ─▶ captions (.srt + burned-in)
                                      │
   story.ts (shots, cameras, who does what) ─▶ stills check ─▶ full render
                                      │
                       synthesized audio mix ─▶ ffmpeg mux ─▶ video.mp4 + post copy
```

## 💡 Tips

- Match the setting to the topic: tech and business stories work best in a modern office with screens, not a medieval town.
- Give your characters verbs: walking, carrying, pointing, tapping, cheering. Static people make boring shorts.
- Screenshots and diagrams land best on in-world screens, not popped over the scene.
- Keep captions inside the safe area so platform buttons don't cover them (default: 330 px from the bottom).

## 🙏 Credits & license

[claude-animation-skills](https://github.com/artemnovitckii/claude-animation-skills) by Artem Novitckii (MIT) is bundled in [`claude-animation-skills/`](claude-animation-skills/).

The complete upstream skill is bundled in [`claude-animated-shorts/`](claude-animated-shorts/) (from [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) by Mr omi, MIT). See [`NOTICE.md`](NOTICE.md). Released under the [MIT License](LICENSE). Use your own stories, characters and voice: this repo ships the engine, not content.
