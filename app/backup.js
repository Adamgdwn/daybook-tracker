"use strict";

function readBackup(text) {
  const invalid = () => { throw Error("Choose a valid Daybook workspace backup (.json)."); };
  let record;
  try { record = JSON.parse(text); } catch { invalid(); }
  const s = record?.workspace;
  const object = v => v !== null && typeof v === "object" && !Array.isArray(v);
  const date = v => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v));
  const rows = (v, check) => Array.isArray(v) && v.every(row => object(row) && check(row));
  const named = v => typeof v.name === "string";
  const keyed = (v, check) => rows(v, row => typeof row.id === "string" && row.id && check(row)) &&
    new Set(v.map(row => row.id)).size === v.length;
  if (s?.version !== 1 || !object(s.settings) || !Number.isFinite(s.settings.target) ||
      !object(s.rules) || !Array.isArray(s.ignored) || !date(s.sampleDay) || !keyed(s.clients, named)) invalid();
  const ids = list => new Set(list.map(row => row.id));
  const clients = ids(s.clients);
  if (!keyed(s.engagements, row => named(row) && clients.has(row.client))) invalid();
  const engagements = ids(s.engagements);
  if (!keyed(s.tasks, row => named(row) && engagements.has(row.engagement))) invalid();
  const tasks = ids(s.tasks);
  if (!keyed(s.entries, row => tasks.has(row.task) && date(row.date) && Number.isFinite(row.minutes) &&
      (row.refs == null || rows(row.refs, ref => typeof ref.id === "string")))) invalid();
  if (s.timer != null && (!tasks.has(s.timer.task) || !Number.isFinite(s.timer.started))) invalid();
  const annual = row => object(row) && Number.isFinite(row.vacationDays ?? 0) && Number.isFinite(row.carriedOver ?? 0);
  const booking = row => date(row.fromDate) && Number.isFinite(row.totalDays ?? row.hours);
  if (s.vacation != null && (!object(s.vacation) ||
      (s.vacation.bookings != null && !rows(s.vacation.bookings, booking)) ||
      (s.vacation.years != null && (!object(s.vacation.years) || !Object.values(s.vacation.years).every(annual))))) invalid();
  const archive = s.originalTracker;
  if (archive != null && (!rows(archive.vacationYears, annual) || !rows(archive.vacationBookings, booking) ||
      !rows(archive.statHolidays, row => date(row.date)) || !rows(archive.unposted, row => date(row.date)))) invalid();
  return s;
}

async function downloadBackup() {
  try {
    const { revision, workspace } = await daybookStore.load();
    const data = new Blob([JSON.stringify({ revision, workspace })], { type: "application/json" });
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Daybook-backup-" + Daybook.day() + ".json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) { notice(error.message); }
}

document.querySelector("#backup-file").addEventListener("change", async event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  try {
    if (file.size > 8 * 1024 * 1024) throw Error("This backup exceeds the 8 MB workspace limit.");
    const restored = readBackup(await file.text());
    if (!outlookAvailable) restored.settings.outlook = false;
    modal("restore-backup", "Replace this workspace?",
      hint(file.name + " contains " + restored.clients.length + " clients and " + restored.entries.length + " time entries.") +
      hint("Restoring replaces the clients, time, vacation and settings currently open. Download a backup first to keep this workspace."),
      "Replace workspace", button("backup", "Download current backup", "text-button"));
    view.restored = restored;
  } catch (error) { notice(error.message); }
});
