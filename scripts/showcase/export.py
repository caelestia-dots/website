#!/usr/bin/env python3
"""Export the recorded showcase clips for the website, at each frame rate the carousel offers."""

import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RECORDINGS = Path.home() / "Videos/Recordings/showcases/raw"
OUT = Path(__file__).parents[2] / "public/showcase"
FRAME_RATES = (60, 120)

# The clips loop, so each can start wherever its panel is open. That frame is also its poster.
STARTS = {"dashboard": 1.4, "wallpaper": 3, "sidebar": 4.2, "nexus": 1.3, "bar": 1.4, "lock": 1.6}


def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def export(clip, fps):
    start = STARTS[clip]
    source = RECORDINGS / f"{clip}.mp4"
    filters = (
        f"fps={fps},scale=1920:1080:flags=lanczos,split[a][b];"
        f"[a]trim=start={start},setpts=PTS-STARTPTS[rest];"
        f"[b]trim=end={start},setpts=PTS-STARTPTS[opening];"
        f"[rest][opening]concat"
    )
    ffmpeg("-threads", 6, "-i", source, "-filter_complex", filters, "-an", "-c:v", "libx264", "-crf", 23,
           "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT / f"{clip}-{fps}.mp4")
    if fps == FRAME_RATES[0]:
        ffmpeg("-i", OUT / f"{clip}-{fps}.mp4", "-frames:v", 1, "-quality", 85, OUT / f"{clip}.webp")


def main():
    with ThreadPoolExecutor(3) as pool:
        for job in [pool.submit(export, clip, fps) for clip in STARTS for fps in FRAME_RATES]:
            job.result()


if __name__ == "__main__":
    main()
