#!/usr/bin/env python3
"""Take the module screenshots in the shell's current mode, light or dark."""

import argparse
import json
import signal
import subprocess
import sys
import time
from contextlib import contextmanager
from pathlib import Path

from showcase import (
    BESIDE_LOCK, MONITOR_CONFIG, OUT as CLIPS, SCALE, Input, dispatch, hidden_tray, monitor, music,
    nexus_window, preflight, run, shell, stage, wait_for_lock,
)

RAW = CLIPS.parent / "modules"
OUT = Path(__file__).resolve().parents[2] / "public/images/modules"
CARD_HEIGHT = 369
SETTLE = 1.5
PARKED = (200, 700)
GIF_IN_FRAME = 0.7
VOLUME_ICON = (30, 912)
TOP_GROUP = (1857, 97)
NOTIFICATIONS = [
    ("Calendar", "Lunch with Sam", "Tomorrow at 12:30 pm"),
    ("Mail", "Your parcel is on its way", "It should arrive on Tuesday."),
    ("Mail", "Weekly digest", "Five new posts from the blogs you follow."),
    ("Music", "Download complete", "12 songs are ready to play offline."),
    ("Caelestia", "Welcome to Caelestia", "Notifications stack up by app. Expand a group to read everything in full."),
    ("Caelestia", "Screenshot saved", "Copied to the clipboard and saved to your Pictures folder, ready to share."),
]


@contextmanager
def drawers(*names):
    try:
        for name in names:
            shell("drawers", "toggle", name)
        time.sleep(SETTLE)
        yield
    finally:
        for name in names:
            if shell("drawers", "isOpen", name) == "1":
                shell("drawers", "toggle", name)


@contextmanager
def nexus_open():
    """Yields the window's x, y, width and height on the monitor."""
    try:
        shell("nexus", "open")
        time.sleep(SETTLE)
        window, mon = nexus_window(), monitor()
        yield window["at"][0] - mon["x"], window["at"][1] - mon["y"], *window["size"]
    finally:
        if window := nexus_window():
            dispatch(f'window.close({{ window = "address:{window["address"]}" }})')


@contextmanager
def nexus(_):
    with nexus_open() as (x, y, width, _):
        yield x, y, width


@contextmanager
def launcher(_):
    with drawers("launcher"):
        yield 435, None, 1100


@contextmanager
def utilities(_):
    with drawers("utilities"):
        yield 1120, None, 800


@contextmanager
def dashboard(_):
    with drawers("dashboard"):
        time.sleep(GIF_IN_FRAME)
        yield 170, 0, 1630


@contextmanager
def lock(inputs):
    inputs.place(*BESIDE_LOCK)
    try:
        shell("lock", "lock")
        wait_for_lock(True)
        time.sleep(2)
        yield 60, 115, 1800
    finally:
        shell("lock", "unlock")
        wait_for_lock(False)


@contextmanager
def session(_):
    with drawers("session", "osd"):
        yield 860, 260, 1060


@contextmanager
def sidebar(inputs):
    for app, title, body in NOTIFICATIONS:
        run("notify-send", "-a", app, title, body)
        time.sleep(0.4)
    try:
        with drawers("sidebar"):
            inputs.glide(TOP_GROUP, 0.4)
            inputs.click()
            inputs.glide(PARKED, 0.4)
            time.sleep(SETTLE)
            yield 860, 0, 1060
    finally:
        shell("notifs", "clear")


@contextmanager
def taskbar(inputs):
    inputs.glide(VOLUME_ICON, 0.4)
    time.sleep(SETTLE)
    yield 0, None, 1490


@contextmanager
def background(_):
    set_desktop_clock({"enabled": True, "position": "bottom-right", "scale": 1.5})
    try:
        time.sleep(SETTLE)
        yield 60, None, 1860
    finally:
        set_desktop_clock({"enabled": False})


def set_desktop_clock(clock):
    """Goes inside hidden_tray, which restores the config."""
    config = json.loads(MONITOR_CONFIG.read_text())
    config.setdefault("background", {})["desktopClock"] = clock
    MONITOR_CONFIG.write_text(json.dumps(config, indent=4))


def drag(inputs, start, end):
    inputs.glide(start, 0.2)
    with inputs.held():
        time.sleep(0.05)
        inputs.glide(end, 0.3)
    time.sleep(0.2)


@contextmanager
def screenshot(inputs):
    with nexus_open() as (x, y, width, height):
        def at(across, down):
            return x + width * across, y + height * down

        overlay = subprocess.Popen(["caelestia", "screenshot", "region", "-e", "-q"],
                                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            time.sleep(SETTLE)
            drag(inputs, at(-0.06, 0.03), at(1.06, 0.69))
            inputs.press("r")
            drag(inputs, at(0.45, 0.11), at(0.905, 0.565))
            inputs.press("a")
            drag(inputs, at(0.945, 0.61), at(0.84, 0.44))
            inputs.press("n")
            for button in (0.525, 0.84):
                inputs.glide(at(button, 0.61), 0.2)
                inputs.click()
            inputs.press("t")
            inputs.glide(at(0.9, 0.615), 0.2)
            inputs.click()
            inputs.type("wallpaper")
            time.sleep(SETTLE)
            yield 130, 0, 1700
        finally:
            overlay.terminate()
            overlay.wait()


# Each scene yields where to crop: left, top (None to sit on the bottom edge) and width.
SCENES = {
    "nexus": (nexus, 720),
    "launcher": (launcher, 600),
    "utilities": (utilities, 500),
    "dashboard": (dashboard, 1047),
    "lock": (lock, 783),
    "screenshot": (screenshot, 880),
    "session": (session, 700),
    "sidebar": (sidebar, 700),
    "taskbar": (taskbar, 512),
    "background": (background, 783),
}


def capture(name, mode, inputs):
    scene, card_width = SCENES[name]
    raw = RAW / f"{name}-{mode}.png"
    final = OUT / f"{name}-{mode}.webp"
    inputs.place(*PARKED)
    inputs.nudge()
    with scene(inputs) as (x, y, width):
        run("caelestia", "screenshot", "screen", "-q", "-s", str(raw))
    height = width * CARD_HEIGHT / card_width
    if y is None:
        y = 1080 - height
    crop = ":".join(str(round(side * SCALE)) for side in (width, height, x, y))
    run("ffmpeg", "-v", "error", "-y", "-i", str(raw), "-vf", f"crop={crop}", "-quality", "90", str(final))
    print(final)
    time.sleep(1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("modules", nargs="*", metavar="module", help=f"redo only these: {', '.join(SCENES)}")
    parser.add_argument("--seek", type=float, help="track position in seconds")
    args = parser.parse_args()
    if unknown := set(args.modules) - set(SCENES):
        parser.error(f"unknown module: {', '.join(unknown)}")
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(1))
    preflight()
    RAW.mkdir(parents=True, exist_ok=True)
    mode = json.loads(run("caelestia", "-j", "scheme", "get"))["mode"]
    with hidden_tray():
        # Panels would cut it off.
        set_desktop_clock({"enabled": False})
        with stage(), music(args.seek):
            inputs = Input()
            for name in args.modules or SCENES:
                capture(name, mode, inputs)


if __name__ == "__main__":
    main()
