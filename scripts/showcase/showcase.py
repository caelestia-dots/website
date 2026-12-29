#!/usr/bin/env python3
"""Record showcase clips of the shell. --check only runs the preflight."""

import argparse
import json
import math
import os
import random
import re
import shutil
import signal
import socket
import struct
import subprocess
import sys
import time
from contextlib import contextmanager, nullcontext
from pathlib import Path

MONITOR = "DP-1"
WORKSPACE = 11
MODE = (2560, 1440)
SCALE = 4 / 3
OUT = Path.home() / "Videos/Recordings/showcases/raw"

REST = (985, 620)
BESIDE_LOCK = (1800, 560)
CROSSFADE = 0.3
STARTUP_TOASTS = 6
LONGEST_CLIP = 17
TOP_EDGE = (985, 4)
# The panel resizes per tab, so each target is where that tab sits when reached.
TAB_PATH = {
    "media": (880, 48),
    "performance": (1110, 48),
    "weather": (1310, 48),
    "dashboard": (670, 48),
}

HYPR_SOCKET = (
    f"{os.environ['XDG_RUNTIME_DIR']}/hypr/{os.environ['HYPRLAND_INSTANCE_SIGNATURE']}/.socket.sock"
)


CONFIG = Path(os.environ.get("XDG_CONFIG_HOME", Path.home() / ".config")) / "caelestia"
MONITOR_CONFIG = CONFIG / "monitors" / MONITOR / "shell.json"
THEME_CONFIG = CONFIG / "config.json"
THEME_TARGETS = (
    "terminal", "hypr", "discord", "spicetify", "pandora", "fuzzel", "btop", "nvtop", "htop", "gtk", "qt", "warp",
    "chromium", "zed", "cava",
)
WALLPAPER = Path.home() / "Pictures/Wallpapers/landscapes/pink-clouds.jpg"
STATE = Path(os.environ.get("XDG_STATE_HOME", Path.home() / ".local/state")) / "caelestia"
SCHEME_STATE = STATE / "scheme.json"
WALLPAPER_STATE = STATE / "wallpaper/path.txt"
# Which shell to talk to, as qs arguments.
INSTANCE = ["-c", "caelestia"]
MWAVE = Path(__file__).with_name("mwave.svg")
MWAVE_FILLS = {
    "#031719": "surfaceContainerLow",
    "#0A282A": "surfaceContainerHighest",
    "#062223": "surfaceContainerHigh",
    "#0E383A": "secondaryContainer",
    "#003737": "onPrimary",
    "#004F50": "primaryContainer",
    "#1D5A5B": "onPrimaryFixedVariant",
    "#80D4D5": "primary",
    "white": "inverseSurface",
}
MWAVE_LIGHT_WAVE = "#67A9AA"
LYRICS_CACHE = Path(os.environ.get("XDG_CACHE_HOME", Path.home() / ".cache")) / "caelestia/lyrics"
YDOTOOL_SOCKET = os.environ.get("YDOTOOL_SOCKET", f"{os.environ['XDG_RUNTIME_DIR']}/.ydotool_socket")
EV_SYN, EV_KEY, EV_REL, REL_X = 0, 1, 2, 0
KEYS = {
    "ctrl": 29, "shift": 42, "backspace": 14, "enter": 28, "up": 103, "down": 108, " ": 57, ".": 52,
    "a": 30, "c": 46, "e": 18, "i": 23, "l": 38, "n": 49, "p": 25, "r": 19, "s": 31, "t": 20, "w": 17,
}
LEFT_BUTTON = 272


def run(*cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout.strip()


def hypr(message):
    with socket.socket(socket.AF_UNIX) as s:
        s.connect(HYPR_SOCKET)
        s.sendall(message.encode())
        reply = b""
        while chunk := s.recv(8192):
            reply += chunk
    return reply.decode()


def query(what):
    return json.loads(hypr(f"j/{what}"))


def dispatch(call):
    reply = hypr(f"dispatch hl.dsp.{call}")
    if reply.strip() != "ok":
        raise RuntimeError(f"{call}: {reply}")


def shell(*args):
    return run("qs", *INSTANCE, "ipc", "call", *args)


def active_player(prop):
    return shell("mpris", "getActive", prop)


def seek_to(seconds):
    player = active_player("dbusName").removeprefix("org.mpris.MediaPlayer2.")
    run("playerctl", "-p", player, "position", str(seconds))


def clear_lyrics_cache():
    for file in LYRICS_CACHE.glob("*/*.lrc"):
        file.unlink()


@contextmanager
def restored(config):
    """A backup left by a killed run is put back first."""
    backup = config.with_name(f"{config.name}.showcase-backup")
    if backup.exists():
        backup.replace(config)
    shutil.copy2(config, backup)
    try:
        yield
    finally:
        backup.replace(config)


@contextmanager
def only_shell_themed():
    with restored(THEME_CONFIG):
        config = json.loads(THEME_CONFIG.read_text())
        config["theme"] = {"targets": dict.fromkeys(THEME_TARGETS, False)}
        THEME_CONFIG.write_text(json.dumps(config, indent=4))
        yield


@contextmanager
def hidden_tray():
    with restored(MONITOR_CONFIG):
        config = json.loads(MONITOR_CONFIG.read_text())
        bar = config.setdefault("bar", {})
        entries = bar.get("entries") or json.loads((CONFIG / "shell.json").read_text())["bar"]["entries"]
        bar["entries"] = [e | {"enabled": False} if e["id"] == "tray" else e for e in entries]
        MONITOR_CONFIG.write_text(json.dumps(config, indent=4))
        yield


def restart_shell():
    # The detached shell would hold captured pipes open, so discard output instead.
    subprocess.run(["caelestia", "shell", "restart", "-d"], check=True, timeout=30,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wait_for_shell()
    time.sleep(STARTUP_TOASTS)


def wait_for_shell():
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        try:
            if shell("drawers", "isOpen", "dashboard") == "0" and active_player("isPlaying") in ("true", "false"):
                return
        except subprocess.CalledProcessError:
            pass
        time.sleep(0.2)
    raise RuntimeError("The shell did not come back with an active player")


def monitor():
    return next((m for m in query("monitors") if m["name"] == MONITOR), None)


def preflight():
    mon = monitor()
    if not mon:
        sys.exit(f"{MONITOR} is not connected")
    if (mon["width"], mon["height"]) != MODE or not math.isclose(mon["scale"], SCALE, abs_tol=0.01):
        sys.exit(
            f"Set {MONITOR} to {MODE[0]}x{MODE[1]} at {SCALE:.2f} scale first "
            f"(now {mon['width']}x{mon['height']} at {mon['scale']:.2f})"
        )
    if any(w.get("id") == WORKSPACE and w["windows"] for w in query("workspaces")):
        sys.exit(f"Workspace {WORKSPACE} has windows on it; empty it first")
    if active_player("dbusName") == "No active player":
        sys.exit("No media player is active; queue a track first")
    if subprocess.run(["pgrep", "-f", "^gpu-screen-recorder"], capture_output=True).returncode == 0:
        sys.exit("A recording is already running; stop it first")
    run("ydotool", "click", "0x00")
    x, y = query("cursorpos").values()
    dispatch(f"cursor.move({{ x = {x:.2f}, y = {y:.2f} }})")
    print("Preflight OK. Track:", active_player("trackArtist"), "-", active_player("trackTitle"))


class Input:
    def __init__(self):
        mon = monitor()
        self.origin = mon["x"], mon["y"]
        self.device = socket.socket(socket.AF_UNIX, socket.SOCK_DGRAM)
        self.device.connect(YDOTOOL_SOCKET)
        self.direction = 1

    def place(self, x, y):
        dispatch(f"cursor.move({{ x = {self.origin[0] + x:.2f}, y = {self.origin[1] + y:.2f} }})")

    def send(self, *events):
        for event in (*events, (EV_SYN, 0, 0)):
            self.device.send(struct.pack("llHHi", 0, 0, *event))

    def press(self, *keys):
        for key in keys:
            self.send((EV_KEY, KEYS[key], 1))
        time.sleep(0.03)
        for key in reversed(keys):
            self.send((EV_KEY, KEYS[key], 0))

    def nudge(self):
        """Hyprland's cursor.move sends clients no motion event, so follow it with a real one."""
        self.send((EV_REL, REL_X, self.direction))
        self.direction *= -1

    def glide(self, target, duration):
        pos = query("cursorpos")
        x0, y0 = pos["x"] - self.origin[0], pos["y"] - self.origin[1]
        start = time.perf_counter()
        while (t := (time.perf_counter() - start) / duration) < 1:
            e = t * t * t * (t * (6 * t - 15) + 10)
            self.place(x0 + (target[0] - x0) * e, y0 + (target[1] - y0) * e)
            self.nudge()
            time.sleep(1 / 240)
        self.place(*target)
        self.nudge()

    def type(self, text):
        for key in text:
            self.press(key)
            time.sleep(random.uniform(0.04, 0.09))

    @contextmanager
    def held(self):
        self.send((EV_KEY, LEFT_BUTTON, 1))
        try:
            yield
        finally:
            self.send((EV_KEY, LEFT_BUTTON, 0))

    def click(self):
        with self.held():
            time.sleep(0.05)


@contextmanager
def stage(launch=restart_shell):
    cursor = query("cursorpos")
    focused = next(m for m in query("monitors") if m["focused"])
    before = monitor()
    special = before["specialWorkspace"]["name"].removeprefix("special:")
    try:
        dispatch(f'focus({{ monitor = "{MONITOR}" }})')
        if special:
            dispatch(f'workspace.toggle_special("{special}")')
        dispatch(f'focus({{ workspace = "{WORKSPACE}" }})')
        clear_lyrics_cache()
        launch()
        shell("notifs", "clear")
        now = monitor()
        if now["activeWorkspace"]["id"] != WORKSPACE or now["specialWorkspace"]["name"]:
            raise RuntimeError(f"{MONITOR} is not showing an empty workspace {WORKSPACE}")
        yield
    finally:
        dispatch(f'focus({{ workspace = "{before["activeWorkspace"]["name"]}" }})')
        if special and not monitor()["specialWorkspace"]["name"]:
            dispatch(f'workspace.toggle_special("{special}")')
        dispatch(f'focus({{ monitor = "{focused["name"]}" }})')
        dispatch(f"cursor.move({{ x = {cursor['x']}, y = {cursor['y']} }})")


@contextmanager
def music(seek):
    was_playing = active_player("isPlaying") == "true"
    position = active_player("position")
    try:
        if seek is not None:
            seek_to(seek)
        shell("mpris", "play")
        yield
    finally:
        if seek is not None:
            seek_to(position)
        if not was_playing:
            shell("mpris", "pause")


def wait_for_steady_clock():
    left = 60 - time.time() % 60
    if left < LONGEST_CLIP:
        time.sleep(left + 0.5)


def encode_loop(raw, final, offset, length, fps):
    """Blend the last moments into the first, so the end flows into where the clip starts."""
    fade = CROSSFADE
    filters = (
        f"[0:v]trim={offset:.3f}:{offset + length:.3f},setpts=PTS-STARTPTS,fps={fps},split[a][b];"
        f"[a]trim=start={fade},setpts=PTS-STARTPTS[body];"
        f"[b]trim=end={fade},setpts=PTS-STARTPTS[head];"
        f"[body][head]xfade=duration={fade}:offset={length - 2 * fade:.3f}"
    )
    run("ffmpeg", "-v", "error", "-y", "-i", str(raw), "-filter_complex", filters, "-an",
        "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", str(final))


def record(name, scene):
    OUT.mkdir(parents=True, exist_ok=True)
    raw, final = OUT / f"{name}-raw.mp4", OUT / f"{name}.mp4"
    wait_for_steady_clock()
    run("caelestia", "record", "start", "-q")
    try:
        time.sleep(1.5)
        start = time.perf_counter()
        scene()
        length = time.perf_counter() - start
        time.sleep(0.5)
    finally:
        stopped = time.perf_counter()
        shutil.move(run("caelestia", "record", "stop", "-q"), raw)
    total = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration",
                      "-of", "csv=p=0", str(raw)))
    offset = max(0, total - (stopped - start))
    encode_loop(raw, final, offset, length, round(monitor()["refreshRate"]))
    print(f"{final} ({length - CROSSFADE:.1f}s)")


def check_hover(inputs):
    inputs.place(*REST)
    inputs.glide(TOP_EDGE, 0.4)
    time.sleep(0.8)
    if shell("drawers", "isOpen", "dashboard") != "1":
        raise RuntimeError("Hovering the top edge did not open the dashboard")
    inputs.glide(REST, 0.5)
    time.sleep(1)
    if shell("drawers", "isOpen", "dashboard") != "0":
        raise RuntimeError("Leaving the dashboard did not close it")


def wait_for_lyrics(timeout=3):
    """The shell caches lyrics as they arrive, and the cache starts out empty."""
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline and not any(LYRICS_CACHE.glob("*/*.lrc")):
        time.sleep(0.05)


def dashboard(inputs):
    time.sleep(0.4)
    inputs.glide(TOP_EDGE, 0.5)
    time.sleep(0.6)
    for tab, target in TAB_PATH.items():
        inputs.glide(target, 0.4)
        inputs.click()
        if tab == "media":
            wait_for_lyrics()
            time.sleep(1)
        else:
            time.sleep(0.85)
    inputs.glide(REST, 0.5)
    time.sleep(1)


def wait_for_lock(locked):
    deadline = time.monotonic() + 5
    while (shell("lock", "isLocked") == "true") != locked:
        if time.monotonic() > deadline:
            raise RuntimeError(f"The screen did not {'lock' if locked else 'unlock'}")
        time.sleep(0.05)


def lock(inputs):
    time.sleep(0.5)
    try:
        shell("lock", "lock")
        wait_for_lock(True)
        time.sleep(1.8)
        for key in "caelestia":
            inputs.press(key)
            time.sleep(random.uniform(0.07, 0.2))
        time.sleep(0.7)
        inputs.press("ctrl", "backspace")
        time.sleep(0.8)
    finally:
        shell("lock", "unlock")
    wait_for_lock(False)
    time.sleep(1)


def pick_wallpaper(inputs, direction, steps):
    shell("drawers", "toggle", "launcher")
    time.sleep(0.5)
    inputs.press("shift", ".")
    inputs.type("wallpaper ")
    time.sleep(0.7)
    for _ in range(steps):
        inputs.press(direction)
        time.sleep(0.9)
    inputs.press("enter")
    time.sleep(1.3)


def wallpaper(inputs):
    time.sleep(0.4)
    pick_wallpaper(inputs, "down", 2)
    pick_wallpaper(inputs, "up", 2)
    time.sleep(0.5)


def parse_scheme(text):
    schemes = json.loads(run("caelestia", "-j", "scheme", "list"))["schemes"]
    available = {(s["name"], f["name"], mode) for s in schemes for f in s["flavours"] for mode in f["modes"]}
    scheme = tuple(text.split("/"))
    if scheme not in available:
        raise argparse.ArgumentTypeError(f"no such scheme: {text} (see caelestia scheme list)")
    return scheme


def set_scheme(*scheme):
    for option, value in zip(("name", "flavour", "mode"), scheme):
        run("caelestia", "scheme", "set", f"--{option}", value)


def mix(a, b, amount):
    return bytes(round(x * amount + y * (1 - amount)) for x, y in zip(bytes.fromhex(a), bytes.fromhex(b))).hex()


def recolour_mwave(colours):
    fills = {fill: colours[name] for fill, name in MWAVE_FILLS.items()}
    fills[MWAVE_LIGHT_WAVE] = mix(colours["primary"], colours["onPrimary"], 0.75)
    pattern = f'fill="({"|".join(fills)})"'
    return re.sub(pattern, lambda match: f'fill="#{fills[match[1]]}"', MWAVE.read_text())


def apply_theme(scheme):
    set_scheme(*scheme)
    OUT.mkdir(parents=True, exist_ok=True)
    recoloured = OUT / f"mwave-{'-'.join(scheme)}.svg"
    recoloured.write_text(recolour_mwave(json.loads(SCHEME_STATE.read_text())["colours"]))
    run("caelestia", "wallpaper", "set", "--no-smart", str(recoloured))


def read_theme():
    return {path: path.read_bytes() for path in (SCHEME_STATE, WALLPAPER_STATE)}


def write_theme(theme):
    """The shell follows these files."""
    for path, content in theme.items():
        replacement = path.with_name(f"{path.name}.showcase")
        replacement.write_bytes(content)
        replacement.replace(path)


@contextmanager
def themed(scheme):
    before = read_theme()
    with only_shell_themed():
        try:
            apply_theme(scheme)
            yield
        finally:
            write_theme(before)


@contextmanager
def dynamic_scheme():
    """Goes inside themed, which restores the scheme and wallpaper."""
    run("caelestia", "scheme", "set", "-n", "dynamic")
    run("caelestia", "wallpaper", "set", str(WALLPAPER))
    yield


def notify(title, body):
    run("notify-send", "-a", "Caelestia", title, body)


def sidebar(inputs):
    time.sleep(0.4)
    notify("Welcome to Caelestia", "Notifications stack up by app. Expand a group to read everything in full.")
    time.sleep(0.4)
    notify("Screenshot saved", "Copied to the clipboard and saved to your Pictures folder, ready to share.")
    time.sleep(0.5)
    inputs.glide((1866, 40), 0.6)
    inputs.click()
    time.sleep(1.4)
    shell("drawers", "toggle", "sidebar")
    time.sleep(1.4)
    inputs.glide((1852, 502), 0.5)
    inputs.click()
    time.sleep(1.2)
    shell("drawers", "toggle", "sidebar")
    inputs.glide(REST, 0.6)
    time.sleep(1)


def nexus_window():
    return next((c for c in query("clients") if c["workspace"].get("id") == WORKSPACE and c["title"].startswith("Nexus")), None)


def nexus(inputs):
    time.sleep(0.4)
    try:
        shell("nexus", "open")
        time.sleep(1.2)
        for page in (543, 807, 291):
            inputs.glide((552, page), 0.5)
            inputs.click()
            time.sleep(1)
        inputs.glide((1636, 181), 0.6)
        inputs.click()
        inputs.glide(REST, 0.6)
        time.sleep(1)
    finally:
        if window := nexus_window():
            dispatch(f'window.close({{ window = "address:{window["address"]}" }})')


def bar(inputs):
    volume = run("wpctl", "get-volume", "@DEFAULT_AUDIO_SINK@").split()[1]
    slider_x = 76 + 320 * float(volume)
    time.sleep(0.4)
    try:
        inputs.glide((30, 912), 0.7)
        time.sleep(0.9)
        inputs.glide((slider_x, 969), 0.5)
        with inputs.held():
            inputs.glide((slider_x + 70, 969), 0.6)
            time.sleep(0.2)
            inputs.glide((slider_x, 969), 0.6)
        time.sleep(0.3)
        inputs.glide((30, 1003), 0.5)
        time.sleep(1.1)
        inputs.glide(REST, 0.7)
        time.sleep(1)
    finally:
        run("wpctl", "set-volume", "@DEFAULT_AUDIO_SINK@", volume)


SCENES = {
    "dashboard": (dashboard, REST, nullcontext),
    "wallpaper": (wallpaper, REST, dynamic_scheme),
    "sidebar": (sidebar, REST, nullcontext),
    "nexus": (nexus, REST, nullcontext),
    "bar": (bar, REST, nullcontext),
    "lock": (lock, BESIDE_LOCK, nullcontext),
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("scene", choices=SCENES)
    parser.add_argument("scheme", type=parse_scheme, help="name/flavour/mode, such as catppuccin/mocha/dark")
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--seek", type=float, help="track position in seconds")
    args = parser.parse_args()
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(1))
    preflight()
    if args.check:
        return
    scene, start, setup = SCENES[args.scene]
    with hidden_tray(), themed(args.scheme), setup(), stage(), music(args.seek):
        inputs = Input()
        check_hover(inputs)
        inputs.glide(start, 0.3)
        record(args.scene, lambda: scene(inputs))


if __name__ == "__main__":
    main()
