import asyncio
import json
import math
import os
import struct
import subprocess
import wave
from pathlib import Path
import edge_tts

PROJECT_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = PROJECT_DIR / "assets"
CLIPS_DIR = ASSETS_DIR / "clips"
CLIPS_DIR.mkdir(parents=True, exist_ok=True)

VOICE = "en-US-AndrewNeural"
RATE = "-5%"

BEATS = [
    # Chapter 0: Hook & Premise
    {
        "id": 1,
        "chapter": "PROLOGUE",
        "title": "NO PLAN B",
        "scripture": "",
        "artwork": "assets/scenes/01_bible_light.png",
        "motion": "zoom-in-center",
        "pause_after": 0.70,
        "text": "Everyone talks about God's Plan B. He doesn't have one.",
    },
    {
        "id": 2,
        "chapter": "PROLOGUE",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/01_bible_light.png",
        "motion": "pan-right-slow",
        "pause_after": 0.40,
        "text": "Wait, think about how we usually read the Bible. We read it like God is constantly reacting to emergencies.",
    },
    {
        "id": 3,
        "chapter": "PROLOGUE",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/02_eden_promise.png",
        "motion": "pan-left-slow",
        "pause_after": 0.45,
        "text": "Adam eats the fruit, so God scrambles to fix creation. Israel rebels, so God pivots to the prophets. Jesus is arrested, so God salvages a tragedy at the last second.",
    },
    {
        "id": 4,
        "chapter": "PROLOGUE",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/06_spirit_wind_sanctuary.png",
        "motion": "zoom-out-slow",
        "pause_after": 0.45,
        "text": "It's a dramatic story, sure, just one problem. If you look at Scripture through the lens of Reformed theology, that's not the God of the Bible at all.",
    },
    {
        "id": 5,
        "chapter": "PROLOGUE",
        "title": "ABSOLUTE SOVEREIGNTY",
        "scripture": "Psalm 115:3",
        "artwork": "assets/scenes/06_spirit_wind_sanctuary.png",
        "motion": "zoom-in-top",
        "pause_after": 0.45,
        "text": "Reformed theology rests on one breathtaking, slightly uncomfortable truth: God is completely, effortlessly sovereign. Not just over the miracles, over the mess, too.",
    },
    {
        "id": 6,
        "chapter": "PROLOGUE",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/01_bible_light.png",
        "motion": "zoom-in-soft",
        "pause_after": 0.90,
        "text": "And once you see that, the most famous stories in the Bible suddenly click together like clockwork. Let's look at three of them.",
    },
    # Chapter 1: Eden & The First Promise
    {
        "id": 7,
        "chapter": "I. THE FIRST PROMISE",
        "title": "GENESIS 3",
        "scripture": "Genesis 3:15",
        "artwork": "assets/scenes/02_eden_promise.png",
        "motion": "zoom-in-center",
        "pause_after": 0.45,
        "text": "Start at the very beginning, Genesis chapter three. Humanity has just shattered creation in the Garden of Eden. Shame, hiding, death.",
    },
    {
        "id": 8,
        "chapter": "I. THE FIRST PROMISE",
        "title": "",
        "scripture": "Genesis 3:15",
        "artwork": "assets/scenes/02_eden_promise.png",
        "motion": "pan-right-slow",
        "pause_after": 0.45,
        "text": "If ever there were a moment for heaven to hit the panic button, this was it. Instead, before God even finishes speaking to the serpent, He drops a promise: the offspring of the woman will crush the serpent's head.",
    },
    {
        "id": 9,
        "chapter": "I. THE FIRST PROMISE",
        "title": "THE PROTOEVANGELIUM",
        "scripture": "Revelation 13:8",
        "artwork": "assets/scenes/07_cross_golgotha.png",
        "motion": "zoom-out-slow",
        "pause_after": 0.45,
        "text": "Theologians call this the first gospel. And here's the Reformed takeaway: the cross wasn't a last-minute repair job. Revelation calls Jesus the Lamb slain from before the foundation of the world.",
    },
    {
        "id": 10,
        "chapter": "I. THE FIRST PROMISE",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/01_bible_light.png",
        "motion": "pan-left-slow",
        "pause_after": 0.95,
        "text": "Redemption wasn't God's reaction to the Fall. Grace was written into the blueprint before the first star ever lit up.",
    },
    # Chapter 2: Joseph & Providence
    {
        "id": 11,
        "chapter": "II. PROVIDENCE & EVIL",
        "title": "GENESIS 50",
        "scripture": "Genesis 50:20",
        "artwork": "assets/scenes/04_egypt_harvest.png",
        "motion": "pan-right-slow",
        "pause_after": 0.40,
        "text": "Now fast-forward to Genesis fifty, to a guy who knew plenty about things falling apart: Joseph.",
    },
    {
        "id": 12,
        "chapter": "II. PROVIDENCE & EVIL",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/03_joseph_prison.png",
        "motion": "zoom-in-center",
        "pause_after": 0.45,
        "text": "Betrayed by his own brothers. Thrown in a pit. Sold into slavery. Framed for a crime he didn't commit and left to rot in an Egyptian prison for years.",
    },
    {
        "id": 13,
        "chapter": "II. PROVIDENCE & EVIL",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/03_joseph_prison.png",
        "motion": "pan-left-slow",
        "pause_after": 0.45,
        "text": "If you were in Joseph's sandals, you'd probably assume your story went completely off the rails.",
    },
    {
        "id": 14,
        "chapter": "II. PROVIDENCE & EVIL",
        "title": "\"GOD MEANT IT FOR GOOD\"",
        "scripture": "Genesis 50:20",
        "artwork": "assets/scenes/04_egypt_harvest.png",
        "motion": "zoom-in-soft",
        "pause_after": 0.45,
        "text": "Yet years later, standing as the second most powerful man in Egypt, Joseph looks his terrified brothers in the eye and says one of the most famous lines in Scripture: You meant evil against me, but God meant it for good.",
    },
    {
        "id": 15,
        "chapter": "II. PROVIDENCE & EVIL",
        "title": "",
        "scripture": "Genesis 50:20",
        "artwork": "assets/scenes/03_joseph_prison.png",
        "motion": "zoom-out-slow",
        "pause_after": 0.45,
        "text": "Notice what he doesn't say. He doesn't say, You did evil, and then God made lemonade out of it later. He uses the exact same Hebrew word for both: you meant it, and God meant it.",
    },
    {
        "id": 16,
        "chapter": "II. PROVIDENCE & EVIL",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/04_egypt_harvest.png",
        "motion": "pan-left-slow",
        "pause_after": 0.45,
        "text": "Two intentions in the very same event. Real human guilt, his brothers were genuinely responsible for their sin. And real divine providence, God was guiding every single step to save a nation from famine.",
    },
    {
        "id": 17,
        "chapter": "II. PROVIDENCE & EVIL",
        "title": "CONCURRENCE",
        "scripture": "Westminster Confession V.1",
        "artwork": "assets/scenes/04_egypt_harvest.png",
        "motion": "zoom-in-top",
        "pause_after": 0.95,
        "text": "That's what Reformed theology calls concurrence. God never commits evil, and He never turns us into puppets, yet nothing in the universe slips past His decree.",
    },
    # Chapter 3: Ezekiel & Sovereign Grace
    {
        "id": 18,
        "chapter": "III. SOVEREIGN GRACE",
        "title": "EZEKIEL 37",
        "scripture": "Ezekiel 37:1–14",
        "artwork": "assets/scenes/05_dry_bones_valley.png",
        "motion": "zoom-out-slow",
        "pause_after": 0.40,
        "text": "Still, maybe you're thinking, Okay, God runs history, but what about salvation? Don't I at least meet God halfway?",
    },
    {
        "id": 19,
        "chapter": "III. SOVEREIGN GRACE",
        "title": "VALLEY OF DRY BONES",
        "scripture": "Ezekiel 37:1",
        "artwork": "assets/scenes/05_dry_bones_valley.png",
        "motion": "pan-right-slow",
        "pause_after": 0.40,
        "text": "Enter Ezekiel chapter thirty-seven, one of the eeriest scenes in the entire Bible.",
    },
    {
        "id": 20,
        "chapter": "III. SOVEREIGN GRACE",
        "title": "",
        "scripture": "Ezekiel 37:2",
        "artwork": "assets/scenes/05_dry_bones_valley.png",
        "motion": "zoom-in-center",
        "pause_after": 0.45,
        "text": "God drops the prophet Ezekiel into a valley packed with dry, bleached human bones. Not sick people. Not struggling people. Completely dead, sun-baked skeletons.",
    },
    {
        "id": 21,
        "chapter": "III. SOVEREIGN GRACE",
        "title": "\"LORD, YOU KNOW\"",
        "scripture": "Ezekiel 37:3",
        "artwork": "assets/scenes/05_dry_bones_valley.png",
        "motion": "pan-left-slow",
        "pause_after": 0.45,
        "text": "Then God asks Ezekiel a ridiculous question: Son of man, can these bones live? And Ezekiel gives the most honest Reformed answer in history: Lord, you know.",
    },
    {
        "id": 22,
        "chapter": "III. SOVEREIGN GRACE",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/05_dry_bones_valley.png",
        "motion": "zoom-in-soft",
        "pause_after": 0.45,
        "text": "Ezekiel doesn't hand the bones a self-help seminar. He doesn't tell them to take the first step toward God. Dead people don't take first steps.",
    },
    {
        "id": 23,
        "chapter": "III. SOVEREIGN GRACE",
        "title": "",
        "scripture": "Ezekiel 37:5–10",
        "artwork": "assets/scenes/06_spirit_wind_sanctuary.png",
        "motion": "zoom-in-center",
        "pause_after": 0.45,
        "text": "Instead, God commands Ezekiel to preach His Word, and then God's Spirit sweeps through the valley, rattling bone to bone, pulling sinew and flesh together, and breathing life into what was completely dead.",
    },
    {
        "id": 24,
        "chapter": "III. SOVEREIGN GRACE",
        "title": "MADE ALIVE IN CHRIST",
        "scripture": "Ephesians 2:1–5",
        "artwork": "assets/scenes/06_spirit_wind_sanctuary.png",
        "motion": "pan-right-slow",
        "pause_after": 0.45,
        "text": "Paul echoes the exact same picture in Ephesians two: You were dead in your trespasses and sins, but God, being rich in mercy, made us alive together with Christ.",
    },
    {
        "id": 25,
        "chapter": "III. SOVEREIGN GRACE",
        "title": "MONERGISM",
        "scripture": "Ephesians 2:8–9",
        "artwork": "assets/scenes/06_spirit_wind_sanctuary.png",
        "motion": "zoom-out-slow",
        "pause_after": 0.95,
        "text": "In Reformed theology, that's called monergism: salvation from start to finish is God's work. We don't rescue ourselves and hand God the trophy. God raises the dead, and all we bring to the table is the sin that needed forgiving.",
    },
    # Chapter 4: The Cross & Victory
    {
        "id": 26,
        "chapter": "IV. THE DEFINITE PLAN",
        "title": "ACTS 2:23",
        "scripture": "Acts 2:23",
        "artwork": "assets/scenes/07_cross_golgotha.png",
        "motion": "zoom-in-center",
        "pause_after": 0.45,
        "text": "And all of these threads, providence, human sin, sovereign grace, collide at one hill outside Jerusalem.",
    },
    {
        "id": 27,
        "chapter": "IV. THE DEFINITE PLAN",
        "title": "",
        "scripture": "Acts 2:23",
        "artwork": "assets/scenes/07_cross_golgotha.png",
        "motion": "pan-left-slow",
        "pause_after": 0.45,
        "text": "In Acts chapter two, Peter preaches about the crucifixion and puts both halves of the puzzle in a single sentence. He says Jesus was delivered up according to the definite plan and foreknowledge of God, and yet you crucified and killed Him by the hands of lawless men.",
    },
    {
        "id": 28,
        "chapter": "IV. THE DEFINITE PLAN",
        "title": "",
        "scripture": "",
        "artwork": "assets/scenes/07_cross_golgotha.png",
        "motion": "zoom-in-top",
        "pause_after": 0.45,
        "text": "Think about that. The darkest injustice in human history wasn't an accident that caught heaven off guard. It was the exact center of God's eternal plan to rescue sinners.",
    },
    {
        "id": 29,
        "chapter": "IV. THE DEFINITE PLAN",
        "title": "THE DAWN OF LIFE",
        "scripture": "1 Corinthians 15:54–57",
        "artwork": "assets/scenes/08_empty_tomb_dawn.png",
        "motion": "zoom-out-slow",
        "pause_after": 0.90,
        "text": "Every villain thought they were winning. Every disciple thought everything was lost. Yet the sovereign King was turning the worst Friday in history into the dawn of eternal life.",
    },
    # Chapter 5: Conclusion & Soli Deo Gloria
    {
        "id": 30,
        "chapter": "EPILOGUE",
        "title": "OUR ONLY COMFORT",
        "scripture": "Heidelberg Catechism Q&A 1",
        "artwork": "assets/scenes/01_bible_light.png",
        "motion": "zoom-in-soft",
        "pause_after": 0.45,
        "text": "That's why Reformed theology isn't some cold, dusty debate for ivory-tower professors. It's actually the deepest comfort you can hold onto when life stops making sense.",
    },
    {
        "id": 31,
        "chapter": "EPILOGUE",
        "title": "",
        "scripture": "Romans 8:28",
        "artwork": "assets/scenes/08_empty_tomb_dawn.png",
        "motion": "pan-right-slow",
        "pause_after": 0.50,
        "text": "Because if God didn't panic in Eden, didn't lose control in Joseph's prison, didn't fail in Ezekiel's valley, and turned the cross itself into victory, then whatever storm you're standing in right now isn't outside His hands either.",
    },
    {
        "id": 32,
        "chapter": "EPILOGUE",
        "title": "SOLI DEO GLORIA",
        "scripture": "Romans 11:36",
        "artwork": "assets/scenes/01_bible_light.png",
        "motion": "zoom-out-slow",
        "pause_after": 2.20,
        "text": "God doesn't have a Plan B, because His Plan A never fails. If you want to explore more Bible stories through a deeper theological lens, subscribe and tell me in the comments which story we should unpack next.",
    },
]


def probe_duration(path: Path) -> float:
    res = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(res.stdout.strip())


async def synth_all():
    sem = asyncio.Semaphore(4)

    async def synth_one(beat):
        out_mp3 = CLIPS_DIR / f"beat_{beat['id']:02d}.mp3"
        async with sem:
            comm = edge_tts.Communicate(beat["text"], voice=VOICE, rate=RATE)
            await comm.save(str(out_mp3))
        return out_mp3

    await asyncio.gather(*(synth_one(b) for b in BEATS))


def make_silence_wav(duration: float, out_path: Path, sr: int = 44100):
    n_samples = int(round(duration * sr))
    with wave.open(str(out_path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(b"\x00\x00\x00\x00" * n_samples)


def generate_ambient_pad(total_duration: float, out_mp3: Path):
    """Generate a warm, contemplative Baroque-inspired low string/organ pad in D minor -> D major."""
    sr = 22050
    n_samples = int(round((total_duration + 1.0) * sr))
    raw_wav = ASSETS_DIR / "_ambient_raw.wav"

    # Chord progression in Hz (gentle, slow-breathing harmonic bed)
    # D2=73.42, A2=110.00, D3=146.83, F3=174.61, E3=164.81, C3=130.81, Bb2=116.54, F#3=185.00
    chords = [
        (73.42, 110.00, 146.83, 174.61),  # Dm (Prologue)
        (65.41, 130.81, 164.81, 196.00),  # C  (Eden/Promise)
        (58.27, 116.54, 146.83, 174.61),  # Bb (Joseph's Pit)
        (73.42, 110.00, 146.83, 174.61),  # Dm (Dry Bones)
        (55.00, 110.00, 130.81, 164.81),  # Am (The Cross)
        (73.42, 110.00, 146.83, 185.00),  # D major (Dawn & Epilogue)
    ]

    seg_len = max(total_duration / len(chords), 10.0)
    two_pi = 2.0 * math.pi

    with wave.open(str(raw_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)

        chunk_size = 4096
        for start_i in range(0, n_samples, chunk_size):
            end_i = min(start_i + chunk_size, n_samples)
            buf = bytearray()
            for i in range(start_i, end_i):
                t = i / sr
                idx_f = min(t / seg_len, len(chords) - 1.0001)
                idx0 = int(idx_f)
                idx1 = min(idx0 + 1, len(chords) - 1)
                frac = idx_f - idx0
                # Smooth crossfade in the final 25% of each chord segment
                blend = 0.0 if frac < 0.75 else (frac - 0.75) / 0.25
                blend = 0.5 - 0.5 * math.cos(blend * math.pi)

                # Slow breathing swell
                breath = 0.78 + 0.22 * math.sin(two_pi * 0.07 * t)

                val_l = 0.0
                val_r = 0.0
                for c_idx, weight in ((idx0, 1.0 - blend), (idx1, blend)):
                    if weight <= 0.001:
                        continue
                    f0, f1, f2, f3 = chords[c_idx]
                    # Warm organ/strings harmonic blend with tiny stereo detune
                    s_l = (
                        0.40 * math.sin(two_pi * f0 * t)
                        + 0.22 * math.sin(two_pi * f1 * t + 0.3)
                        + 0.20 * math.sin(two_pi * f2 * t + 0.7)
                        + 0.12 * math.sin(two_pi * f3 * t + 1.1)
                        + 0.06 * math.sin(two_pi * (f2 * 2.0) * t)
                    )
                    s_r = (
                        0.40 * math.sin(two_pi * (f0 * 1.0015) * t + 0.2)
                        + 0.22 * math.sin(two_pi * (f1 * 0.9988) * t + 0.5)
                        + 0.20 * math.sin(two_pi * (f2 * 1.0012) * t + 0.9)
                        + 0.12 * math.sin(two_pi * (f3 * 0.999) * t + 1.4)
                        + 0.06 * math.sin(two_pi * (f2 * 2.001) * t + 0.4)
                    )
                    val_l += weight * s_l
                    val_r += weight * s_r

                # Fade in 2s, fade out 3.5s
                env = 1.0
                if t < 2.0:
                    env = t / 2.0
                elif t > total_duration - 3.5:
                    env = max(0.0, (total_duration - t) / 3.5)

                amp = 0.22 * breath * env
                sl = max(-32767, min(32767, int(val_l * amp * 32767)))
                sr_v = max(-32767, min(32767, int(val_r * amp * 32767)))
                buf += struct.pack("<hh", sl, sr_v)
            wf.writeframes(buf)

    # Warm lowpass filter + gentle stereo hall effect via ffmpeg
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(raw_wav),
            "-af",
            "lowpass=f=680,aecho=0.8:0.88:60|90:0.25|0.18",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "128k",
            str(out_mp3),
        ],
        check=True,
        capture_output=True,
    )
    raw_wav.unlink(missing_ok=True)


def main():
    print(f"Synthesizing {len(BEATS)} beats with edge-tts ({VOICE}, rate={RATE})...")
    asyncio.run(synth_all())

    # Convert each beat mp3 to uniform 44.1kHz stereo wav, measure duration, and build timeline
    concat_lines = []
    timeline_beats = []
    cursor = 0.60  # 0.6s dramatic lead-in before hook

    lead_in_wav = CLIPS_DIR / "silence_lead_in.wav"
    make_silence_wav(cursor, lead_in_wav)
    concat_lines.append(f"file '{lead_in_wav.as_posix()}'")

    for beat in BEATS:
        mp3_path = CLIPS_DIR / f"beat_{beat['id']:02d}.mp3"
        wav_path = CLIPS_DIR / f"beat_{beat['id']:02d}.wav"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(mp3_path),
                "-ar",
                "44100",
                "-ac",
                "2",
                str(wav_path),
            ],
            check=True,
            capture_output=True,
        )
        dur = probe_duration(wav_path)
        pause = beat["pause_after"]
        start_time = round(cursor, 3)
        speech_end = round(cursor + dur, 3)
        slot_end = round(cursor + dur + pause, 3)

        timeline_beats.append(
            {
                "id": beat["id"],
                "chapter": beat["chapter"],
                "title": beat["title"],
                "scripture": beat["scripture"],
                "artwork": beat["artwork"],
                "motion": beat["motion"],
                "text": beat["text"],
                "start": start_time,
                "speechEnd": speech_end,
                "end": slot_end,
                "duration": round(dur + pause, 3),
            }
        )

        concat_lines.append(f"file '{wav_path.as_posix()}'")
        pause_wav = CLIPS_DIR / f"pause_{beat['id']:02d}.wav"
        make_silence_wav(pause, pause_wav)
        concat_lines.append(f"file '{pause_wav.as_posix()}'")
        cursor += dur + pause

    total_duration = round(cursor, 3)
    concat_file = CLIPS_DIR / "concat.txt"
    concat_file.write_text("\n".join(concat_lines), encoding="utf-8")

    narration_mp3 = ASSETS_DIR / "narration.mp3"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_file),
            "-af",
            "loudnorm=I=-16:TP=-1.5:LRA=11",
            "-c:a",
            "libmp3lame",
            "-b:a",
            "192k",
            str(narration_mp3),
        ],
        check=True,
        capture_output=True,
    )

    actual_total = round(probe_duration(narration_mp3), 3)
    print(f"Created {narration_mp3} ({actual_total:.2f}s / {actual_total/60:.2f} min)")

    print("Generating ambient Baroque harmonic pad...")
    ambient_mp3 = ASSETS_DIR / "ambient.mp3"
    generate_ambient_pad(actual_total, ambient_mp3)
    print(f"Created {ambient_mp3}")

    beats_json = ASSETS_DIR / "beats.json"
    beats_json.write_text(
        json.dumps(
            {
                "voice": VOICE,
                "rate": RATE,
                "totalDuration": actual_total,
                "beats": timeline_beats,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    print(f"Wrote {beats_json}")


if __name__ == "__main__":
    main()
