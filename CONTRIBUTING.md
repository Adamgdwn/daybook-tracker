# Contributing to Daybook

You can help by using Daybook for a day and telling us where you got slowed down. [Suggest a feature or design change](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml) or [report a bug](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=bug.yml). Use invented names, hours, and meeting subjects in public examples.

## Try an idea locally

On Windows with Node.js 24 installed, clone the repository, open a terminal in the checkout, and run:

```powershell
$env:LOCALAPPDATA = Join-Path $env:TEMP ("daybook-dev-" + [guid]::NewGuid())
node app/server.js
```

Open `http://127.0.0.1:8777/` in your browser. The first line gives this terminal session a fresh test workspace. The app uses Node's standard library and includes its spreadsheet exporter. Press **Ctrl+C** in the terminal to stop the server. The desktop release and the development server both use port 8777, so run one at a time.

## Submit a change

1. For a larger change, [open an idea](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml) describing the workflow. For a small fix, you can go straight to a pull request.
2. Fork the project, create a branch, and make the change. Run `node --test` from the repository root.
3. Try the affected workflow using a fictional client. For a visual change, include a before-and-after screenshot and mention the screen size. For a time or report change, include the expected total and what Daybook showed.
4. Open a pull request against `main` and link the related issue if there is one.

The browser interface lives in `app/`. Time calculations and calendar matching are in `app/model.js`. Reports and Excel export are in `app/reports.js`. To build the Windows download from a checkout, run `python tools/package_windows.py` with Python 3.10 or later. The script verifies the pinned Node.js runtime and writes the ZIP under `dist/`.

By contributing, you agree that your contribution is available under the project's [MIT license](LICENSE).
