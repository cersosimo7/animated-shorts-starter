"""usage (run inside projects/<name>/): python ../../pipeline/make_voice.py
Reads SCRIPT.md numbered lines ("1. text"), voice from ../../brand.config.json. Writes voice/voice.mp3 + voice/words.json (word timings)."""
import asyncio, json, os, re
import edge_tts
cfg = json.load(open(os.environ.get("BRAND_CONFIG", "../../brand.config.json"), encoding="utf-8"))["voice"]
VOICE, RATE = cfg["name"], cfg["rate"]
text = " ".join(l.split(". ", 1)[1] for l in open("SCRIPT.md", encoding="utf-8").read().splitlines() if re.match(r"^\d+\. ", l))
os.makedirs("voice", exist_ok=True)
async def main():
    c = edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary")
    words, audio = [], bytearray()
    async for ch in c.stream():
        if ch["type"] == "audio": audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            words.append({"w": ch["text"], "s": ch["offset"] / 1e7, "e": (ch["offset"] + ch["duration"]) / 1e7})
    open("voice/voice.mp3", "wb").write(audio)
    json.dump(words, open("voice/words.json", "w"), indent=1)
    print(len(words), "words, last end", words[-1]["e"])
for _try in range(6):  # the free edge-tts service sometimes answers "No audio received"; retrying works
    try:
        asyncio.run(main()); break
    except edge_tts.exceptions.NoAudioReceived:
        print("no audio, retrying..."); import time; time.sleep(3)
else:
    raise SystemExit("voice generation failed after 6 tries")
