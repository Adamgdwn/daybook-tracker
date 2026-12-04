const { spawn } = require("node:child_process");
const path = require("node:path");
const { setTimeout: delay } = require("node:timers/promises");
const url = "http://127.0.0.1:8777";

async function running() {
  let response;
  try {
    response = await fetch(url + "/api/identity", { signal: AbortSignal.timeout(1200) });
  } catch {
    return false;
  }
  const id = await response.json().catch(() => ({}));
  if (id.app !== "daybook-personal") throw Error("Another application is using local port 8777.");
  if (id.release !== "0.4.1") throw Error("An earlier Daybook is running. Restart your computer, then open this copy.");
  return true;
}

async function openDaybook() {
  if (!(await running())) {
    const service = spawn(process.execPath, [path.join(__dirname, "server.js")], {
      detached: true, windowsHide: true, stdio: "ignore",
    });
    await new Promise((resolve, reject) => service.once("spawn", resolve).once("error", reject));
    service.unref();
    let ready = false;
    for (let i = 0; i < 25 && !ready; i++) {
      await delay(200);
      ready = await running();
    }
    if (!ready) throw Error("Daybook could not start. Check that the whole ZIP has been extracted.");
  }
  console.log("Daybook is ready at " + url);
  if (process.argv.includes("--check")) return;
  const command = process.platform === "win32"
    ? [path.join(process.env.SystemRoot, "System32", "rundll32.exe"), "url.dll,FileProtocolHandler"]
    : [process.platform === "darwin" ? "/usr/bin/open" : "xdg-open"];
  const opener = spawn(command[0], [...command.slice(1), url], { windowsHide: true, detached: true, stdio: "ignore" });
  await new Promise((resolve, reject) => opener.once("spawn", resolve).once("error", reject));
  opener.unref();
}

openDaybook().catch(error => { console.error(error.message); process.exitCode = 1; });
