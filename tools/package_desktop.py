"""Build a Mac app ZIP or Debian/Ubuntu package on its native platform."""
import argparse
import hashlib
import os
from pathlib import Path
import platform
import plistlib
import shutil
import subprocess
import tarfile
import tempfile
from urllib.parse import unquote
from urllib.error import URLError
from urllib.request import urlopen
import re

from package_windows import ROOT, VERSION as NODE_VERSION, FILES

VERSION = "0.2.0"
HASHES = {
    "darwin-arm64": "40e5607e5ecb3db9192723776da2d75d966260fc74a7a9e731c1bd67dda96bc8",
    "darwin-x64": "9e5b2644cf107befb6aefca676b96d3296bc10138096f022ed378d6233ed81f4",
    "linux-arm64": "3515603e2487879a39bc75716f1a2affd027500c64ba50e845cf72cb33219013",
    "linux-x64": "855d581f8a4eb1a8117e3426de25fe02770592febcfb31369aee1ffbfee9e8ec",
}


def install_files(destination, node, target, temp):
    for name in FILES:
        if name in ("Open Daybook.cmd", "Getting started.txt", "app/read-calendar.ps1"):
            continue
        dest = destination / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(ROOT / name, dest)
    prefix = f"node-{NODE_VERSION}-{target}"
    archive = temp / "runtime.tar.gz"
    url = f"https://nodejs.org/dist/{NODE_VERSION}/{prefix}.tar.gz"
    for attempt in range(3):
        try:
            with urlopen(url, timeout=60) as response, archive.open("wb") as out:
                shutil.copyfileobj(response, out)
            break
        except (TimeoutError, ConnectionError, URLError):
            if attempt == 2:
                raise
            print("Runtime download interrupted. Retrying.", flush=True)
    if hashlib.sha256(archive.read_bytes()).hexdigest() != HASHES[target]:
        raise ValueError("Unexpected Node.js runtime checksum.")
    node.parent.mkdir(parents=True, exist_ok=True)
    with tarfile.open(archive) as package:
        with package.extractfile(prefix + "/bin/node") as src, node.open("wb") as out:
            shutil.copyfileobj(src, out)
        with package.extractfile(prefix + "/LICENSE") as src, (destination / "licenses/Node.txt").open("wb") as out:
            shutil.copyfileobj(src, out)
    node.chmod(0o755)


def mac(temp, dist, arch):
    app = temp / "Daybook.app"
    contents = app / "Contents"
    node = contents / "Helpers/node"
    install_files(contents / "Resources", node, "darwin-" + arch, temp)
    info = dict(CFBundleIdentifier="io.github.adamgdwn.daybook", CFBundleName="Daybook",
                CFBundleExecutable="Daybook", CFBundlePackageType="APPL", LSUIElement=True,
                CFBundleVersion=VERSION, CFBundleShortVersionString=VERSION, LSMinimumSystemVersion="13.5")
    (contents / "Info.plist").write_bytes(plistlib.dumps(info))
    exe = contents / "MacOS/Daybook"
    exe.parent.mkdir()
    subprocess.run(["clang", "-fobjc-arc", "-framework", "Cocoa", "-mmacosx-version-min=13.5",
                    str(ROOT / "packaging/macos/main.m"), "-o", str(exe)], check=True)
    for item in (node, app):
        subprocess.run(["codesign", "--force", "--sign", "-", str(item)], check=True)
    subprocess.run(["codesign", "--verify", "--deep", "--strict", str(app)], check=True)
    output = dist / f"Daybook-macOS-{arch}.zip"
    subprocess.run(["ditto", "-c", "-k", "--keepParent", str(app), str(output)], check=True)
    return output


def linux(temp, dist, arch):
    root = temp / "deb"
    share = root / "usr/share"
    install_files(share / "daybook", share / "daybook/runtime/node", "linux-" + arch, temp)
    binary = root / "usr/bin/daybook"
    binary.parent.mkdir(parents=True)
    binary.write_text('#!/bin/sh\nexec /usr/share/daybook/runtime/node /usr/share/daybook/app/open.js "$@"\n')
    binary.chmod(0o755)
    (share / "applications").mkdir()
    shutil.copyfile(ROOT / "packaging/linux/daybook.desktop", share / "applications/daybook.desktop")
    icon_dir = share / "icons/hicolor/scalable/apps"
    icon_dir.mkdir(parents=True)
    html = (ROOT / "app/workspace.html").read_text(encoding="utf-8")
    icon = re.search(r'href="data:image/svg\+xml,([^"]+)"', html)[1]
    (icon_dir / "daybook.svg").write_text(unquote(icon), encoding="utf-8")
    deb_arch = {"x64": "amd64", "arm64": "arm64"}[arch]
    control = root / "DEBIAN/control"
    control.parent.mkdir()
    control.write_text(f"""Package: daybook-tracker
Version: {VERSION}
Architecture: {deb_arch}
Maintainer: Daybook contributors <141193795+Adamgdwn@users.noreply.github.com>
Depends: libc6 (>= 2.28), libstdc++6, libgcc-s1, xdg-utils
Section: utils
Priority: optional
Description: Local client time tracker and company reports
""")
    output = dist / f"Daybook-Linux-{deb_arch}.deb"
    subprocess.run(["dpkg-deb", "--root-owner-group", "-Zgzip", "-z3", "--build", str(root), str(output)], check=True)
    return output


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.parse_args()
    system = platform.system()
    arch = {"x86_64": "x64", "arm64": "arm64", "aarch64": "arm64"}.get(platform.machine())
    if not arch or system not in {"Darwin", "Linux"}:
        parser.error("Use a Mac or Linux build machine with an Intel/AMD x64 or arm64 processor.")
    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        # Debian package payload files must be readable by every desktop user.
        os.umask(0o022)
        print((mac if system == "Darwin" else linux)(Path(temporary), dist, arch))
