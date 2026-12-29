"""Runs a copy of the shell with fixed data, so every screenshot shows the same thing."""

import os
import re
import shutil
import subprocess
import time
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory

from showcase import INSTANCE, run, wait_for_shell

PATCH = Path(__file__).with_name("staging.patch")
SHELL = Path(__file__).resolve().parents[3] / "shell"
LOADING = 1.5
SKIPPED = ("build", "plugin", "nix", ".*")

UPTIME = 3 * 3600 + 24 * 60
RECORDINGS = ["20261224_19-30-00", "20261227_16-45-00", "20261228_20-15-00"]
APPS = {
    "Calculator": ("Do quick sums and conversions", "accessories-calculator"),
    "Calendar": ("Keep track of your events", "office-calendar"),
    "Files": ("Browse and organise your files", "system-file-manager"),
    "Mail": ("Read and send email", "internet-mail"),
    "Music": ("Play your music library", "multimedia-audio-player"),
    "Photos": ("View and sort your pictures", "image-viewer"),
    "Terminal": ("Use the command line", "utilities-terminal"),
    "Web Browser": ("Browse the internet", "web-browser"),
}


def write_data(data):
    (data / "uptime").write_text(f"{UPTIME}.00 0.00\n")
    (data / "recordings").mkdir()
    for recording in RECORDINGS:
        (data / "recordings" / f"recording_{recording}.mp4").touch()
    applications = data / "share/applications"
    applications.mkdir(parents=True)
    for name, (comment, icon) in APPS.items():
        entry = f"[Desktop Entry]\nType=Application\nName={name}\nComment={comment}\nIcon={icon}\nExec=true\n"
        (applications / f"showcase-{name.lower().replace(' ', '-')}.desktop").write_text(entry)


def without_animations(text):
    """Leaves a sliver of time, as looping animations would hang on none."""
    text = re.sub(r"\bTokens\.anim\.durations\.scale\b", "0.01", text)
    return re.sub(r"\b(\w+\.)*Tokens\.anim\.durations(\.\w+|\[types\[idx\]\]|\[\w+\])", "1", text)


def write_shell(config):
    shutil.copytree(SHELL, config, ignore=shutil.ignore_patterns(*SKIPPED))
    run("git", "-C", str(config), "apply", str(PATCH))
    for file in config.rglob("*.qml"):
        file.write_text(without_animations(file.read_text()))


@contextmanager
def staged_shell():
    """Yields what starts the copy. The real shell comes back afterwards."""
    with TemporaryDirectory(prefix="showcase-") as temp:
        config, data = Path(temp) / "shell", Path(temp) / "data"
        data.mkdir()
        write_data(data)
        write_shell(config)
        real = INSTANCE.copy()

        def launch():
            run("caelestia", "shell", "stop")
            INSTANCE[:] = ["-p", str(config)]
            data_dirs = os.environ.get("XDG_DATA_DIRS", "/usr/local/share:/usr/share")
            subprocess.run(["qs", *INSTANCE, "-n", "-d"], check=True, timeout=30,
                           env=os.environ | {"SHOWCASE_DATA": str(data), "XDG_DATA_DIRS": f"{data}/share:{data_dirs}"},
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            wait_for_shell()
            time.sleep(LOADING)

        try:
            yield launch
        finally:
            if INSTANCE != real:
                subprocess.run(["qs", *INSTANCE, "kill"], capture_output=True)
                INSTANCE[:] = real
                subprocess.run(["caelestia", "shell", "restart", "-d"], check=True, timeout=30,
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
