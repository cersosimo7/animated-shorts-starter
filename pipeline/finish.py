"""Finish ANY silent video (from the Office/Demo scenes or from claude-animation-skills) into a post-ready short.
usage:  python pipeline/finish.py projects/<name> [--video silent.mp4] [--no-burn]
Needs in projects/<name>/: SCRIPT.md (numbered voice-over lines) and the silent video (default silent.mp4).
Does: voice (brand voice) -> captions (.srt + word timings) -> synthesized music bed + effects -> mux,
      burns captions + faint watermark (unless --no-burn, for scenes that already draw them), loudnorm -14 LUFS.
Writes projects/<name>/final.mp4 and captions.srt."""
import json, os, re, shutil, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(here)
args = sys.argv[1:]
proj = os.path.abspath(args[0]); burn = "--no-burn" not in args
video = os.path.join(proj, args[args.index("--video") + 1] if "--video" in args else "silent.mp4")
brand = json.load(open(os.environ.get("BRAND_CONFIG", os.path.join(root, "brand.config.json")), encoding="utf-8"))  # BRAND_CONFIG lets a private brand live outside the repo

def ffmpeg():
    p = os.environ.get("FFMPEG") or shutil.which("ffmpeg")
    if p: return p
    import imageio_ffmpeg; return imageio_ffmpeg.get_ffmpeg_exe()
FF = ffmpeg()
def run(cmd, cwd=proj, **k): subprocess.run(cmd, cwd=cwd, check=True, **k)
def duration(path):
    r = subprocess.run([FF, "-i", path], capture_output=True, text=True).stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r); return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])

py = sys.executable
for _try in range(3):  # edge-tts sometimes answers "No audio received"; a retry works
    if subprocess.run([py, "-I", os.path.join(here, "make_voice.py")], cwd=proj).returncode == 0: break
else: sys.exit("voice generation failed")
run([FF, "-y", "-loglevel", "error", "-i", "voice/voice.mp3", "-ar", "48000", "-ac", "1", "voice/voice.wav"])
run([py, "-I", os.path.join(here, "make_captions.py")])
vid_len = duration(video)
voice_end = json.load(open(os.path.join(proj, "voice/words.json")))[-1]["e"] + 0.9
total = max(vid_len, voice_end)
if not os.path.exists(os.path.join(proj, "events.json")):
    json.dump({"total": round(total * 30), "fps": 30, "cuts": [], "panels": []}, open(os.path.join(proj, "events.json"), "w"))
run([py, "-I", os.path.join(here, "make_audio.py")])

vf = [f"tpad=stop_mode=clone:stop_duration={max(0, total - vid_len):.2f}"]
if burn:
    srt = "captions.srt"
    col = brand["captions"]["highlightColor"].lstrip("#")
    mv = brand["captions"].get("finishMarginPx", 200)  # px from the bottom; keep clear of the clip's own labels
    vf.append(f"subtitles={srt}:force_style='FontName=Arial,Bold=1,FontSize=14,PrimaryColour=&H00FFFFFF,OutlineColour=&H00382317,BorderStyle=1,Outline=1.2,Shadow=0,Alignment=2,MarginV={round(mv * 288 / 1920)}'")
    wm = brand["watermark"]["text"].replace("'", "").replace(":", " ")
    ttf = next((x for x in ("C:/Windows/Fonts/arialbd.ttf", "/System/Library/Fonts/Supplemental/Arial Bold.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf") if os.path.exists(x)), None)
    fontopt = f":fontfile='{ttf.replace(':', chr(92) + ':')}'" if ttf else ""
    if wm: vf.append(f"drawtext=text='{wm}'{fontopt}:fontcolor=white@{brand['watermark']['opacity']}:fontsize=40:x=w-tw-64:y=74")
vf.append("scale=in_range=pc:out_range=tv,format=yuv420p")
run([FF, "-y", "-loglevel", "error", "-i", video, "-i", "audio/mix.wav", "-map", "0:v:0", "-map", "1:a:0", "-vf", ",".join(vf),
     "-c:v", "libx264", "-preset", "slow", "-crf", "23", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
     "-movflags", "+faststart", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-shortest", "final.mp4"])
print("done:", os.path.join(proj, "final.mp4"))
