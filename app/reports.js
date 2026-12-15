"use strict";

// The report page steps through reporting periods: months, or runs of days such as two weeks. The cycle is
// kept in workspace settings, so the page opens on the current period. Custom dates last for the visit.
let reportCustom = false;
const reportCycleNow = () => workspace.settings.reportCycle || { unit: "month" };
const sameCycle = (a, b) => a.unit === b.unit && a.length === b.length && a.anchor === b.anchor;
function showReportPeriod({ from, through }) {
  $("#report-from").value = from;
  $("#report-to").value = through;
}
function saveReportCycle(cycle, date) {
  reportCustom = false;
  showReportPeriod(D.reportPeriod(cycle, date));
  if (sameCycle(cycle, reportCycleNow())) return renderCompanyReport();
  void change((s) => {
    s.settings.reportCycle = cycle;
  });
}
// Sunday on or before a date: where a week or two-week period starts until From says otherwise.
const weekStart = (date) => D.shiftDate(date, -new Date(date + "T12:00:00").getDay());
function reportFilterChanged(target) {
  const from = $("#report-from").value,
    through = $("#report-to").value,
    cycle = reportCycleNow();
  if (target.id === "report-period") {
    const length = Number(target.value);
    if (target.value === "custom") reportCustom = true;
    else if (target.value === "month") return saveReportCycle({ unit: "month" }, from || D.day());
    else
      return saveReportCycle(
        { unit: "days", length, anchor: cycle.length === length ? cycle.anchor : weekStart(from || D.day()) },
        from || D.day(),
      );
  }
  // In a week or two-week cycle, a new From date is where periods start from now on.
  if (target.id === "report-from" && from && !reportCustom && cycle.unit === "days")
    return saveReportCycle({ ...cycle, anchor: from }, from);
  if (target.id === "report-from" || target.id === "report-to") reportCustom = true;
  renderCompanyReport();
}
function reportPeriodAction(action) {
  const { from, through, valid } = reportSelection();
  if (action === "report-current") {
    reportCustom = false;
    showReportPeriod(D.reportPeriod(reportCycleNow(), D.day()));
  } else if (action === "report-prev" || action === "report-next") {
    if (!valid) return true;
    const cycle = reportCustom ? D.reportCycle(from, through) : reportCycleNow();
    showReportPeriod(D.reportPeriod(cycle, from, action === "report-prev" ? -1 : 1));
  } else if (action === "report-all-dates") {
    const dates = workspace.entries.map((e) => e.date).sort();
    if (dates.length) {
      reportCustom = true;
      showReportPeriod({ from: dates[0], through: dates.at(-1) });
    }
  } else return false;
  renderCompanyReport();
  return true;
}
function renderReportPeriod() {
  const cycle = reportCycleNow();
  const known = cycle.unit === "month" || [7, 14].includes(cycle.length);
  $("#report-period").value = reportCustom || !known ? "custom" : cycle.unit === "month" ? "month" : String(cycle.length);
  $("#report-period-note").textContent =
    reportCustom || !known
      ? "Custom dates. The arrows move by the same number of days. Choose a period to return to your usual cycle."
      : cycle.unit === "month"
        ? ""
        : (cycle.length === 14 ? "Two-week" : "Weekly") + " periods start on " +
          dateText(D.reportPeriod(cycle, $("#report-from").value || D.day()).from, { weekday: "long", month: "long", day: "numeric" }) +
          ". To start them on another day, change From.";
}

function openCompanyReports() {
  navigatePage("reports");
  if (!$("#report-from").value) showReportPeriod(D.reportPeriod(reportCycleNow(), selectedDate));
  renderCompanyOptions(scope);
  render();
}

function renderCompanyOptions(selected) {
  const picker = $("#report-client");
  const options =
    opt("", "All companies", selected) +
    workspace.clients.map((c) => opt(c.id, c.name + (c.archived ? " (archived)" : ""), selected)).join("");
  if (picker.dataset.options !== options) {
    picker.innerHTML = options;
    picker.dataset.options = options;
  }
  picker.value = selected;
}

function reportSelection() {
  const id = $("#report-client").value;
  const client = workspace.clients.find((c) => c.id === id);
  const from = $("#report-from").value,
    through = $("#report-to").value;
  return { client, from, through, valid: Boolean(from && through && from <= through) };
}

function reportTable(headings, body) {
  return (
    '<div class="report-table-wrap"><table><thead><tr>' +
    headings.map((h) => '<th scope="col">' + esc(h) + "</th>").join("") +
    "</tr></thead><tbody>" +
    body +
    "</tbody></table></div>"
  );
}

function reportNote(entry) {
  return [entry.note, entry.custom && (entry.customLabel || "Detail") + " · " + entry.custom]
    .filter(Boolean)
    .join("\n");
}

let vacationYear = new Date().getFullYear();
function renderVacation() {
  const year = vacationYear, current = new Date().getFullYear();
  const summary = D.vacationBalance(workspace, year);
  const years = new Set([year - 1, year, year + 1, current, current + 1]);
  for (const y of workspace.originalTracker?.vacationYears || []) years.add(y.year);
  for (const y of Object.keys(workspace.vacation?.years || {})) years.add(Number(y));
  for (const b of D.vacationBookings(workspace)) years.add(b.year);
  $("#vacation-year").innerHTML = [...years].sort((a, b) => b - a).map(y => opt(y, y, year)).join("");
  const metrics = [["Remaining", summary.remaining], ["Entitlement", summary.entitlement],
    ["Carry-forward", summary.carry], ["Planned", summary.planned], ["Taken", summary.taken]];
  $("#vacation-stats").innerHTML = metrics.map(([label, value]) =>
    "<div><small>" + label + "</small><strong>" + value.toFixed(2) + " <span>days</span></strong></div>").join("");
  $("#vacation-rows").innerHTML = summary.rows.length ? reportTable(
    ["Date", "Description", "Status", "Days", "Hours", "Source"],
    summary.rows.map(r => {
      const title = r.kind === "holiday" ? esc(r.name) : button(r.kind === "booking" ? "vacation-edit" : "edit", r.name, "text-button", r.id);
      const range = r.start === r.end ? r.start : r.start + " – " + r.end;
      return "<tr><td>" + esc(range) + "</td><td>" + title +
        (r.note ? '<br><small class="report-note">' + esc(r.note) + "</small>" : "") + "</td><td>" +
        esc(r.status) + "</td><td>" + r.days.toFixed(2) + "</td><td>" + Number(r.hours || 0).toFixed(2) +
        "</td><td>" + esc(r.source) + "</td></tr>";
    }).join("")) : empty("No time off recorded for " + year + ".");
}

function vacationAllowanceDialog() {
  const a = D.vacationBalance(workspace, vacationYear);
  const attrs = 'required min="0" step="any"';
  modal("vacation-allowance", "Vacation allowance · " + vacationYear, two(
    field("Entitlement (days)", input("entitlement", a.entitlement, "number", attrs)),
    field("Carry-forward (days)", input("carry", a.carry, "number", attrs))), "Save allowance");
}

function vacationBookingDialog(id) {
  const b = D.vacationBookings(workspace).find(item => item.id === id);
  const today = D.day(), date = Number(today.slice(0, 4)) === vacationYear ? today : vacationYear + "-01-01";
  const statuses = [...new Set(["Approved", "Planned", "Taken", "Cancelled", b?.status].filter(Boolean))];
  modal("vacation-booking", b ? "Edit vacation" : "Add vacation",
    field("Description", input("name", b?.discussionPoint || "", "text", 'placeholder="Vacation" maxlength="180"')) +
    two(field("From", input("from", b?.fromDate || date, "date", "required")),
      field("Through", input("through", b?.toDate || date, "date", "required"))) +
    two(field("Days to book", input("days", b?.totalDays ?? 1, "number", 'required min="0" step="any"')),
      field("Charge to year", input("year", b?.year ?? vacationYear, "number", 'required min="1000" max="9999"'))) +
    field("Status", select("status", statuses.map(x => opt(x, x, b?.status || "Approved")).join(""))) +
    field("Notes", '<textarea name="notes" maxlength="3000">' + esc(b?.notes || "") + "</textarea>"),
    b ? "Save changes" : "Save vacation");
  view.id = b?.id;
  const f = form.elements;
  let suggest = !b;
  f.days.addEventListener("input", () => { suggest = false; });
  function suggestDays() {
    if (!suggest || !f.from.value || !f.through.value || f.through.value < f.from.value) return;
    const start = new Date(f.from.value), end = new Date(f.through.value);
    const span = Math.round((end - start) / 86400000) + 1;
    let days = 5 * Math.floor(span / 7);
    for (let i = 0; i < span % 7; i++) {
      const weekday = (start.getUTCDay() + i) % 7;
      if (weekday > 0 && weekday < 6) days++;
    }
    f.days.value = days;
  }
  f.from.addEventListener("change", () => {
    if (f.through.value < f.from.value || (!b && f.through.value === date)) f.through.value = f.from.value;
    if (!b && f.from.value) f.year.value = f.from.value.slice(0, 4);
    suggestDays();
  });
  f.through.addEventListener("change", suggestDays);
}

function saveVacationForm(data) {
  const allowance = view.type === "vacation-allowance", id = view.id;
  const year = allowance ? vacationYear : Number(data.year);
  return change(s => {
    const leave = s.vacation ||= {};
    if (allowance) {
      const vacationDays = Number(data.entitlement), carriedOver = Number(data.carry);
      if (![vacationDays, carriedOver].every(n => Number.isFinite(n) && n >= 0)) throw Error("Enter a valid allowance.");
      (leave.years ||= {})[year] = { vacationDays, carriedOver };
      return;
    }
    const totalDays = Number(data.days);
    if (!data.from || !data.through || data.from > data.through) throw Error("Choose an end date on or after the start date.");
    if (!Number.isInteger(year) || !Number.isFinite(totalDays) || totalDays < 0 || (totalDays === 0 && data.status !== "Cancelled"))
      throw Error("Enter a vacation year and a positive number of days for active bookings.");
    if (!D.vacationStatuses.includes(data.status)) throw Error("Choose a vacation status.");
    const bookings = leave.bookings ??= structuredClone(D.vacationBookings(s));
    const old = id && bookings.find(b => b.id === id);
    if (id && !old) throw Error("This booking could not be found. Reopen the vacation tracker.");
    const record = { id: id || D.uid(), year, fromDate: data.from, toDate: data.through,
      totalDays, hours: old && old.totalDays === totalDays ? old.hours : totalDays * 8,
      status: data.status, discussionPoint: data.name.trim() || "Vacation", notes: data.notes.trim() };
    if (old) Object.assign(old, record);
    else bookings.push(record);
  }, allowance ? "Allowance saved." : "Vacation saved.", () => { vacationYear = year; closeDialog(); renderVacation(); });
}

function showOriginalRecords(records) {
  const rows = (headings, items) => reportTable(headings, items.map(values =>
    "<tr>" + values.map(v => "<td>" + esc(v) + "</td>").join("") + "</tr>").join(""));
  const section = (label, content) => "<details><summary>" + esc(label) + "</summary>" + content + "</details>";
  const drafts = records.unposted.map(e => [e.date, e.client, [e.start, e.end].filter(Boolean).join("–"), e.notes]);
  const years = records.vacationYears.slice().sort((a, b) => b.year - a.year);
  $("#original-records-body").innerHTML =
    "<p>These records are kept separately from recorded time.</p>" +
    section("Unposted time entries (" + drafts.length + ")", rows(["Date", "Company", "Time", "Notes"], drafts)) +
    years.map(y => {
      const bookings = records.vacationBookings.filter(b => b.year === y.year);
      const holidays = records.statHolidays.filter(h => h.year === y.year);
      return section(y.year + " · " + bookings.length + " vacation bookings · " + holidays.length + " holidays",
        "<p>Vacation entitlement · " + esc(y.vacationDays) + " days</p>" +
        rows(["From", "Through", "Vacation booking", "Status", "Days", "Notes"],
          bookings.map(b => [b.fromDate, b.toDate, b.discussionPoint, b.status, b.totalDays, b.notes])) +
        rows(["Holiday date", "Original name", "Worked"], holidays.map(h => [h.date, h.name, h.worked ? "Yes" : "No"])));
    }).join("");
}

function renderCompanyReport() {
  const { client, from, through, valid } = reportSelection();
  const output = $("#report-result");
  const originalRecords = $("#original-records");
  if (originalRecords) originalRecords.hidden = !workspace.originalTracker || Boolean(client);
  output.classList.toggle("single-company", Boolean(client && valid));
  $("#report-error").textContent = valid ? "" : "Choose a start date on or before the end date.";
  renderReportPeriod();
  if (!valid) {
    output.innerHTML = "";
    return;
  }
  const report = D.companyReport(workspace, client?.id, from, through);
  const metric = (label, minutes) =>
    "<div><small>" + label + "</small><strong>" + esc(D.hours(minutes)) + "</strong></div>";
  const range = [from, through]
    .map((date) => dateText(date, { month: "short", day: "numeric", year: "numeric" }))
    .join(" – ");
  const heading =
    '<div class="panel-head"><div><h2>' +
    esc(client?.name || "All companies") +
    '</h2><small class="muted">' +
    esc(range) +
    "</small></div>" +
    (client
      ? '<div class="report-actions">' +
        button("report-print", "Print / PDF") +
        button("report-excel", "Download Excel") +
        "</div>"
      : "") +
    "</div>";
  let table;
  if (client) {
    table = report.rows.length
      ? reportTable(
          ["Date", "Engagement / task", "Work notes", "Time", "Billable"],
          report.rows
            .map(
              ({ entry, engagement, task, planned }) =>
                "<tr" +
                (planned ? ' class="planned"' : "") +
                "><td>" +
                esc(entry.date) +
                (planned ? "<br><small>Planned</small>" : "") +
                "</td><td><strong>" +
                esc(task.name) +
                "</strong><br><small>" +
                esc(engagement.name) +
                '</small></td><td class="report-note">' +
                esc(reportNote(entry)) +
                "</td><td>" +
                esc(D.hours(entry.minutes)) +
                "</td><td>" +
                (entry.billable ? "Yes" : "No") +
                "</td></tr>",
            )
            .join(""),
        )
      : empty("No recorded time for this company in this period.");
  } else {
    table = report.groups.length
      ? reportTable(
          ["Company", "Entries", "Recorded", "Billable", "Non-billable", ...(report.planned ? ["Planned"] : [])],
          report.groups
            .map(
              ({ client, minutes, billable, planned, count }) =>
                "<tr><td>" +
                button("report-company", client.name, "text-button", client.id) +
                "</td><td>" +
                count +
                "</td><td>" +
                esc(D.hours(minutes)) +
                "</td><td>" +
                esc(D.hours(billable)) +
                "</td><td>" +
                esc(D.hours(minutes - billable)) +
                "</td>" +
                (report.planned ? "<td>" + esc(D.hours(planned)) + "</td>" : "") +
                "</tr>",
            )
            .join(""),
        )
      : empty("No recorded time in this period.");
  }
  output.innerHTML =
    '<section class="panel ledger report-ledger">' +
    heading +
    '<div class="report-stats">' +
    metric("Recorded", report.minutes) +
    metric("Billable", report.billable) +
    metric("Non-billable", report.minutes - report.billable) +
    (report.planned ? metric("Planned", report.planned) : "") +
    "</div>" +
    (report.planned
      ? '<p class="report-planned-note">Planned time is dated after today. It is listed, and joins the totals once its day arrives.</p>'
      : "") +
    table +
    "</section>";
}

let workbookLibrary;
function loadWorkbookLibrary() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (!workbookLibrary)
    workbookLibrary = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/xlsx.js";
      script.onload = () => resolve(window.XLSX);
      script.onerror = () => {
        workbookLibrary = null;
        reject(Error("Could not load the Excel exporter. Try again."));
      };
      document.head.append(script);
    });
  return workbookLibrary;
}

async function exportCompanyReport(action) {
  const { client, from, through, valid } = reportSelection();
  if (pageName !== "reports" || !client || !valid) return;
  if (action === "report-print") {
    const original = document.title;
    document.title = client.name + " — Time report " + from + " to " + through;
    window.addEventListener(
      "afterprint",
      () => {
        document.title = original;
      },
      { once: true },
    );
    window.print();
    return;
  }
  const report = D.companyReport(workspace, client.id, from, through);
  try {
    const xlsx = await loadWorkbookLibrary();
    const columns = ["Date", "Engagement", "Task", "Start", "End", "Break (minutes)"];
    const cells = ({ entry, engagement, task }) => [
      entry.date,
      engagement.name,
      task.name,
      entry.start != null ? D.clock(entry.start) : "",
      entry.end != null ? D.clock(entry.end) : "",
      entry.breakMinutes || 0,
    ];
    const head = [["Time report", client.name], ["From", from, "Through", through], []];
    const recorded = report.rows.filter((row) => !row.planned),
      planned = report.rows.filter((row) => row.planned);
    const data = [
      ...head,
      [...columns, "Recorded hours", "Billable hours", "Work notes", "Billable"],
      ...recorded.map((row) => [
        ...cells(row),
        row.entry.minutes / 60,
        row.entry.billable ? row.entry.minutes / 60 : 0,
        reportNote(row.entry),
        row.entry.billable ? "Yes" : "No",
      ]),
      ["Total", "", "", "", "", "", report.minutes / 60, report.billable / 60, "", ""],
    ];
    const sheet = xlsx.utils.aoa_to_sheet(data);
    sheet["!cols"] = [12, 25, 25, 8, 8, 16, 17, 17, 50, 10].map((wch) => ({ wch }));
    for (let row = 5; row <= data.length; row++) for (const col of ["G", "H"]) sheet[col + row].z = "0.00";
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, sheet, "Time report");
    if (planned.length) {
      // Planned time has its own sheet, so the report's totals hold only work already done.
      const later = [
        ...head,
        [...columns, "Planned hours", "Work notes", "Billable"],
        ...planned.map((row) => [...cells(row), row.entry.minutes / 60, reportNote(row.entry), row.entry.billable ? "Yes" : "No"]),
        ["Total", "", "", "", "", "", report.planned / 60, "", ""],
      ];
      const plan = xlsx.utils.aoa_to_sheet(later);
      plan["!cols"] = [12, 25, 25, 8, 8, 16, 17, 50, 10].map((wch) => ({ wch }));
      for (let row = 5; row <= later.length; row++) plan["G" + row].z = "0.00";
      xlsx.utils.book_append_sheet(workbook, plan, "Planned");
    }
    const name = client.name.replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").trim() || "Company";
    xlsx.writeFile(workbook, name + " - " + from + " to " + through + ".xlsx");
  } catch (error) {
    notice(error.message || "The Excel file could not be created.");
  }
}
