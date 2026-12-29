#!/usr/bin/env python3
"""Take the module screenshots in each scheme given, named by its mode, light or dark."""

import argparse
import json
import signal
import subprocess
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from pathlib import Path

from showcase import (
    BESIDE_LOCK, MONITOR_CONFIG, OUT as CLIPS, SCALE, Input, active_player, apply_theme, dispatch, hidden_tray, monitor,
    music, nexus_window, parse_scheme, preflight, run, seek_to, shell, stage, themed, wait_for_lock,
)
from staging import staged_shell

RAW = CLIPS.parent / "modules"
OUT = Path(__file__).resolve().parents[2] / "public/images/modules"
CARD_HEIGHT = 369
SETTLE = 0.8
THEME_SETTLE = 2
TRACK_POINT = 0.6
PARKED = (200, 700)
VOLUME_ICON = (30, 912)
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
        # Hyprland keeps the colours of the user's own scheme.
        address = f"address:{window['address']}"
        for prop, value in (("border_size", 0), ("no_shadow", 1)):
            dispatch(f'window.set_prop({{ prop = "{prop}", value = "{value}", window = "{address}" }})')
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
        yield 170, 0, 1630


@contextmanager
def lock(inputs):
    inputs.place(*BESIDE_LOCK)
    try:
        shell("lock", "lock")
        wait_for_lock(True)
        time.sleep(1)
        yield 60, 115, 1800
    finally:
        shell("lock", "unlock")
        wait_for_lock(False)


@contextmanager
def session(_):
    with drawers("session", "osd"):
        yield 860, 260, 1060


@contextmanager
def sidebar(_):
    for app, title, body in NOTIFICATIONS:
        run("notify-send", "-a", app, "-h", "boolean:x-showcase:true", title, body)
        time.sleep(0.4)
    try:
        with drawers("sidebar"):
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


def scheme_folder(root, scheme):
    """The website reads the default scheme's images straight from the root."""
    folder = root if scheme == "caelestia" else root / scheme
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def track_point():
    return TRACK_POINT * float(active_player("length"))


def cue_track(title):
    if active_player("trackTitle") != title:
        raise RuntimeError(f"The track changed; play {title} again")
    seek_to(track_point())


def capture(name, scheme, inputs):
    """Returns the crop still to be made."""
    scene, card_width = SCENES[name]
    folder, _, mode = scheme
    raw = scheme_folder(RAW, folder) / f"{name}-{mode}.png"
    final = scheme_folder(OUT, folder) / f"{name}-{mode}.webp"
    inputs.place(*PARKED)
    inputs.nudge()
    with scene(inputs) as (left, top, width):
        run("caelestia", "screenshot", "screen", "-q", "-s", str(raw))
    height = width * CARD_HEIGHT / card_width
    if top is None:
        top = 1080 - height
    crop = ":".join(str(round(side * SCALE)) for side in (width, height, left, top))
    return lambda: run("ffmpeg", "-v", "error", "-y", "-i", str(raw), "-vf", f"crop={crop}", "-quality", "90",
                       str(final))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("schemes", nargs="+", type=parse_scheme, metavar="scheme",
                        help="name/flavour/mode, such as catppuccin/mocha/dark")
    parser.add_argument("--only", nargs="+", choices=SCENES, default=SCENES, help="redo only these modules")
    args = parser.parse_args()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(1))
    preflight()
    title = active_player("trackTitle")
    cue_track(title)
    with ThreadPoolExecutor(2) as pool, staged_shell() as launch, hidden_tray(), themed(args.schemes[0]):
        # Panels would cut it off.
        set_desktop_clock({"enabled": False})
        with stage(launch), music(track_point()):
            inputs = Input()
            crops = []
            for scheme in args.schemes:
                apply_theme(scheme)
                time.sleep(THEME_SETTLE)
                for name in args.only:
                    cue_track(title)
                    crops.append(pool.submit(capture(name, scheme, inputs)))
                print("/".join(scheme), flush=True)
    for crop in crops:
        crop.result()


if __name__ == "__main__":
    main()
