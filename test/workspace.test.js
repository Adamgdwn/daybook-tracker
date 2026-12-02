const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../app/model");

test("a new installation starts empty with the sample calendar selected", () => {
  const s = D.seed();
  for (const key of ["clients", "tasks", "engagements", "entries", "ignored"]) {
    assert.deepEqual(s[key], []);
  }
  assert.deepEqual(s.rules, {});
  assert.equal(s.timer, null);
  assert.equal(s.settings.outlook, false);
});

test("switching clients keeps each company's billable time in its own report", () => {
  const s = D.seed();
  s.clients.push({ id: "studio", name: "Demo Studio" }, { id: "shop", name: "Demo Shop" });
  const morning = D.stamp("2026-04-01", "09:00");
  D.startClient(s, "studio", "", morning);
  D.startClient(s, "shop", "", morning + 45 * 60000);
  D.stop(s, morning + 60 * 60000);
  assert.equal(s.timer, null);
  const report = id => D.companyReport(s, id, "2026-04-01", "2026-04-01");
  assert.equal(report("studio").billable, 45);
  assert.equal(report("shop").minutes, 15);
  assert.equal(report("studio").rows.length, 1);
  assert.equal(report("").minutes, 60);
});

test("report totals separate unbilled hours from billed and non-billable time", () => {
  const s = D.seed();
  s.clients.push({ id: "shop", name: "Example shop" });
  const start = D.stamp("2026-04-01", "09:00");
  D.startClient(s, "shop", "", start);
  D.stop(s, start + 30 * 60000);
  const row = s.entries[0];
  s.entries.push({ ...row, id: "paid", minutes: 10, billingStatus: "Billed" });
  s.entries.push({ ...row, id: "admin", minutes: 15, billable: false });
  const report = D.companyReport(s, "shop", row.date, row.date);
  assert.equal(report.minutes, 55);
  assert.equal(report.billable, 40);
  assert.equal(report.unbilled, 30);
  assert.equal(report.groups[0].unbilled, 30);
});
