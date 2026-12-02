# Contributing to Daybook

You can help by using Daybook for a day and telling us where you got slowed down. [Suggest a feature or design change](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml) or [report a bug](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=bug.yml). Use invented names, hours, and meeting subjects in public examples.

## Try an idea locally

Clone the repository and install Node.js 24. To try the desktop interface with a temporary workspace, open a terminal in the checkout. On Mac or Linux, run

```sh
env HOME="$(mktemp -d)" XDG_DATA_HOME="" node app/server.js
```

On Windows, run

```powershell
$env:LOCALAPPDATA = Join-Path $env:TEMP ("daybook-dev-" + [guid]::NewGuid())
node app/server.js
```

Open `http://127.0.0.1:8777/` in your browser. The app uses Node's standard library and includes its spreadsheet exporter. Press **Ctrl+C** in the terminal to stop the server. The desktop release and the development server both use port 8777, so run one at a time.

## Submit a change

1. For a larger change, [open an idea](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml) describing the workflow. For a small fix, you can go straight to a pull request.
2. Fork the project, create a branch, and make the change. Run `node --test` from the repository root.
3. Try the affected workflow using a fictional client. For a visual change, include a before-and-after screenshot and mention the screen size. For a time or report change, include the expected total and what Daybook showed.
4. Open a pull request against `main` and link the related issue if there is one.

The browser interface lives in `app/`. Time calculations and calendar matching are in `app/model.js`. Reports and Excel export are in `app/reports.js`. With Python 3.10 or later, build an edition from the repository root. Output goes into `dist/`.

| Edition | Build command | Build machine |
| --- | --- | --- |
| Single HTML file | `python tools/package_html.py` | Any OS |
| Mac app ZIP | `python3 tools/package_desktop.py` | Mac with Xcode Command Line Tools, on the target architecture |
| Linux .deb | `python3 tools/package_desktop.py` | Linux with `dpkg-deb`, on the target architecture |
| Windows x64 ZIP | `python tools/package_windows.py` | Any OS |

Desktop builders verify the pinned Node.js download. The HTML builder embeds the interface, spreadsheet library and license notices. The desktop workflow installs packages on fresh runners and checks that the launcher opens the local service and saves a workspace.

By contributing, you agree that your contribution is available under the project's [MIT license](LICENSE).
