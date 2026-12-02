"""Build one offline HTML file from the same interface used in the desktop editions."""
import base64
from html import escape
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def build():
    app = ROOT / "app"
    html = (app / "workspace.html").read_text(encoding="utf-8")
    style = (app / "styles.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="/styles.css" />', f"<style>{style}</style>")

    def embedded(path):
        data = base64.b64encode(path.read_bytes()).decode("ascii")
        return f'<script defer src="data:text/javascript;charset=utf-8;base64,{data}"></script>'

    def script(match):
        name = match[1]
        if name == "storage.js":
            return embedded(app / "browser-storage.js")
        if name == "reports.js":
            return embedded(ROOT / "vendor/xlsx.full.min.js") + "\n" + embedded(app / name)
        return embedded(app / name)

    html = re.sub(r'<script defer src="/([\w.-]+)"></script>', script, html)
    notices = "\n\n".join((ROOT / name).read_text(encoding="utf-8") for name in ["LICENSE", "licenses/SheetJS.txt"])
    html = html.replace("</body>", f'<template id="licenses"><pre>{escape(notices)}</pre></template>\n</body>')
    out = ROOT / "dist" / "Daybook.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(html, encoding="utf-8")
    return out


if __name__ == "__main__":
    print(build())
