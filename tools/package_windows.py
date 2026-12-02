"""Build a portable Windows x64 copy of Daybook from this checkout."""
import argparse
import hashlib
import os
from pathlib import Path
import tempfile
from urllib.request import urlopen
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
VERSION = "v24.20.0"
NODE_SHA256 = "5c976096e04e5c2c1f091938926234cc9fbebfe9787ddd149351b3b0ecc707b5"
FILES = (
    "Open Daybook.cmd", "Create desktop shortcut.cmd", "Daybook.ico", "Getting started.txt", "LICENSE",
    "licenses/SheetJS.txt", "licenses/Node.txt", "licenses/README.md",
    "app/app.js", "app/backup.js", "app/storage.js", "app/calendar.js", "app/model.js", "app/open.js",
    "app/read-calendar.ps1", "app/reports.js", "app/server.js",
    "app/daybook.png", "app/styles.css", "app/workspace.html", "app/writing-desk.png", "vendor/xlsx.full.min.js",
)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--node-exe", type=Path, help="Use a local copy of the pinned Windows x64 runtime")
    args = parser.parse_args()
    if args.node_exe:
        runtime = args.node_exe.read_bytes()
    else:
        url = f"https://nodejs.org/dist/{VERSION}/win-x64/node.exe"
        with urlopen(url, timeout=120) as response:
            runtime = response.read()
    if hashlib.sha256(runtime).hexdigest() != NODE_SHA256:
        raise SystemExit("The Node.js runtime does not match the pinned Windows x64 release.")

    dist = ROOT / "dist"
    dist.mkdir(exist_ok=True)
    release = dist / "Daybook-Windows-x64.zip"
    with tempfile.TemporaryDirectory(dir=dist) as tmp:
        archive = Path(tmp) / release.name
        with ZipFile(archive, "w", ZIP_DEFLATED, compresslevel=7) as package:
            for name in FILES:
                package.write(ROOT / name, name)
            package.writestr("runtime/node.exe", runtime)
        with ZipFile(archive) as package:
            if package.testzip() is not None:
                raise SystemExit("The archive integrity check failed.")
        os.replace(archive, release)
    print(release)


if __name__ == "__main__":
    main()
