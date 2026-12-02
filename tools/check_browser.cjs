// Run after check_install.py on a disposable runner. Playwright is a test dependency only.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

async function check() {
  assert.equal(process.env.GITHUB_ACTIONS, "true", "Use a fresh CI runner for the packaged-app check.");
  const browser = await ({ chromium, webkit })[process.argv[2]].launch();
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "daybook-browser-"));
  const backup = path.join(temp, "daybook.json");
  const errors = [];
  try {
    const offline = await browser.newContext();
    const networkRequests = [];
    await offline.route(/^https?:/, route => {
      networkRequests.push(route.request().url());
      return route.abort();
    });
    const page = await offline.newPage();
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL(path.resolve("dist", "Daybook.html")).href);
    await page.getByRole("button", { name: "Workspace setup", exact: true }).click();
    await page.getByRole("button", { name: "Add a client", exact: true }).click();
    await page.getByLabel("Client name").fill("Example practice");
    await page.locator("#form button[type=submit]").click();
    await page.getByRole("button", { name: "Done", exact: true }).click();
    await page.locator("#clients").getByRole("button", { name: "Example practice" }).click();
    await page.getByRole("button", { name: "Start timer" }).click();
    await page.getByRole("button", { name: "End timer" }).waitFor();
    await page.reload();
    await page.getByRole("button", { name: "End timer" }).click();
    await page.locator("#entries").filter({ hasText: "General work" }).waitFor();
    const futureDate = await page.evaluate(() => Daybook.shiftDate(Daybook.day(), 7));
    await page.getByRole("button", { name: "Quick entry", exact: true }).click();
    await page.getByLabel("Date", { exact: true }).fill(futureDate);
    await page.getByLabel("Time entry", { exact: true }).selectOption("exact");
    await page.getByLabel("Start", { exact: true }).fill("15:30");
    await page.getByLabel("End", { exact: true }).fill("17:00");
    await page.getByRole("button", { name: "Save entry", exact: true }).click();
    await page.locator("#entries").filter({ hasText: "1h 30m" }).waitFor();
    await page.locator("#entries [data-action=edit]").click();
    await page.getByLabel("End", { exact: true }).fill("17:15");
    await page.getByRole("button", { name: "Save changes", exact: true }).click();
    await page.locator("#entries").filter({ hasText: "1h 45m" }).waitFor();
    await page.getByRole("button", { name: "Workspace setup" }).click();
    const downloading = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download backup" }).click();
    await (await downloading).saveAs(backup);
    const saved = JSON.parse(await fs.readFile(backup, "utf8")).workspace;
    assert.equal(saved.entries.length, 2);
    assert.ok(saved.entries[0].minutes > 0);
    assert.equal(saved.entries[1].date, futureDate);
    assert.equal(saved.entries[1].minutes, 105);
    assert.deepEqual(networkRequests, []);

    const desktop = await browser.newPage();
    desktop.on("pageerror", error => errors.push(error.message));
    await desktop.goto("http://127.0.0.1:8777/#setup");
    await desktop.locator("#setup-page").waitFor();
    await desktop.locator("#backup-file").setInputFiles(backup);
    await Promise.all([desktop.waitForEvent("load"), desktop.getByRole("button", { name: "Replace workspace" }).click()]);
    await desktop.locator("#clients").getByRole("button", { name: "Example practice" }).click();
    await desktop.getByRole("button", { name: "Company reports" }).click();
    await desktop.locator("#report-result").filter({ hasText: "General work" }).waitFor();
    const excel = desktop.waitForEvent("download");
    await desktop.getByRole("button", { name: "Download Excel" }).click();
    assert.match((await excel).suggestedFilename(), /Example practice.*\.xlsx$/);
    assert.deepEqual((await (await fetch("http://127.0.0.1:8777/api/workspace")).json()).workspace, saved);
    assert.deepEqual(errors, []);
    console.log("Passed offline timer and reload, workspace transfer, installed company report and Excel download.");
  } finally {
    await browser.close();
  }
}

check().catch(error => { console.error(error); process.exitCode = 1; });
