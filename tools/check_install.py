"""Check the installed desktop package on a fresh GitHub-hosted runner."""
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
from urllib.error import HTTPError
from urllib.request import Request, urlopen


def check(condition, message):
    if not condition:
        raise RuntimeError(message)


def api(path, payload=None):
    body = json.dumps(payload).encode() if payload else None
    req = Request("http://127.0.0.1:8777/api/" + path, data=body,
                  headers={"Content-Type": "application/json"}, method="PUT" if body else "GET")
    with urlopen(req, timeout=8) as response:
        return json.load(response)


def main():
    # This check writes a sample record. Use a disposable runner with its own home.
    check(os.getenv("GITHUB_ACTIONS") == "true", "Run this install check on a fresh CI runner.")
    if platform.system() == "Darwin":
        app = Path(sys.argv[1]).resolve()
        launch = ["open", "-W", "-n", str(app), "--args", "--check"]
        path = Path.home() / "Library/Application Support/Daybook/workspace/workspace.json"
    else:
        launch = ["/usr/bin/daybook", "--check"]
        path = Path(os.getenv("XDG_DATA_HOME", Path.home() / ".local/share")) / "daybook/workspace/workspace.json"
    check(not path.exists(), "Expected an unused test workspace.")
    subprocess.run(launch, check=True, timeout=30)
    check(api("identity")["release"] == "0.3.0", "Unexpected launcher version.")
    blank = api("workspace")
    check(blank["workspace"]["clients"] == [] and blank["outlookAvailable"] is False, "Unexpected first run.")
    blank["workspace"]["clients"].append({"id": "sample", "name": "Test Studio", "color": "pine"})
    check(api("workspace", blank)["revision"] == 1, "First save failed.")
    try:
        api("workspace", blank)
    except HTTPError as error:
        check(error.code == 409, "Unexpected stale-save error.")
    else:
        raise RuntimeError("Stale save was accepted.")
    subprocess.run(launch, check=True, timeout=30)
    saved = json.loads(path.read_text())
    check(api("workspace")["workspace"] == saved["workspace"] == blank["workspace"], "Reopen lost data.")
    check(api("calendar")["source"] == "Sample calendar", "Calendar unavailable.")
    for asset in ("/", "/app.js", "/backup.js", "/storage.js", "/xlsx.js", "/writing-desk.png", "/daybook.png"):
        with urlopen("http://127.0.0.1:8777" + asset) as response:
            check(len(response.read()) > 100, f"Missing {asset}")
    print("Passed desktop launch, first run, save, stale-tab rejection, reopen, disk record, calendar and assets.")


if __name__ == "__main__":
    main()
