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

test("report totals separate billable from non-billable time and take no account of an old billing status", () => {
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
  assert.equal(report.groups[0].billable, 40);
  assert.equal("unbilled" in report, false);
});

test("time dated after today is planned and joins the totals once its day arrives", () => {
  const s = D.seed();
  s.clients.push({ id: "shop", name: "Example shop" });
  D.startClient(s, "shop", "", D.stamp("2026-04-01", "09:00"));
  D.stop(s, D.stamp("2026-04-01", "10:00"));
  s.entries.push({ ...s.entries[0], id: "ahead", date: "2026-04-03", minutes: 45 });
  const during = D.companyReport(s, "shop", "2026-04-01", "2026-04-30", "2026-04-02");
  assert.deepEqual([during.minutes, during.billable, during.planned], [60, 60, 45]);
  assert.deepEqual(during.rows.map((r) => r.planned), [false, true]);
  const after = D.companyReport(s, "shop", "2026-04-01", "2026-04-30", "2026-04-03");
  assert.deepEqual([after.minutes, after.billable, after.planned], [105, 105, 0]);
});

test("durations are read the way they are typed", () => {
  for (const [input, minutes] of [["45m", 45], ["2.5h", 150], ["1h 30m", 90], ["1 hr 30 min", 90], ["1:30", 90],
    ["1.5", 90], ["1,5", 90], ["90", 90], ["90 min", 90], ["7H 30M", 450], ["0", 0], ["1:75", 0], ["soon", 0]])
    assert.equal(D.duration(input), minutes, input);
  assert.equal(D.durationText(450), "7h 30m");
  assert.equal(D.duration(D.durationText(37.5)), 37.5);
});

test("timers record whole minutes, at least one, and a switched timer starts where the last one ended", () => {
  const s = D.seed();
  s.clients.push({ id: "studio", name: "Demo Studio" }, { id: "shop", name: "Demo Shop" });
  const at = (time, seconds) => D.stamp("2026-04-01", time) + seconds * 1000;
  D.startClient(s, "studio", "", at("09:00", 40));
  D.startClient(s, "shop", "", at("09:37", 29));
  D.startClient(s, "studio", "", at("09:37", 50));
  D.stop(s, at("10:02", 5));
  assert.deepEqual(s.entries.map((e) => [D.clock(e.start), D.clock(e.end), e.minutes]),
    [["09:00", "09:37", 37], ["09:37", "09:38", 1], ["09:38", "10:02", 24]]);
});

test("report periods step by month or by a run of days from a chosen start", () => {
  assert.deepEqual(D.reportPeriod({ unit: "month" }, "2026-12-15"), { from: "2026-12-01", through: "2026-12-31" });
  assert.deepEqual(D.reportPeriod(undefined, "2024-03-31", -1), { from: "2024-02-01", through: "2024-02-29" });
  const fortnight = { unit: "days", length: 14, anchor: "2026-11-19" };
  assert.deepEqual(D.reportPeriod(fortnight, "2026-12-02"), { from: "2026-11-19", through: "2026-12-02" });
  assert.deepEqual(D.reportPeriod(fortnight, "2026-12-02", 1), { from: "2026-12-03", through: "2026-12-16" });
  assert.deepEqual(D.reportPeriod(fortnight, "2026-03-01"), { from: "2026-02-26", through: "2026-03-11" });
  assert.deepEqual(D.reportCycle("2026-11-01", "2026-11-30"), { unit: "month" });
  assert.deepEqual(D.reportCycle("2026-11-19", "2026-12-02"), fortnight);
});

// Synchronized Outlook calendars feed entries: each meeting goes to the right client, engagement and task.
const day = "2026-12-01";
const noon = D.stamp(day, "12:00");
const outlook = (id, calendar, emails, extra = {}) => ({
  id, series: "", title: "Workshop " + id, date: day, start: "09:00", end: "11:00", calendar,
  attendees: emails.map((email) => ({ name: email.split("@")[0], email })), source: "Classic Outlook", ...extra,
});
function mapped() {
  const s = D.seed();
  s.clients.push({ id: "tide", name: "Tidemark Studio", color: "pine" }, { id: "north", name: "Northwind Labs", color: "blue" },
    { id: "me", name: "My practice", color: "clay" });
  s.engagements.push({ id: "tide-g", client: "tide", name: "General", billable: true },
    { id: "north-g", client: "north", name: "General", billable: false }, { id: "me-g", client: "me", name: "General", billable: true });
  s.tasks.push({ id: "tide-meet", engagement: "tide-g", name: "Client meeting" },
    { id: "north-work", engagement: "north-g", name: "Advisory" }, { id: "me-ops", engagement: "me-g", name: "Operations" });
  Object.assign(s.rules, {
    "calendar:me@northwind.example": "north-work",
    "calendar:me@practice.example": "me-ops",
    "domain:tidemark.example": "tide-meet",
  });
  return s;
}
test("an organization rule outranks the calendar default and a confirmed series outranks both", () => {
  const s = mapped();
  const tide = outlook("t", "me@practice.example", ["me@practice.example", "jo@Tidemark.example"]);
  const ops = outlook("o", "me@practice.example", ["me@practice.example"]);
  const north = outlook("n", "me@northwind.example", ["me@northwind.example", "lee@northwind.example"]);
  const sub = outlook("s", "me@practice.example", ["a@studio.tidemark.example"]);
  const loose = outlook("x", "me@home.example", ["friend@gmail.com"]);
  const all = [tide, ops, north, sub, loose];
  const own = D.ownAddresses(all);
  assert.deepEqual(all.map((m) => D.suggestedTask(s, m, own)), ["tide-meet", "me-ops", "north-work", "tide-meet", ""]);
  s.rules["outlook/series"] = "me-ops";
  assert.equal(D.suggestedTask(s, { ...tide, series: "outlook/series" }, own), "me-ops");
  assert.equal(D.context(s, D.suggestedTask(s, north, own)).engagement.billable, false);
  assert.deepEqual(D.pendingMeetings(s, all, "tide", noon), [tide, sub]);
});
test("own accounts and personal mail services never become organization rules, and new ones are asked once", () => {
  const s = mapped();
  const m = outlook("g", "me@northwind.example",
    ["me@northwind.example", "x@harbor.example", "y@harbor.example", "z@gmail.com", "me@practice.example"]);
  const own = D.ownAddresses([m, outlook("p", "me@practice.example", [])]);
  assert.deepEqual(D.meetingDomains(m, own), ["harbor.example"]);
  D.learnMeeting(s, m, "north-work", [], own);
  assert.equal(s.rules["domain:harbor.example"], "");
  assert.deepEqual(D.newDomains(s, m, own), []);
  assert.equal(D.suggestedTask(s, m, own), "north-work");
  const s2 = mapped();
  D.learnMeeting(s2, m, "tide-meet", ["harbor.example"], own);
  assert.equal(D.suggestedTask(s2, { ...m, calendar: "me@practice.example" }, own), "tide-meet");
});
test("only started meetings are offered, and skipped calendars and ignored series stay out", () => {
  const s = mapped();
  const later = outlook("later", "me@practice.example", [], { start: "16:00", end: "17:00" });
  const skipped = outlook("s", "Support", []);
  const series = outlook("r", "me@practice.example", [], { series: "outlook/r" });
  s.rules["calendar:Support"] = D.SKIP;
  assert.deepEqual(D.pendingMeetings(s, [later, skipped, series], "", noon), [series]);
  s.ignored.push("outlook/r");
  assert.deepEqual(D.pendingMeetings(s, [later, skipped, series], "", noon), []);
});
test("the same invitation on two calendars is offered once, and several meetings count only covered time", () => {
  const [m, ...rest] = D.mergeMeetings([outlook("same", "a@one.example", ["jo@tidemark.example"]),
    outlook("same", "b@two.example", ["jo@tidemark.example", "al@tidemark.example"])]);
  assert.equal(rest.length, 0);
  assert.deepEqual(m.calendars, ["a@one.example", "b@two.example"]);
  assert.equal(m.attendees.length, 2);
  const span = D.meetingSpan([outlook("c", "", [], { start: "13:00", end: "13:30" }), outlook("w", "", []),
    outlook("o", "", [], { start: "10:30", end: "11:15" })]);
  assert.deepEqual([D.clock(span.start), D.clock(span.end), span.minutes, span.breakMinutes], ["09:00", "13:30", 165, 105]);
  const own = D.ownAddresses([outlook("n", "me@practice.example", [])]);
  const many = outlook("n", "me@practice.example", ["me@practice.example", ...[1, 2, 3, 4, 5, 6, 7].map((n) => "p" + n + "@x.example")]);
  assert.equal(D.meetingPeople(many, own), "p1, p2, p3, p4, p5, p6, +1 more");
  assert.equal(D.meetingNote(many), "• 09:00–11:00 Workshop n");
});
test("linking a meeting to overlapping time adds its line, keeps the time and learns only the series", () => {
  const s = mapped();
  s.entries.push({ id: "e1", task: "tide-meet", date: day, start: D.stamp(day, "08:30"), end: D.stamp(day, "12:00"),
    breakMinutes: 0, minutes: 210, billable: true, note: "Drafted agenda" });
  const m = outlook("l", "me@practice.example", ["jo@harbor.example"], { series: "outlook/l" });
  const domains = { ...s.rules };
  D.linkMeeting(s, m, "e1");
  assert.equal(s.entries[0].minutes, 210);
  assert.equal(s.entries[0].note, "Drafted agenda\n• 09:00–11:00 Workshop l");
  assert.equal(s.rules["outlook/l"], "tide-meet");
  assert.equal(s.rules["domain:harbor.example"], domains["domain:harbor.example"]);
  assert.throws(() => D.linkMeeting(s, m, "e1"), /already has/);
});
