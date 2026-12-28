import html
import json
import math
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parent.parent
ASSETS_DIR = PROJECT_DIR / "assets"
BEATS_PATH = ASSETS_DIR / "beats.json"
WHISPER_PATH = ASSETS_DIR / "narration.json"
OUT_HTML = PROJECT_DIR / "index.html"

ARTWORK_TO_SCENE = {
    "assets/scenes/01_bible_light.png": "scene-bible",
    "assets/scenes/02_eden_promise.png": "scene-eden",
    "assets/scenes/03_joseph_prison.png": "scene-prison",
    "assets/scenes/04_egypt_harvest.png": "scene-egypt",
    "assets/scenes/05_dry_bones_valley.png": "scene-bones",
    "assets/scenes/06_spirit_wind_sanctuary.png": "scene-sanctuary",
    "assets/scenes/07_cross_golgotha.png": "scene-cross",
    "assets/scenes/08_empty_tomb_dawn.png": "scene-dawn",
}


def clean_whisper_words(words: list):
    """Fix minor base.en ASR slips while preserving exact Whisper word timestamps."""
    single_map = {
        "Rayal": "real",
        "Devine": "divine",
        "Monogism.": "monergism:",
        "Monogism,": "monergism:",
        "Monogism": "monergism",
        "various": "eeriest",
    }
    for w in words:
        if w["word"] in single_map:
            w["word"] = single_map[w["word"]]

    # Clean known two-word / three-word ASR slips in place
    for i in range(len(words) - 2):
        tri = (words[i]["word"].lower(), words[i + 1]["word"].lower(), words[i + 2]["word"].lower())
        if tri == ("some", "big", "skeletons."):
            words[i]["word"] = "sun-baked"
            words[i + 1]["word"] = "skeletons."
            words[i + 2]["word"] = ""
        elif tri == ("rich", "and", "mercy,"):
            words[i + 1]["word"] = "in"
        elif tri == ("panic", "and", "eden,"):
            words[i + 1]["word"] = "in"
        elif tri == ("is", "an", "outside"):
            words[i]["word"] = "isn't"
            words[i + 1]["word"] = ""
        elif tri == ("that", "people", "don't"):
            words[i]["word"] = "Dead"
        elif tri == ("his", "plan", "never"):
            words[i + 1]["word"] = "Plan A"

    return [w for w in words if w["word"]]


def build_caption_phrases(whisper_data: dict, max_words: int = 7, max_chars: int = 44):
    """Group Whisper word-level timestamps into balanced, readable caption phrases."""
    words = []
    for seg in whisper_data.get("segments", []):
        for w in seg.get("words", []):
            txt = (w.get("word") or "").strip()
            if not txt:
                continue
            start = float(w.get("start", seg.get("start", 0.0)))
            end = float(w.get("end", start + 0.2))
            if end < start:
                end = start + 0.15
            words.append({"word": txt, "start": round(start, 3), "end": round(end, 3)})

    words = clean_whisper_words(words)

    phrases = []
    buf = []
    buf_chars = 0

    def flush():
        nonlocal buf, buf_chars
        if not buf:
            return
        phrases.append(
            {
                "start": buf[0]["start"],
                "end": buf[-1]["end"],
                "words": buf,
            }
        )
        buf = []
        buf_chars = 0

    for idx, w in enumerate(words):
        if buf:
            gap = w["start"] - buf[-1]["end"]
            prev_word = buf[-1]["word"]
            ends_sentence = prev_word.endswith((".", "!", "?", ";", ":"))
            ends_clause = prev_word.endswith((",", "—", "-")) and len(buf) >= 4
            too_long = (len(buf) >= max_words) or (buf_chars + len(w["word"]) + 1 > max_chars)
            if gap > 0.42 or ends_sentence or ends_clause or too_long:
                flush()
        buf.append(w)
        buf_chars += len(w["word"]) + 1

    flush()

    # Smooth phrase end times slightly (up to +0.25s without overlapping next phrase)
    for i, ph in enumerate(phrases):
        next_start = phrases[i + 1]["start"] if i + 1 < len(phrases) else ph["end"] + 0.4
        ph["displayEnd"] = round(min(ph["end"] + 0.22, max(ph["end"], next_start - 0.04)), 3)
        ph["duration"] = round(max(0.25, ph["displayEnd"] - ph["start"]), 3)

    return phrases


def merge_scene_blocks(beats: list):
    """Merge consecutive beats using the same SVG scene so transitions stay buttery smooth."""
    blocks = []
    for b in beats:
        scene_key = ARTWORK_TO_SCENE.get(b["artwork"], "scene-bible")
        if blocks and blocks[-1]["sceneKey"] == scene_key:
            blocks[-1]["end"] = b["end"]
            blocks[-1]["beats"].append(b)
        else:
            blocks.append(
                {
                    "index": len(blocks),
                    "sceneKey": scene_key,
                    "start": b["start"],
                    "end": b["end"],
                    "beats": [b],
                }
            )
    # Extend first block back to 0.0 so lead-in isn't blank
    if blocks:
        blocks[0]["start"] = 0.0
    # Add 0.8s overlap tail on non-final blocks for smooth crossfades
    for i, blk in enumerate(blocks):
        if i < len(blocks) - 1:
            blk["renderEnd"] = round(blk["end"] + 0.85, 3)
        else:
            blk["renderEnd"] = blk["end"]
        blk["duration"] = round(blk["renderEnd"] - blk["start"], 3)
    return blocks


def build_deterministic_dust(count: int = 34):
    """Deterministic golden dust motes using golden-ratio quasi-random sequence (no Math.random)."""
    phi = 0.61803398875
    motes = []
    for i in range(count):
        x = round(((i * phi * 1.37) % 1.0) * 1240 + 20, 1)
        y = round((((i * 0.381966 + 0.17) % 1.0)) * 620 + 50, 1)
        r = round(1.1 + ((i * 7) % 5) * 0.48, 2)
        op = round(0.18 + ((i * 11) % 6) * 0.09, 2)
        dx = round((((i * 13) % 9) - 4) * 14, 1)
        dy = round(-(35 + ((i * 17) % 7) * 16), 1)
        period = round(9.0 + ((i * 5) % 8) * 1.9, 2)
        delay = round(((i * 2.3) % period), 2)
        motes.append(
            {
                "id": f"mote-{i}",
                "x": x,
                "y": y,
                "r": r,
                "op": op,
                "dx": dx,
                "dy": dy,
                "period": period,
                "delay": delay,
            }
        )
    return motes


def main():
    beats_data = json.loads(BEATS_PATH.read_text(encoding="utf-8"))
    whisper_data = json.loads(WHISPER_PATH.read_text(encoding="utf-8"))

    beats = beats_data["beats"]
    total_duration = round(float(beats_data["totalDuration"]), 3)
    scene_blocks = merge_scene_blocks(beats)
    phrases = build_caption_phrases(whisper_data)
    motes = build_deterministic_dust(34)

    # Also compute chapter segments for the top chapter indicator
    chapters = []
    for b in beats:
        ch = b["chapter"]
        if chapters and chapters[-1]["chapter"] == ch:
            chapters[-1]["end"] = b["end"]
        else:
            chapters.append({"chapter": ch, "start": b["start"], "end": b["end"]})
    if chapters:
        chapters[0]["start"] = 0.0
        chapters[-1]["end"] = total_duration

    # Build HTML for scene blocks
    scene_html_parts = []
    for blk in scene_blocks:
        scene_html_parts.append(
            f'      <div id="scene-block-{blk["index"]}" class="clip scene-slot" '
            f'data-layout-allow-overflow="true" '
            f'data-scene="{blk["sceneKey"]}" data-start="{blk["start"]}" '
            f'data-duration="{blk["duration"]}" data-track-index="0"></div>'
        )
    scenes_html = "\n".join(scene_html_parts)

    # Build HTML for chapter pills (top left)
    chapter_html_parts = []
    for i, ch in enumerate(chapters):
        dur = round(ch["end"] - ch["start"], 3)
        chapter_html_parts.append(
            f'      <div id="chapter-{i}" class="clip chapter-badge" '
            f'data-start="{ch["start"]}" data-duration="{dur}" data-track-index="2">'
            f'<span class="chapter-dot"></span>{html.escape(ch["chapter"])}</div>'
        )
    chapters_html = "\n".join(chapter_html_parts)

    # Build HTML for editorial title / scripture callouts
    callout_html_parts = []
    callouts_meta = []
    for b in beats:
        if not b["title"] and not b["scripture"]:
            continue
        # Show callout cleanly during the beat (capped to 6.5s so it doesn't linger too long)
        c_start = round(b["start"] + 0.15, 3)
        c_dur = round(min(b["duration"] - 0.3, 6.2), 3)
        if c_dur < 1.2:
            c_dur = round(max(1.2, b["duration"] - 0.15), 3)
        is_hero = b["id"] in (1, 32)
        cid = f"callout-{b['id']}"
        callouts_meta.append(
            {"id": cid, "start": c_start, "duration": c_dur, "hero": is_hero}
        )
        title_html = (
            f'<span class="callout-title">{html.escape(b["title"])}</span>'
            if b["title"]
            else ""
        )
        ref_html = (
            f'<span class="callout-ref">{html.escape(b["scripture"])}</span>'
            if b["scripture"]
            else ""
        )
        rule_html = '<span class="callout-rule"></span>' if b["title"] else ""
        cls = "clip callout-card hero-card" if is_hero else "clip callout-card"
        callout_html_parts.append(
            f'      <div id="{cid}" class="{cls}" data-start="{c_start}" '
            f'data-duration="{c_dur}" data-track-index="3">'
            f"{ref_html}{title_html}{rule_html}</div>"
        )
    callouts_html = "\n".join(callout_html_parts)

    # Build HTML for Whisper-synced phrase captions (use <span> box to avoid nested-div lint warning)
    caption_html_parts = []
    for i, ph in enumerate(phrases):
        word_spans = []
        for wi, w in enumerate(ph["words"]):
            word_spans.append(
                f'<span id="cw-{i}-{wi}" class="cap-word">{html.escape(w["word"])}</span>'
            )
        caption_html_parts.append(
            f'      <div id="cap-{i}" class="clip caption-wrap" data-track-kind="captions" '
            f'data-start="{ph["start"]}" data-duration="{ph["duration"]}" data-track-index="4">'
            f'<span class="caption-box">{" ".join(word_spans)}</span></div>'
        )
    captions_html = "\n".join(caption_html_parts)

    # Build SVG dust motes HTML
    dust_circles = "\n".join(
        f'          <circle id="{m["id"]}" cx="{m["x"]}" cy="{m["y"]}" r="{m["r"]}" fill="#ffe194" opacity="{m["op"]}"/>'
        for m in motes
    )

    payload_json = json.dumps(
        {
            "totalDuration": total_duration,
            "sceneBlocks": scene_blocks,
            "callouts": callouts_meta,
            "phrases": [
                {
                    "id": i,
                    "start": p["start"],
                    "duration": p["duration"],
                    "words": [
                        {"id": f"cw-{i}-{wi}", "start": w["start"], "end": w["end"]}
                        for wi, w in enumerate(p["words"])
                    ],
                }
                for i, p in enumerate(phrases)
            ],
            "motes": motes,
        },
        separators=(",", ":"),
    )

    document = f"""<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1280, height=720" />
    <title>Why God Never Needed a Plan B — Reformed Theology Animation</title>
    <script src="assets/gsap.min.js"></script>
    <script src="assets/scenes.js"></script>
    <style>
      :root {{
        --ground: #050406;
        --obsidian: #080608;
        --ivory: #f6eedc;
        --gold: #e4b75b;
        --gold-bright: #ffe194;
        --gold-dim: rgba(228, 183, 91, 0.32);
        --font-display: "Playfair Display", "EB Garamond", Georgia, serif;
        --font-caption: "EB Garamond", Georgia, serif;
        --font-ui: "Inter", "Segoe UI", sans-serif;
      }}
      * {{
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }}
      html,
      body {{
        width: 1280px;
        height: 720px;
        overflow: hidden;
        background: var(--ground);
        color: var(--ivory);
        font-family: var(--font-display);
      }}
      #root {{
        position: relative;
        width: 1280px;
        height: 720px;
        overflow: hidden;
        background: var(--ground);
      }}
      .clip {{
        position: absolute;
        inset: 0;
      }}
      /* Scene layers */
      .scene-slot {{
        width: 1280px;
        height: 720px;
        overflow: hidden;
        z-index: 1;
        will-change: transform, opacity;
      }}
      .scene-slot svg {{
        display: block;
        width: 1280px;
        height: 720px;
        transform-origin: center center;
      }}
      /* Atmospheric Dust Overlay */
      #dust-layer {{
        z-index: 4;
        pointer-events: none;
      }}
      /* Baroque Vignette & Cinema Frame */
      #cinema-frame {{
        z-index: 6;
        pointer-events: none;
        background: radial-gradient(
          ellipse at center,
          rgba(5, 4, 6, 0) 44%,
          rgba(5, 4, 6, 0.56) 82%,
          rgba(5, 4, 6, 0.90) 100%
        );
      }}
      .letterbox-top,
      .letterbox-bottom {{
        position: absolute;
        left: 0;
        right: 0;
        height: 44px;
        background: #050406;
        z-index: 8;
      }}
      .letterbox-top {{
        top: 0;
        border-bottom: 1px solid rgba(228, 183, 91, 0.24);
      }}
      .letterbox-bottom {{
        bottom: 0;
        border-top: 1px solid rgba(228, 183, 91, 0.24);
      }}
      /* Subtle timeline progress hairline along top bar */
      #progress-track {{
        position: absolute;
        top: 43px;
        left: 0;
        width: 1280px;
        height: 2px;
        z-index: 9;
        background: rgba(228, 183, 91, 0.12);
      }}
      #progress-fill {{
        display: block;
        width: 1280px;
        height: 2px;
        background: linear-gradient(90deg, #a67428 0%, #ffe194 100%);
        transform-origin: left center;
        transform: scaleX(0);
      }}
      /* Top-left Chapter Badge */
      .chapter-badge {{
        inset: auto;
        top: 12px;
        left: 36px;
        height: 22px;
        z-index: 10;
        display: flex;
        align-items: center;
        gap: 10px;
        font-family: var(--font-ui);
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.22em;
        color: #e6c47a;
        text-transform: uppercase;
      }}
      .chapter-dot {{
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--gold);
        display: inline-block;
      }}
      #series-tag {{
        position: absolute;
        top: 12px;
        right: 36px;
        height: 22px;
        z-index: 10;
        display: flex;
        align-items: center;
        font-family: var(--font-ui);
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.24em;
        color: rgba(246, 238, 220, 0.58);
        text-transform: uppercase;
      }}
      /* Editorial Title & Scripture Callout Plate */
      .callout-card {{
        inset: auto;
        top: 78px;
        left: 140px;
        width: 1000px;
        z-index: 11;
        display: flex;
        flex-direction: column;
        align-items: center;
        text-align: center;
        pointer-events: none;
        opacity: 0;
      }}
      .callout-card.hero-card {{
        top: 185px;
      }}
      .callout-ref {{
        display: inline-block;
        font-family: var(--font-ui);
        font-size: 13px;
        font-weight: 600;
        letter-spacing: 0.28em;
        text-transform: uppercase;
        color: #f3cc7a;
        background: rgba(8, 6, 8, 0.78);
        border: 1px solid rgba(228, 183, 91, 0.42);
        padding: 6px 18px;
        border-radius: 2px;
        margin-bottom: 12px;
      }}
      .callout-title {{
        display: block;
        font-family: var(--font-display);
        font-size: 46px;
        font-weight: 700;
        letter-spacing: 0.14em;
        color: #fcf5e6;
        text-shadow: 0 4px 24px rgba(0, 0, 0, 0.92), 0 1px 2px rgba(0, 0, 0, 0.95);
        line-height: 1.15;
      }}
      .hero-card .callout-title {{
        font-size: 68px;
        letter-spacing: 0.18em;
        color: #ffedc2;
      }}
      .callout-rule {{
        display: block;
        width: 150px;
        height: 2px;
        margin-top: 14px;
        background: linear-gradient(90deg, rgba(228, 183, 91, 0), #f0c56c, rgba(228, 183, 91, 0));
      }}
      /* Whisper-Synced Captions */
      .caption-wrap {{
        inset: auto;
        left: 110px;
        right: 110px;
        bottom: 64px;
        z-index: 12;
        display: flex;
        justify-content: center;
        align-items: flex-end;
        pointer-events: none;
        opacity: 0;
      }}
      .caption-box {{
        display: inline-block;
        max-width: 1020px;
        padding: 13px 28px;
        background: rgba(7, 5, 7, 0.84);
        border: 1px solid rgba(228, 183, 91, 0.30);
        border-radius: 4px;
        text-align: center;
        font-family: var(--font-caption);
        font-size: 33px;
        font-weight: 500;
        line-height: 1.32;
        letter-spacing: 0.015em;
        color: rgba(246, 238, 220, 0.92);
        text-shadow: 0 2px 8px rgba(0, 0, 0, 0.95);
      }}
      .cap-word {{
        display: inline-block;
        margin: 0 4px;
        color: rgba(246, 238, 220, 0.84);
      }}
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="main"
      data-start="0"
      data-duration="{total_duration}"
      data-width="1280"
      data-height="720"
      data-fps="24"
    >
      <!-- Audio Tracks -->
      <audio
        id="voiceover"
        src="assets/narration.mp3"
        data-start="0"
        data-duration="{total_duration}"
        data-volume="1.0"
        data-has-audio="true"
      ></audio>
      <audio
        id="ambient-bed"
        src="assets/ambient.mp3"
        data-start="0"
        data-duration="{total_duration}"
        data-volume="0.22"
        data-fade-in="2.0"
        data-fade-out="3.5"
        data-has-audio="true"
      ></audio>

      <!-- Animated Baroque SVG Scenes -->
{scenes_html}

      <!-- Deterministic Floating Golden Dust Motes -->
      <div id="dust-layer" class="clip" data-start="0" data-duration="{total_duration}" data-track-index="1">
        <svg viewBox="0 0 1280 720" width="1280" height="720" xmlns="http://www.w3.org/2000/svg">
{dust_circles}
        </svg>
      </div>

      <!-- Cinematic Vignette & Letterbox Frame -->
      <div id="cinema-frame" class="clip" data-start="0" data-duration="{total_duration}" data-track-index="1">
        <span class="letterbox-top"></span>
        <span class="letterbox-bottom"></span>
        <span id="progress-track"><span id="progress-fill"></span></span>
        <span id="series-tag">REFORMED SCRIPTURE STUDIES</span>
      </div>

      <!-- Chapter Badges -->
{chapters_html}

      <!-- Editorial Scripture & Title Callouts -->
{callouts_html}

      <!-- Whisper-Synchronized Captions -->
{captions_html}
    </div>

    <script>
      (function () {{
        const DATA = {payload_json};
        const total = DATA.totalDuration;

        // 1. Hydrate each scene container with its bespoke Baroque SVG (namespaced IDs per block)
        DATA.sceneBlocks.forEach((blk) => {{
          const host = document.getElementById("scene-block-" + blk.index);
          if (!host) return;
          const rawSvg = window.BAROQUE_SCENES[blk.sceneKey] || window.BAROQUE_SCENES["scene-bible"];
          // Namespace SVG IDs so multiple instances of the same scene never clash
          const prefix = "b" + blk.index + "_";
          const namespaced = rawSvg
            .replace(/id="([^"]+)"/g, 'id="' + prefix + '$1"')
            .replace(/url\\(#([^)]+)\\)/g, "url(#" + prefix + "$1)");
          host.innerHTML = namespaced;
        }});

        // 2. Build one deterministic paused master GSAP timeline
        const tl = gsap.timeline({{ paused: true }});

        // Subtle continuous progress bar
        tl.fromTo(
          "#progress-fill",
          {{ scaleX: 0 }},
          {{ scaleX: 1, duration: total, ease: "none" }},
          0
        );

        // 3. Animate each scene block: smooth crossfade + per-beat camera motion + bespoke SVG element animations
        const MOTION_PRESETS = {{
          "zoom-in-center":  {{ from: {{ scale: 1.02, x: 0, y: 0 }},     to: {{ scale: 1.10, x: 0, y: -8 }} }},
          "zoom-in-soft":    {{ from: {{ scale: 1.03, x: -8, y: 4 }},    to: {{ scale: 1.09, x: 8, y: -4 }} }},
          "zoom-in-top":     {{ from: {{ scale: 1.04, x: 0, y: 12 }},    to: {{ scale: 1.12, x: 0, y: -16 }} }},
          "zoom-out-slow":   {{ from: {{ scale: 1.12, x: 0, y: -6 }},    to: {{ scale: 1.02, x: 0, y: 4 }} }},
          "pan-right-slow":  {{ from: {{ scale: 1.09, x: -24, y: 0 }},   to: {{ scale: 1.10, x: 24, y: -4 }} }},
          "pan-left-slow":   {{ from: {{ scale: 1.09, x: 24, y: -4 }},   to: {{ scale: 1.10, x: -24, y: 4 }} }},
        }};

        DATA.sceneBlocks.forEach((blk, idx) => {{
          const hostSel = "#scene-block-" + blk.index;
          const svgSel = hostSel + " svg";
          const p = "#b" + blk.index + "_";
          const bStart = blk.start;
          const bDur = blk.duration;

          // Crossfade in/out
          if (idx === 0) {{
            tl.fromTo(hostSel, {{ opacity: 0 }}, {{ opacity: 1, duration: 0.9, ease: "power2.out" }}, 0);
          }} else {{
            tl.fromTo(hostSel, {{ opacity: 0 }}, {{ opacity: 1, duration: 0.85, ease: "power1.inOut" }}, bStart);
          }}
          if (idx < DATA.sceneBlocks.length - 1) {{
            tl.to(hostSel, {{ opacity: 0, duration: 0.85, ease: "power1.inOut" }}, blk.end);
          }} else {{
            tl.to(hostSel, {{ opacity: 0, duration: 1.6, ease: "power2.in" }}, Math.max(0, total - 1.6));
          }}

          // Continuous gentle Ken Burns camera drift across the scene block
          const firstMotion = MOTION_PRESETS[blk.beats[0].motion] || MOTION_PRESETS["zoom-in-center"];
          tl.fromTo(
            svgSel,
            firstMotion.from,
            {{
              scale: firstMotion.to.scale,
              x: firstMotion.to.x,
              y: firstMotion.to.y,
              duration: bDur,
              ease: "none",
            }},
            bStart
          );

          // Scene-specific living animations (100% deterministic)
          const cycles = Math.max(1, Math.round(bDur / 6));
          if (blk.sceneKey === "scene-bible") {{
            tl.to(p + "s1-astrolabe-outer", {{ rotation: 38 * (bDur / 15), transformOrigin: "50% 50%", duration: bDur, ease: "none" }}, bStart);
            tl.to(p + "s1-astrolabe-inner", {{ rotation: -58 * (bDur / 15), transformOrigin: "50% 50%", duration: bDur, ease: "none" }}, bStart);
            tl.fromTo(p + "s1-rays", {{ x: -24, opacity: 0.78 }}, {{ x: 24, opacity: 1, duration: bDur, ease: "sine.inOut" }}, bStart);
            for (let c = 0; c < cycles * 2; c++) {{
              const t0 = bStart + c * 2.8;
              if (t0 >= blk.renderEnd) break;
              tl.to(p + "s1-lantern-flame", {{ scaleY: 1.14, scaleX: 0.94, transformOrigin: "50% 85%", duration: 1.4, ease: "sine.inOut" }}, t0);
              tl.to(p + "s1-lantern-flame", {{ scaleY: 0.92, scaleX: 1.05, transformOrigin: "50% 85%", duration: 1.4, ease: "sine.inOut" }}, t0 + 1.4);
              tl.to(p + "s1-lantern-halo", {{ scale: 1.08, opacity: 0.95, transformOrigin: "50% 50%", duration: 1.4, ease: "sine.inOut" }}, t0);
              tl.to(p + "s1-lantern-halo", {{ scale: 0.94, opacity: 0.72, transformOrigin: "50% 50%", duration: 1.4, ease: "sine.inOut" }}, t0 + 1.4);
            }}
          }} else if (blk.sceneKey === "scene-eden") {{
            tl.fromTo(p + "s2-mist", {{ x: -55 }}, {{ x: 55, duration: bDur, ease: "none" }}, bStart);
            tl.fromTo(p + "s2-beam-group", {{ opacity: 0.65, scaleX: 0.92, transformOrigin: "640px 0px" }}, {{ opacity: 1, scaleX: 1.08, duration: bDur, ease: "sine.inOut" }}, bStart);
            tl.fromTo(p + "s2-sprout", {{ scale: 0.68, y: 12, transformOrigin: "0px 12px" }}, {{ scale: 1.12, y: 0, duration: Math.min(bDur, 14), ease: "power2.out" }}, bStart);
            tl.fromTo(p + "s2-trees-left", {{ x: -8 }}, {{ x: 8, duration: bDur, ease: "sine.inOut" }}, bStart);
            tl.fromTo(p + "s2-trees-right", {{ x: 8 }}, {{ x: -8, duration: bDur, ease: "sine.inOut" }}, bStart);
          }} else if (blk.sceneKey === "scene-prison") {{
            tl.fromTo(p + "s3-beams", {{ x: -18, opacity: 0.76 }}, {{ x: 26, opacity: 1, duration: bDur, ease: "sine.inOut" }}, bStart);
            tl.fromTo(p + "s3-floor-light", {{ x: -16, opacity: 0.22 }}, {{ x: 24, opacity: 0.36, duration: bDur, ease: "sine.inOut" }}, bStart);
            for (let c = 0; c < cycles; c++) {{
              const t0 = bStart + c * 5.6;
              if (t0 >= blk.renderEnd) break;
              tl.to(p + "s3-chain", {{ rotation: 2.8, transformOrigin: "0px 0px", duration: 2.8, ease: "sine.inOut" }}, t0);
              tl.to(p + "s3-chain", {{ rotation: -2.2, transformOrigin: "0px 0px", duration: 2.8, ease: "sine.inOut" }}, t0 + 2.8);
            }}
          }} else if (blk.sceneKey === "scene-egypt") {{
            tl.fromTo(p + "s4-clouds", {{ x: -35 }}, {{ x: 45, duration: bDur, ease: "none" }}, bStart);
            tl.fromTo(p + "s4-gold-thread", {{ opacity: 0.25, y: 12 }}, {{ opacity: 0.85, y: -12, duration: bDur, ease: "sine.inOut" }}, bStart);
            for (let c = 0; c < cycles + 1; c++) {{
              const t0 = bStart + c * 4.4;
              if (t0 >= blk.renderEnd) break;
              tl.to(p + "s4-wheat-front", {{ x: 10, rotation: 1.4, transformOrigin: "640px 720px", duration: 2.2, ease: "sine.inOut" }}, t0);
              tl.to(p + "s4-wheat-front", {{ x: -8, rotation: -1.1, transformOrigin: "640px 720px", duration: 2.2, ease: "sine.inOut" }}, t0 + 2.2);
              tl.to(p + "s4-wheat-back", {{ x: -7, duration: 2.2, ease: "sine.inOut" }}, t0);
              tl.to(p + "s4-wheat-back", {{ x: 7, duration: 2.2, ease: "sine.inOut" }}, t0 + 2.2);
              tl.to(p + "s4-nile-shimmer", {{ opacity: 0.65, x: 12, duration: 2.2, ease: "sine.inOut" }}, t0);
              tl.to(p + "s4-nile-shimmer", {{ opacity: 0.30, x: -12, duration: 2.2, ease: "sine.inOut" }}, t0 + 2.2);
            }}
          }} else if (blk.sceneKey === "scene-bones") {{
            tl.fromTo(p + "s5-mist-1", {{ x: -75 }}, {{ x: 75, duration: bDur, ease: "none" }}, bStart);
            tl.fromTo(p + "s5-wind", {{ opacity: 0.12, x: -60, y: 35 }}, {{ opacity: 0.82, x: 55, y: -35, duration: bDur, ease: "sine.inOut" }}, bStart);
            for (let c = 0; c < cycles * 2; c++) {{
              const t0 = bStart + c * 3.0;
              if (t0 >= blk.renderEnd) break;
              tl.to(p + "s5-prophet-cloak", {{ scaleX: 1.15, rotation: 3, transformOrigin: "-8px -30px", duration: 1.5, ease: "sine.inOut" }}, t0);
              tl.to(p + "s5-prophet-cloak", {{ scaleX: 0.92, rotation: -1.5, transformOrigin: "-8px -30px", duration: 1.5, ease: "sine.inOut" }}, t0 + 1.5);
            }}
          }} else if (blk.sceneKey === "scene-sanctuary") {{
            tl.fromTo(p + "s6-rays", {{ opacity: 0.68, scaleX: 0.95, transformOrigin: "640px 80px" }}, {{ opacity: 1, scaleX: 1.08, duration: bDur, ease: "sine.inOut" }}, bStart);
          }} else if (blk.sceneKey === "scene-cross") {{
            tl.fromTo(p + "s7-clouds", {{ x: -42 }}, {{ x: 48, duration: bDur, ease: "none" }}, bStart);
            tl.fromTo(p + "s7-cross-halo", {{ scale: 0.92, opacity: 0.72, transformOrigin: "640px 310px" }}, {{ scale: 1.12, opacity: 1, duration: bDur, ease: "sine.inOut" }}, bStart);
          }} else if (blk.sceneKey === "scene-dawn") {{
            tl.fromTo(p + "s8-stone", {{ x: -75, rotation: -38, transformOrigin: "50% 50%" }}, {{ x: 25, rotation: 18, duration: Math.min(bDur, 16), ease: "power1.out" }}, bStart);
            tl.fromTo(p + "s8-sun-core", {{ scale: 0.78, opacity: 0.75, transformOrigin: "50% 50%" }}, {{ scale: 1.18, opacity: 1, duration: bDur, ease: "sine.out" }}, bStart);
            tl.fromTo(p + "s8-sun-rays", {{ rotation: -10, opacity: 0.65, transformOrigin: "50% 100%" }}, {{ rotation: 14, opacity: 1, duration: bDur, ease: "none" }}, bStart);
            tl.fromTo(p + "s8-clouds-l", {{ x: 20 }}, {{ x: -55, duration: bDur, ease: "none" }}, bStart);
            tl.fromTo(p + "s8-clouds-r", {{ x: -20 }}, {{ x: 55, duration: bDur, ease: "none" }}, bStart);
          }}
        }});

        // 4. Deterministic golden dust motes rising across the entire film
        DATA.motes.forEach((m) => {{
          const sel = "#" + m.id;
          let t = -m.delay;
          while (t < total) {{
            const segStart = Math.max(0, t);
            const segDur = m.period;
            tl.fromTo(
              sel,
              {{ x: 0, y: 0, opacity: 0 }},
              {{ x: m.dx * 0.5, y: m.dy * 0.5, opacity: m.op, duration: segDur * 0.5, ease: "sine.inOut" }},
              segStart
            );
            tl.to(
              sel,
              {{ x: m.dx, y: m.dy, opacity: 0, duration: segDur * 0.5, ease: "sine.inOut" }},
              segStart + segDur * 0.5
            );
            t += m.period;
          }}
        }});

        // 5. Editorial Title & Scripture Callout Plates
        DATA.callouts.forEach((c) => {{
          const sel = "#" + c.id;
          const fadeOutAt = Math.max(c.start + 0.6, c.start + c.duration - 0.55);
          tl.fromTo(
            sel,
            {{ opacity: 0, y: 18 }},
            {{ opacity: 1, y: 0, duration: 0.55, ease: "power2.out" }},
            c.start
          );
          tl.to(
            sel,
            {{ opacity: 0, y: -10, duration: 0.5, ease: "power2.in" }},
            fadeOutAt
          );
        }});

        // 6. Whisper-Synchronized Captions with Active-Word Gold Highlight
        DATA.phrases.forEach((ph) => {{
          const sel = "#cap-" + ph.id;
          const fadeOutAt = Math.max(ph.start + 0.15, ph.start + ph.duration - 0.16);
          tl.fromTo(
            sel,
            {{ opacity: 0, y: 10 }},
            {{ opacity: 1, y: 0, duration: 0.18, ease: "power2.out" }},
            ph.start
          );
          tl.to(
            sel,
            {{ opacity: 0, y: -4, duration: 0.15, ease: "power1.in" }},
            fadeOutAt
          );
          ph.words.forEach((w) => {{
            const wSel = "#" + w.id;
            tl.to(
              wSel,
              {{ color: "#ffe194", scale: 1.05, duration: 0.08, ease: "power1.out" }},
              w.start
            );
            tl.to(
              wSel,
              {{ color: "rgba(246, 238, 220, 0.94)", scale: 1.0, duration: 0.14, ease: "power1.out" }},
              Math.max(w.start + 0.08, w.end)
            );
          }});
        }});

        window.__timelines = window.__timelines || {{}};
        window.__timelines["main"] = tl;
        tl.seek(0);
      }})();
    </script>
  </body>
</html>
"""
    OUT_HTML.write_text(document, encoding="utf-8")
    print(
        f"Built {OUT_HTML} ({total_duration:.2f}s, {len(scene_blocks)} scene blocks, "
        f"{len(callouts_meta)} callouts, {len(phrases)} Whisper caption phrases)"
    )


if __name__ == "__main__":
    main()
