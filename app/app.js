"use strict";
const D = window.Daybook;
const $ = (selector) => document.querySelector(selector);
const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch],
  );
const paths = {
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  calendar: "M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16",
  plus: "M12 5v14 M5 12h14",
  book: "M5 3h14v18H5z M9 3v18",
  guide: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1zm0 0v14",
  chart: "M4 18v-5 M10 18V5 M16 18V9 M21 20H2",
  sun: "M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2",
  target: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0z",
  menu: "M3 6h18 M3 12h18 M3 18h18",
  pin: "m14 3 7 7-3 1-3 5-2 1-2-2-6 6 6-6-3-3 6-5z",
  list: "M8 6h13 M8 12h13 M8 18h13 M3 6h1 M3 12h1 M3 18h1",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0z M12 6v6l4 2",
  play: "m7 4 12 8-12 8z",
  stop: "M6 6h12v12H6z",
  close: "m5 5 14 14 M19 5 5 19",
  refresh: "M20 7v5h-5 M4 17v-5h5 M5 9a7 7 0 0 1 12-4l3 4 M4 15l3 4a7 7 0 0 0 12-4",
  edit: "m4 16 11-11 4 4L8 20H4z M13 7l4 4",
  laptop: "M4 4h16v13H4z M2 20h20",
  settings: "M4 6h6m5 0h5 M4 12h2m5 0h9 M4 18h10m5 0h1 M10 4h4v4h-4z M6 10h4v4H6z M14 16h4v4h-4z",
  layers: "m3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  archive: "M4 9h16v11H4z M3 4h18v5H3z M9 13h6",
};
const icon = (name) =>
  '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[name] +
  '"/></svg>';
const button = (action, label, cls = "subtle", id = "") =>
  '<button type="button" class="' +
  cls +
  '" data-action="' +
  action +
  '" data-id="' +
  esc(id) +
  '">' +
  esc(label) +
  "</button>";
const ib = (action, label, symbol, id = "", cls = "icon-button") =>
  '<button type="button" class="' +
  cls +
  '" title="' +
  esc(label) +
  '" aria-label="' +
  esc(label) +
  '" data-action="' +
  action +
  '" data-id="' +
  esc(id) +
  '">' +
  icon(symbol) +
  "</button>";
const opt = (v, label, selected) =>
  '<option value="' + esc(v) + '"' + (v === selected ? " selected" : "") + ">" + esc(label) + "</option>";
const field = (label, control) => '<label class="field">' + esc(label) + control + "</label>";
// Times are typed and shown on a 24-hour clock: 13:00, 1300 or 9:30.
const clockAttrs = 'required inputmode="numeric" maxlength="5" placeholder="13:00" pattern="([01]?[0-9]|2[0-3]):?[0-5][0-9]"';
function clock24(value) {
  const m = /^([01]?\d|2[0-3]):?([0-5]\d)$/.exec(String(value || "").trim());
  if (!m) throw Error("Enter times on a 24-hour clock, such as 09:30 or 13:00.");
  return m[1].padStart(2, "0") + ":" + m[2];
}
const input = (name, value, type = "text", attrs = "") =>
  '<input name="' + name + '" type="' + type + '" value="' + esc(value) + '" ' + attrs + ">";
const select = (name, options) => '<select name="' + name + '">' + options + "</select>";
const two = (a, b) => '<div class="two">' + a + b + "</div>";
const hint = (text) => '<p class="hint">' + esc(text) + "</p>";
const empty = (text) => '<p class="empty">' + esc(text) + "</p>";
const tone = (c) => "var(--" + (D.colors.includes(c?.color) ? c.color : "pine") + ")";
const dateText = (date, options) => new Date(date + "T12:00:00").toLocaleDateString("en-US", options);

let workspace,
  revision,
  outlookAvailable = false,
  scope = "",
  selectedDate = D.day(),
  meetings = [],
  calendarList = [],
  own = new Set(),
  calendarStatus = "Checking calendar…",
  calendarRead = "";
const pageFromUrl = () => ({ "#calendar": "calendar", "#reports": "reports", "#vacation": "vacation", "#setup": "setup" })[location.hash] || "daily";
let pageName = pageFromUrl();
function navigatePage(name) {
  if (name !== pageName) history.pushState(null, "", name === "daily" ? location.href.split("#")[0] : "#" + name);
  pageName = name;
}
const timerPicks = new Map();
let view = null,
  saving = false,
  pollSeq = 0,
  noticeTimeout,
  lastDay = D.day();
const form = $("#form"),
  dialog = $("#dialog");
function notice(message) {
  $("#notice").textContent = message;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => {
    $("#notice").textContent = "";
  }, 5500);
}
async function load() {
  ({ workspace, revision, outlookAvailable = false } = await daybookStore.load());
}
function change(edit, message, after) {
  return persist(() => {
    const next = structuredClone(workspace);
    edit(next);
    return next;
  }, message, after);
}
async function persist(makeNext, message, after) {
  if (saving) return;
  saving = true;
  try {
    const next = makeNext();
    const result = await daybookStore.save(revision, next);
    workspace = next;
    revision = result.revision;
    render();
    after?.();
    if (message) notice(message);
  } catch (e) {
    if (e.status === 409) {
      await load();
      closeDialog();
      render();
      void checkCalendar();
    }
    if (dialog.open) $("#form-error").textContent = e.message;
    else notice(e.message);
  } finally {
    saving = false;
  }
}
async function checkCalendar() {
  const seq = ++pollSeq;
  try {
    const result = await daybookStore.calendar(workspace);
    if (seq !== pollSeq) return;
    meetings = D.keepUnread(meetings, result);
    calendarRead = D.clock(Date.now());
    calendarList = mergeCalendars(result.calendars || []);
    own = D.ownAddresses(meetings);
    calendarStatus =
      result.source +
      " · Checked " +
      calendarRead;
  } catch (e) {
    if (seq !== pollSeq) return;
    // One missed check does not empty the list: the meetings already read stay until the next good one.
    calendarStatus = (calendarRead ? "Showing meetings read at " + calendarRead + ". " : "") + (e.message || "Calendar unavailable.");
  }
  if (workspace) {
    renderMeetings();
    renderEntries(workspace.entries.filter((e) => e.date === selectedDate && scoped(e.task)));
    if (pageName === "calendar") renderCalendar();
  }
}
// Two Outlook accounts can show a calendar under the same name. They share one default, so they are listed once.
function mergeCalendars(list) {
  const byLabel = new Map();
  for (const c of list) {
    const seen = byLabel.get(c.label);
    if (!seen) byLabel.set(c.label, { ...c });
    else Object.assign(seen, { meetings: seen.meetings + c.meetings, failed: seen.failed && c.failed,
      left: Object.fromEntries([...new Set([...Object.keys(seen.left || {}), ...Object.keys(c.left || {})])]
        .map((k) => [k, (seen.left?.[k] || 0) + (c.left?.[k] || 0)])) });
  }
  return [...byLabel.values()];
}
const currentClient = () => workspace.clients.find((c) => c.id === scope);
const scoped = (task) => !scope || D.context(workspace, task).client?.id === scope;
const predictedTask = (m) => D.suggestedTask(workspace, m);
const meetingById = (id) => meetings.find((m) => m.id === id);
const taskLabel = (id) => {
  const c = D.context(workspace, id);
  return c.client.name + " / " + c.engagement.name + " / " + c.task.name;
};
// Every active task, labelled with its client, engagement and billing default.
const taskChoices = (selected) =>
  D.activeTasks(workspace)
    .map((t) => opt(t.id, taskLabel(t.id) + (D.context(workspace, t.id).engagement.billable ? " · billable" : " · not billable"), selected))
    .join("");
// How Outlook marks a meeting, where that says something about whether to record it.
const meetingMarks = (m) => [m.unanswered && "Not answered", m.away && "Out of office", m.free && "Free",
  m.end === m.start && "No length in Outlook"].filter(Boolean);
const meetingLine = (m) =>
  [D.meetingTimes(m), (m.calendars || [m.calendar]).filter(Boolean).join(", "),
    m.attendees?.length ? m.attendees.length + (m.attendees.length === 1 ? " attendee" : " attendees") : "",
    ...meetingMarks(m)]
    .filter(Boolean).join(" · ");
function render() {
  const s = workspace;
  if (scope && (!currentClient() || currentClient().archived)) scope = "";
  const client = currentClient(),
    today = selectedDate === D.day();
  const reporting = pageName === "reports", calendar = pageName === "calendar";
  const vacation = pageName === "vacation", setup = pageName === "setup";
  const showScope = pageName === "daily" || calendar;
  $("#daily-page").hidden = pageName !== "daily";
  $("#report-page").hidden = !reporting;
  $("#calendar-page").hidden = !calendar;
  $("#vacation-page").hidden = !vacation;
  $("#setup-page").hidden = !setup;
  for (const name of ["calendar", "daily", "reports", "vacation", "setup"]) {
    const nav = $("#" + name + "-nav");
    nav.classList.toggle("active", pageName === name);
    nav.ariaCurrent = pageName === name ? "page" : null;
  }
  $("#all-clients").classList.toggle("active", showScope && !scope);
  $(".date-btn").hidden = !showScope;
  $("#clients").innerHTML = s.clients
    .filter((c) => !c.archived)
    .map(
      (c) =>
        '<button class="nav-row ' +
        (showScope && scope === c.id ? "active" : "") +
        '" data-action="scope" data-id="' +
        esc(c.id) +
        '"><i class="dot" style="background:' +
        tone(c) +
        '"></i><span>' +
        esc(c.name) +
        "</span></button>",
    )
    .join("");
  if (setup) {
    $("#crumb").textContent = "Workspace setup";
    return;
  }
  if (vacation) {
    $("#crumb").textContent = "Vacation tracker";
    return renderVacation();
  }
  if (reporting) {
    $("#crumb").textContent = "Company reports";
    renderCompanyOptions($("#report-client").value);
    renderCompanyReport();
    return;
  }
  placeDayPanels(calendar ? "calendar" : "daily");
  $("#crumb").textContent = calendar ? "Calendar" : client?.name || "All clients";
  $("#day-label").textContent = client ? "Client workspace" : "Daily workspace";
  $("#title").textContent = client?.name || dateText(selectedDate, { weekday: "long", month: "long", day: "numeric" });
  $("#date-label").textContent = dateText(selectedDate, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (calendar) {
    renderCalendar();
    renderTimer(s, today ? client : null);
    tick();
    renderMeetings();
    renderEntries(s.entries.filter((e) => e.date === selectedDate && scoped(e.task)));
    return;
  }
  $("#scope-details").textContent = client
    ? s.engagements
        .filter((e) => e.client === scope && !e.archived)
        .map((e) => {
          const used = s.entries
            .filter(
              (x) =>
                x.date.slice(0, 7) === selectedDate.slice(0, 7) &&
                D.context(s, x.task).engagement?.id === e.id,
            )
            .reduce((n, x) => n + x.minutes, 0);
          return e.name + " · " + D.hours(used) + (e.budget ? " of " + e.budget + "h" : "") + " this month";
        })
        .join("  /  ")
    : "";
  const daily = s.entries.filter((e) => e.date === selectedDate);
  const total = daily.reduce((n, e) => n + e.minutes, 0),
    target = s.settings.target;
  $("#coverage-title").textContent = scope ? "Daily coverage · all clients" : "Daily coverage";
  const ahead = D.isPlanned({ date: selectedDate });
  $("#recorded").textContent = D.hours(total);
  $("#recorded-unit").textContent = ahead ? "planned" : "recorded";
  $("#target").textContent = D.hours(target) + " target";
  $("#remaining").textContent =
    total > target ? D.hours(total - target) + " over target" : D.hours(target - total) + " remaining";
  const totals = s.clients
    .map((c) => ({
      c,
      mins: daily.filter((e) => D.context(s, e.task).client?.id === c.id).reduce((n, e) => n + e.minutes, 0),
    }))
    .filter((x) => x.mins > 0);
  $("#bar").innerHTML = totals
    .map(
      (x) =>
        '<i style="background:' +
        tone(x.c) +
        ";width:" +
        (x.mins / Math.max(total, target)) * 100 +
        '%"></i>',
    )
    .join("");
  $("#bar").setAttribute("aria-label", D.hours(total) + " of " + D.hours(target) + (ahead ? " planned" : " recorded"));
  $("#legend").innerHTML =
    totals
      .map((x) => '<span><i style="background:' + tone(x.c) + '"></i>' + esc(x.c.name) + "</span>")
      .join("") + (total < target ? '<span><i style="border:1px solid #91ad9c"></i>' + (ahead ? "Unplanned" : "Unlogged") + "</span>" : "");
  const pins = D.activeTasks(s).filter((t) => t.pinned && scoped(t.id));
  $("#pins").innerHTML =
    pins
      .map((t) => {
        const c = D.context(s, t.id).client,
          running = s.timer?.task === t.id;
        return (
          '<div class="task-row"><div class="task-left"><div class="task-tile" style="--tone:' +
          tone(c) +
          '">' +
          icon("layers") +
          '</div><div class="row-block"><strong>' +
          esc(t.name) +
          "</strong><small>" +
          esc(c.name) +
          "</small></div></div>" +
          ib(
            running ? "stop" : "start",
            (running ? "Stop " : "Start ") + t.name,
            running ? "stop" : "play",
            t.id,
            "play",
          ) +
          "</div>"
        );
      })
      .join("") || empty("Pin a task in Manage to start it here.");
  renderTimer(s, client);
  $("#quick-entry").className = client ? "subtle" : "primary";
  tick();
  renderMeetings();
  renderEntries(daily.filter((e) => scoped(e.task)));
}
function renderTimer(s, client) {
  const running = s.timer && D.context(s, s.timer.task);
  let html = "";
  if (running) {
    html =
      '<div class="timer-live"><i class="running-dot"></i><div class="row-block"><strong>' +
      esc(running.client.name) +
      "</strong><small>" +
      esc(running.task.name) +
      '</small></div><span class="timer-clock"></span>' +
      button("timer-edit", "Adjust", "text-button") +
      button("stop", "End timer", "primary") +
      "</div>";
  }
  if (client && running?.client.id !== client.id) {
    const { tasks, preferred } = D.clientTimerTasks(s, client.id);
    const picked = tasks.find((t) => t.id === timerPicks.get(client.id)) || preferred;
    const label = (t) => D.context(s, t.id).engagement.name + " / " + t.name;
    const control =
      tasks.length > 1
        ? '<select id="timer-task" aria-label="Timer task">' +
          tasks.map((t) => opt(t.id, label(t), picked.id)).join("") +
          "</select>"
        : '<span class="timer-task-name">' + esc(picked ? label(picked) : "General work") + "</span>";
    html +=
      '<div class="timer-ready"><div class="timer-choice"><strong>Task</strong>' +
      control +
      "</div>" +
      button("start-client", running ? "Switch timer" : "Start timer", "primary", client.id) +
      "</div>";
  }
  $("#timer").innerHTML = html;
}
function tick() {
  if (!workspace?.timer || !$(".timer-clock")) return;
  const seconds = Math.max(0, Math.floor((Date.now() - workspace.timer.started) / 1000));
  $(".timer-clock").textContent = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}
// Meetings waiting on other days: a total, a Next button to work back through them, and the most recent days.
// The Calendar page marks those days on the grid instead, so there it is only the total.
function backlog(others, shown) {
  if (!others.size) return "";
  const dates = [...others.keys()].sort().reverse();
  const total = [...others.values()].reduce((a, b) => a + b, 0);
  const next = dates.find((x) => x < selectedDate) || dates[0];
  const short = (x) => dateText(x, { month: "short", day: "numeric" });
  if (pageName === "calendar")
    return '<div class="pending-dates"><p class="pending-summary">' +
      esc(total + (shown ? " more" : "") + (total === 1 ? " meeting" : " meetings") + " waiting on other days, back to " +
        short(dates.at(-1)) + ". Days with meetings to record are marked on the calendar.") + "</p></div>";
  const dateButton = (x) => button("pending-date", short(x) + " (" + others.get(x) + ")", "text-button", x);
  return '<div class="pending-dates"><p class="pending-summary"><span>' +
    esc(total + (shown ? " more" : "") + (total === 1 ? " meeting" : " meetings") + " waiting on other days, back to " +
      short(dates.at(-1))) + "</span>" +
    button("pending-date", "Next: " + short(next), "subtle", next) + "</p>" +
    '<div class="pending-list">' + dates.slice(0, 5).map(dateButton).join("") + "</div>" +
    (dates.length > 5 ? '<details class="pending-more"><summary>All ' + dates.length + " days</summary>" +
      '<div class="pending-list">' + dates.slice(5).map(dateButton).join("") + "</div></details>" : "") +
    "</div>";
}
function renderMeetings() {
  const s = workspace;
  const pending = D.pendingMeetings(s, meetings, scope);
  const rows = pending.filter((m) => m.date === selectedDate).sort((a, b) => a.start.localeCompare(b.start));
  const others = new Map();
  for (const m of pending) if (m.date !== selectedDate) others.set(m.date, (others.get(m.date) || 0) + 1);
  $("#meetings").innerHTML =
    (rows
      .map((m) =>
        '<div class="meeting-row"><div class="row-block"><strong>' +
        esc(m.title) +
        "</strong><small>" +
        esc([D.meetingTimes(m), D.context(s, predictedTask(m)).client?.name || "Choose client", ...meetingMarks(m)].join(" · ")) +
        '</small></div><div class="meeting-actions">' +
        button("review", "Skip…", "text-button", m.id) +
        button("record", "Record", "review", m.id) +
        "</div></div>",
      )
      .join("") || empty("Nothing waiting to be recorded for this date.")) +
    backlog(others, rows.length);
  $("#calendar-status").textContent = calendarStatus;
}
function renderEntries(rows) {
  $("#entry-count").textContent = rows.length + (rows.length === 1 ? " entry" : " entries");
  if (!rows.length) {
    $("#entries").innerHTML = empty("Your saved time will appear here.");
    return;
  }
  $("#entries").innerHTML =
    '<table><thead><tr><th>Task / note</th><th>Client</th><th class="source-col">Source</th><th>Duration</th></tr></thead><tbody>' +
    [...rows]
      .reverse()
      .map((e) => {
        const { task, client } = D.context(workspace, e.task);
        const changed = (e.refs || []).some((ref) => {
          const m = meetings.find((x) => x.id === ref.id);
          return m && D.fingerprint(m) !== ref.fingerprint;
        });
        return (
          '<tr><td><div class="row-block"><strong>' +
          esc(task.name) +
          "</strong><small" +
          (changed ? ' class="warning"' : "") +
          ">" +
          esc(
            changed
              ? "Calendar changed since confirmation"
              : e.note || (e.start != null ? D.clock(e.start) + "–" + D.clock(e.end) : "Duration entry"),
          ) +
          '</small></div></td><td><span class="client-tag"><i style="background:' +
          tone(client) +
          '"></i>' +
          esc(client.name) +
          '</span></td><td class="source-col muted">' +
          esc(e.source) +
          '</td><td><button class="entry-edit duration" data-action="edit" data-id="' +
          esc(e.id) +
          '" aria-label="Edit ' +
          esc(task.name) +
          ' entry">' +
          esc(D.hours(e.minutes)) +
          icon("edit") +
          "</button>" +
          (pageName === "calendar" ? button("cal-copy", "Copy", "text-button calendar-entry-copy", e.id) : "") +
          "</td></tr>"
        );
      })
      .join("") +
    "</tbody></table>";
}
function closeDialog() {
  dialog.close();
  view = null;
}
function modal(type, title, html, submitText, extra = "") {
  view = { type };
  $("#dialog-title").textContent = title;
  $("#fields").innerHTML = html;
  $("#form-error").textContent = "";
  $("#actions").innerHTML =
    extra +
    button("close", submitText ? "Cancel" : "Done") +
    (submitText ? '<button type="submit" class="primary">' + esc(submitText) + "</button>" : "");
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function settings() {
  const s = workspace.settings;
  modal(
    "settings",
    "Workspace settings",
    field("Daily time target", input("target", D.hours(s.target), "text", 'required placeholder="7h 30m"')) +
      field(
        "Open the workspace to",
        select(
          "home",
          opt("", "All clients", s.home) +
            workspace.clients
              .filter((c) => !c.archived)
              .map((c) => opt(c.id, c.name, s.home))
              .join(""),
        ),
      ) +
      two(field("Holidays: country", select("holidayCountry", "")), field("State or province", select("holidayRegion", ""))) +
      hint("Holidays appear on the calendar and in the vacation tracker. Canada shows each province’s statutory holidays. The United States shows the days state offices close; private employers there set their own.") +
      hint("Calendars, and the client each one goes to, are under Calendar sources."),
    "Save settings",
    button("sources", "Calendar sources", "text-button"),
  );
  const chosen = D.holidayRegion(workspace);
  const countries = form.elements.holidayCountry, regions = form.elements.holidayRegion;
  countries.innerHTML = opt("", "Don’t show holidays") +
    D.holidayCountries.map((c) => opt(c.code, c.name, chosen?.country.code)).join("");
  function listRegions() {
    const country = D.holidayCountries.find((c) => c.code === countries.value);
    regions.innerHTML = opt("", country ? "Choose a " + country.division : "No country chosen") +
      (country?.regions || []).map((r) => opt(r.code, r.name, chosen?.code)).join("");
    regions.disabled = !country;
    regions.required = Boolean(country);
  }
  countries.addEventListener("change", listRegions);
  listRegions();
}
// Calendar sources: where meetings come from, whether each calendar is included, and the client it suggests.
const outlookOn = () => outlookAvailable && workspace.settings.outlook;
function calendarSources() {
  const s = workspace.settings;
  const count = calendarList.length;
  modal(
    "calendars",
    "Calendar sources",
    field(
      "Read meetings from",
      select(
        "outlook",
        opt("sample", "Sample calendar", s.outlook ? "" : "sample") +
          (outlookAvailable ? opt("outlook", "Classic Outlook on this PC", s.outlook ? "outlook" : "") : ""),
      ),
    ) +
      (outlookOn()
        ? hint(count
            ? "Daybook found " + count + (count === 1 ? " calendar" : " calendars") + " in classic Outlook at the last check."
            : calendarStatus) +
          hint("To add a calendar, add its account to classic Outlook, or create the calendar inside one of your accounts. Then choose Check Outlook now. It appears below, even before it holds a meeting.")
        : hint(outlookAvailable
            ? "Choose Classic Outlook on this PC to read your own calendars. Requires a signed-in classic Outlook profile on Windows."
            : "This edition shows sample meeting suggestions. Your recorded entries appear on the calendar as you save them.")) +
      matchingFields() +
      (outlookOn()
        ? hint("Daybook reads meetings from the last 31 days through today, when the workspace opens and every minute while it is open. Meetings later today can be added in an entry, and join Not yet recorded once they start. Invitations you have not answered, and items shown as free or out of office, are offered and marked. An out-of-office item is skipped when meetings on your other included calendars cover at least half of its time. Left out: holiday and birthday calendars, and meetings that are all-day, private, declined, cancelled, answered as tentative or run past midnight.")
        : ""),
    "Save calendar sources",
    outlookOn() ? button("sources-refresh", "Check Outlook now", "text-button") : "",
  );
  Object.assign(view, matchingLists());
}
function matchingLists() {
  const keys = Object.keys(workspace.rules);
  const calendars = new Set(keys.filter((k) => /^(calendar|exclude):/.test(k)).map((k) => k.slice(k.indexOf(":") + 1)));
  for (const c of calendarList) calendars.add(c.label);
  for (const m of meetings) for (const c of m.calendars || (m.calendar ? [m.calendar] : [])) calendars.add(c);
  return {
    calendars: [...calendars].sort(),
  };
}
// What the last check found in one calendar.
function calendarFound(label) {
  if (!outlookOn() || !calendarList.length) return "";
  const found = calendarList.find((c) => c.label === label);
  if (!found) return "Not in Outlook at the last check.";
  if (found.failed) return "Outlook could not read this calendar at the last check.";
  const left = Object.entries(leftOut).filter(([k]) => found.left?.[k]).map(([k, label]) => found.left[k] + " " + label);
  const copies = meetings.filter((m) => (m.calendars || [m.calendar]).includes(label) && D.awayCopy(workspace, m, meetings))
    .map((m) => m.title.trim() + " (" + dateText(m.date, { month: "short", day: "numeric" }) + ")");
  return (found.meetings || "No") + (found.meetings === 1 ? " meeting" : " meetings") + " in the last 31 days." +
    (left.length ? " Left out: " + left.join(", ") + "." : "") +
    (copies.length ? " Skipped as copies of meetings on your other calendars: " + copies.join(", ") + "." : "");
}
// The reader's reasons for leaving an item out, in the order they are listed.
const leftOut = { private: "private", tentative: "tentative", allDay: "all-day",
  pastMidnight: "past midnight", declined: "declined", cancelled: "cancelled" };
// Whether each calendar is included, then the client each one suggests.
function matchingFields() {
  const { calendars } = matchingLists();
  if (!calendars.length) return "";
  const rule = (key) => workspace.rules[key] ?? "";
  const included = calendars.filter((c) => D.calendarIncluded(workspace, c));
  const note = (c) => (calendarFound(c) ? '<small class="field-note">' + esc(calendarFound(c)) + "</small>" : "");
  return '<fieldset class="pull"><legend>Your calendars</legend>' +
    calendars.map((c, i) => {
      const now = D.calendarIncluded(workspace, c) ? "yes" : "no";
      return field(c, select("inc" + i, opt("yes", "Include these meetings", now) + opt("no", "Don’t include these meetings", now)) + note(c));
    }).join("") +
    (included.length
      ? '<details class="pull-more"><summary>Suggested client for each calendar</summary>' +
        hint("Fills in the client when you record a meeting. You can change it each time. A recurring series you confirmed comes first, then this. Billable follows the engagement.") +
        included.map((c) => field(c, select("cal" + calendars.indexOf(c),
          opt("", "No suggestion (choose each time)", rule("calendar:" + c)) + taskChoices(rule("calendar:" + c))))).join("") +
        "</details>"
      : "") +
    "</fieldset>";
}
function saveMatching(s, data) {
  view.calendars.forEach((c, i) => {
    if (Object.hasOwn(data, "cal" + i)) s.rules["calendar:" + c] = data["cal" + i];
    if (Object.hasOwn(data, "inc" + i)) D.includeCalendar(s, c, data["inc" + i] === "yes");
  });
}
function catalog() {
  const s = workspace;
  let html =
    '<div class="manage-add">' +
    button("client-new", "+ Client") +
    button("engagement-new", "+ Engagement") +
    button("task-new", "+ Task") +
    "</div>";
  for (const c of s.clients.filter((c) => !c.archived && (pageName === "setup" || !scope || scope === c.id))) {
    html +=
      '<h3 class="manage-group">' +
      esc(c.name) +
      " " +
      ib("client-edit", "Edit " + c.name, "edit", c.id) +
      "</h3>";
    for (const e of s.engagements.filter((e) => !e.archived && e.client === c.id)) {
      html +=
        '<p class="manage-group muted">' +
        esc(e.name) +
        " " +
        ib("engagement-edit", "Edit " + e.name, "edit", e.id) +
        "</p>";
      for (const t of s.tasks.filter((t) => !t.archived && t.engagement === e.id)) {
        html +=
          '<div class="manage-row"><span>' +
          esc(t.name) +
          '</span><div class="manage-actions">' +
          button("pin", t.pinned ? "Unpin" : "Pin", "text-button", t.id) +
          ib("task-edit", "Edit " + t.name, "edit", t.id) +
          "</div></div>";
      }
    }
  }
  modal("catalog", "Clients and tasks", html, null);
}
const entityKey = { client: "clients", engagement: "engagements", task: "tasks" };
function entity(kind, id) {
  const s = workspace,
    editing = s[entityKey[kind]].find((x) => x.id === id),
    item = editing || {};
  const name = kind === "client" ? "client" : kind === "task" ? "task" : "engagement";
  let html = field(
    name[0].toUpperCase() + name.slice(1) + " name",
    input("name", item.name, "text", 'required maxlength="90" autofocus'),
  );
  if (kind === "client")
    html += field(
      "Client colour",
      select(
        "color",
        D.colors
          .map((v) =>
            opt(
              v,
              v[0].toUpperCase() + v.slice(1),
              item.color || D.colors[s.clients.length % D.colors.length],
            ),
          )
          .join(""),
      ),
    );
  if (kind === "engagement") {
    const list = s.clients.filter((c) => !c.archived && (!editing || c.id === editing.client));
    html +=
      field("Client", select("client", list.map((c) => opt(c.id, c.name, item.client || scope)).join(""))) +
      field(
        "Monthly hours budget",
        input("budget", item.budget ?? 0, "number", 'min="0" max="744" step="0.25"'),
      ) +
      field(
        "Custom entry field (optional)",
        input("field", item.field, "text", 'maxlength="70" placeholder="e.g. Site code"'),
      ) +
      '<label class="check"><input type="checkbox" name="billable" ' +
      (item.billable !== false ? "checked" : "") +
      ">Billable by default</label>";
  }
  if (kind === "task") {
    const list = s.engagements.filter(
      (e) =>
        !e.archived &&
        s.clients.some((c) => c.id === e.client && !c.archived) &&
        (!editing || e.id === editing.engagement),
    );
    const preferred = item.engagement || list.find((e) => e.client === scope)?.id;
    html +=
      field(
        "Engagement",
        select(
          "engagement",
          list
            .map((e) => opt(e.id, s.clients.find((c) => c.id === e.client).name + " / " + e.name, preferred))
            .join(""),
        ),
      ) +
      '<label class="check"><input type="checkbox" name="pinned" ' +
      (item.pinned !== false ? "checked" : "") +
      ">Pin to Today</label>";
  }
  modal(
    "entity",
    (editing ? "Edit " : "Add ") + name,
    html,
    editing ? "Save changes" : "Add " + name,
    editing ? button("archive", "Archive", "danger-text", id) : "",
  );
  Object.assign(view, { kind, id });
}
function saveEntity(s, data) {
  const { kind, id } = view,
    list = s[entityKey[kind]],
    existing = list.find((x) => x.id === id);
  const name = data.name.trim();
  if (!name) throw Error("Enter a name.");
  const item = { ...(existing || {}), id: existing?.id || D.uid(), name };
  if (kind === "client") item.color = data.color;
  if (kind === "engagement") {
    if (!data.client) throw Error("Create a client first.");
    Object.assign(item, {
      client: data.client,
      field: data.field.trim(),
      budget: Number(data.budget),
      billable: !!data.billable,
    });
  }
  if (kind === "task") {
    if (!data.engagement) throw Error("Create an engagement first.");
    Object.assign(item, { engagement: data.engagement, pinned: !!data.pinned });
  }
  if (
    list.some(
      (x) =>
        x.id !== id &&
        !x.archived &&
        x.name.toLowerCase() === name.toLowerCase() &&
        x.client === item.client &&
        x.engagement === item.engagement,
    )
  )
    throw Error("This name already exists here.");
  if (existing) Object.assign(existing, item);
  else list.push(item);
  if (kind === "client" && !existing)
    s.engagements.push({
      id: D.uid(),
      client: item.id,
      name: "General",
      budget: 0,
      field: "",
      billable: true,
    });
}

function pickerFields(data, allowNew, originalTask) {
  const s = workspace,
    historical = D.context(s, originalTask);
  const clients = s.clients.filter((c) => !c.archived || c.id === historical.client?.id);
  const choices = (list, selected, label) =>
    opt("", "Choose " + label, selected) +
    list.map((item) => opt(item.id, item.name, selected)).join("") +
    (allowNew ? opt("@new", "+ New " + label, selected) : "");
  const engagements = s.engagements.filter(
    (e) => e.client === data.client && (!e.archived || e.id === historical.engagement?.id),
  );
  const tasks = s.tasks.filter(
    (t) => t.engagement === data.engagement && (!t.archived || t.id === historical.task?.id),
  );
  let html = field("Client", select("client", choices(clients, data.client, "client")));
  if (data.client === "@new")
    html += field("New client name", input("newClient", data.newClient, "text", 'required maxlength="90"'));
  if (data.client && data.client !== "@new")
    html += field("Engagement", select("engagement", choices(engagements, data.engagement, "engagement")));
  if (data.engagement === "@new" || data.client === "@new")
    html += field(
      "New engagement name",
      input("newEngagement", data.newEngagement ?? "General", "text", 'required maxlength="90"'),
    );
  if (data.engagement && data.engagement !== "@new" && data.client !== "@new")
    html += field("Task", select("task", choices(tasks, data.task, "task")));
  if (data.task === "@new" || data.engagement === "@new" || data.client === "@new")
    html += field("New task name", input("newTask", data.newTask, "text", 'required maxlength="90"'));
  return html;
}
function resolveTask(s, data) {
  let client = s.clients.find((c) => c.id === data.client);
  let engagement = s.engagements.find((e) => e.id === data.engagement && e.client === client?.id);
  let task = s.tasks.find((t) => t.id === data.task && t.engagement === engagement?.id);
  function add(list, text, props, peers) {
    const name = String(text || "").trim();
    if (!name) throw Error("Complete the new client, engagement and task names.");
    if (peers.some((x) => !x.archived && x.name.toLowerCase() === name.toLowerCase()))
      throw Error("That name already exists. Choose it from the list.");
    const item = { id: D.uid(), name, ...props };
    list.push(item);
    return item;
  }
  if (data.client === "@new")
    client = add(
      s.clients,
      data.newClient,
      { color: D.colors[s.clients.length % D.colors.length] },
      s.clients,
    );
  if (!client) throw Error("Choose a client.");
  if (data.engagement === "@new" || data.client === "@new")
    engagement = add(
      s.engagements,
      data.newEngagement,
      { client: client.id, budget: 0, billable: true, field: "" },
      s.engagements.filter((e) => e.client === client.id),
    );
  if (!engagement) throw Error("Choose an engagement.");
  if (data.task === "@new" || data.engagement === "@new" || data.client === "@new")
    task = add(
      s.tasks,
      data.newTask,
      { engagement: engagement.id, pinned: true },
      s.tasks.filter((t) => t.engagement === engagement.id),
    );
  if (!task) throw Error("Choose a task.");
  return task;
}
function formData() {
  return Object.fromEntries(new FormData(form));
}
function defaultPick(task, fallbackClient) {
  const ctx = D.context(workspace, task);
  const client = ctx.client?.id || fallbackClient || "";
  const engagement =
    ctx.engagement?.id || workspace.engagements.find((e) => e.client === client && !e.archived)?.id || "";
  return { client, engagement, task: ctx.task?.id || "" };
}
function moveEndDate(endDate, from, to) {
  if (!endDate || endDate === from) return "";
  if (!from || !to) return endDate;
  const days = (Date.parse(endDate) - Date.parse(from)) / 86400000;
  return D.shiftDate(to, days);
}
// Meetings the entry form offers for its date, plus any this entry already holds.
function entryMeetings(d) {
  const entry = view.id && workspace.entries.find((x) => x.id === view.id);
  const linked = new Set((entry?.refs || []).map((r) => r.id));
  // Meetings later today count too: a day is often filled in before it is over.
  const pending = new Set(D.pendingMeetings(workspace, meetings, "", Infinity).map((m) => m.id));
  const client = d.client;
  const first = (m) => (D.context(workspace, predictedTask(m)).client?.id === client ? 0 : 1);
  return meetings
    .filter((m) => linked.has(m.id) || (m.date === d.date && pending.has(m.id)))
    .sort((a, b) => first(a) - first(b) || a.date.localeCompare(b.date) || a.start.localeCompare(b.start));
}
// Ticked meetings are lines in the notes: ticking adds a meeting's time and title, unticking takes it out.
// The entry's own time is left alone, except when recording a single meeting from the waiting list.
function applyMeetings(d, before = [], fillTime = false) {
  const lineOf = (id) => meetingById(id) && D.meetingNote(meetingById(id));
  const removed = before.filter((id) => !d.meetings.includes(id)).map(lineOf).filter(Boolean);
  const kept = d.note.split(/\r?\n/).filter((line) => !removed.includes(line.trim()));
  const added = d.meetings.filter((id) => !before.includes(id)).map(lineOf)
    .filter((line) => line && !kept.some((k) => k.trim() === line));
  d.note = [kept.join("\n").trim(), ...added].filter(Boolean).join("\n");
  const list = d.meetings.map(meetingById).filter(Boolean);
  if (!list.length) return;
  if (fillTime) {
    const span = D.meetingSpan(list);
    Object.assign(d, { mode: "exact", date: list[0].date, endDate: "", start: D.clock(span.start),
      // A meeting with no length leaves the end for you to fill in.
      end: span.end > span.start ? D.clock(span.end) : "",
      breakMinutes: span.breakMinutes });
  }
  // When no client was chosen on purpose, use the one the meetings map to.
  const suggested = !d.picked && list.map(predictedTask).find(Boolean);
  if (suggested) {
    const before = d.client;
    Object.assign(d, defaultPick(suggested));
    if (d.client !== before) d.clientFrom = D.context(workspace, suggested).client?.name || "";
    d.billable = workspace.engagements.find((x) => x.id === d.engagement)?.billable !== false;
  }
}
// The day's meetings sit under the notes. Meetings for the chosen client come first; the rest wait behind a link.
function pullFields(d) {
  const list = entryMeetings(d);
  view.shownMeetings = list.map((m) => m.id);
  if (!list.length)
    return '<fieldset class="pull"><legend>Add meetings to notes</legend>' +
      hint("No meetings to add for this date. Daybook reads the last 31 days through today.") + "</fieldset>";
  const clientOf = (m) => D.context(workspace, predictedTask(m)).client;
  // Until the client is chosen on purpose, the form's client is only a guess, so every meeting is shown.
  const narrowed = d.picked && d.client;
  const mine = (m) => !narrowed || d.meetings.includes(m.id) || !clientOf(m) || clientOf(m).id === d.client;
  const row = (m) => '<label class="pull-row"><input type="checkbox" name="meeting" value="' + esc(m.id) + '"' +
    (d.meetings.includes(m.id) ? " checked" : "") + '><span class="row-block"><strong>' +
    esc((m.date !== d.date ? dateText(m.date, { month: "short", day: "numeric" }) + " " : "") +
      D.meetingTimes(m) + " " + m.title + meetingMarks(m).map((x) => " (" + x.toLowerCase().replace("outlook", "Outlook") + ")").join("")) + "</strong>" +
    (narrowed && clientOf(m)?.id === d.client ? "" : "<small>" + esc(clientOf(m)?.name || "No client match") + "</small>") +
    "</span></label>";
  const first = list.filter(mine), rest = list.filter((m) => !mine(m));
  return '<fieldset class="pull"><legend>Add meetings to notes</legend>' +
    (d.clientFrom && !d.picked ? hint("Client set to " + d.clientFrom + " from the ticked meeting. Change it above if needed.") : "") +
    (first.length ? first.map(row).join("") : hint("No meetings for this client on this date.")) +
    (rest.length ? '<details class="pull-more"' + (rest.some((m) => d.meetings.includes(m.id)) ? " open" : "") +
      "><summary>Other meetings that day (" + rest.length + ")</summary>" + rest.map(row).join("") + "</details>" : "") +
    "</fieldset>";
}
function entryDialog(id, copy, meetingId) {
  const e = copy || workspace.entries.find((x) => x.id === id);
  const recent = [...workspace.entries]
    .reverse()
    .find((x) => scoped(x.task) && D.activeTasks(workspace).some((t) => t.id === x.task));
  const starter = scope && D.clientTimerTasks(workspace, scope).preferred;
  const picks = defaultPick(e?.task || recent?.task || starter?.id, scope);
  const date = copy ? selectedDate : e?.date || selectedDate;
  const data = {
    ...picks,
    date,
    endDate: e?.end != null ? moveEndDate(D.day(e.end), e.date, date) : "",
    mode: e?.start != null ? "exact" : "duration",
    minutes: e ? D.durationText(e.minutes) : "",
    note: e?.note || "",
    start: e?.start != null ? D.clock(e.start) : "09:00",
    end: e?.end != null ? D.clock(e.end) : "10:00",
    breakMinutes: e?.breakMinutes || 0,
    billable: e
      ? e.billable
      : workspace.engagements.find((x) => x.id === picks.engagement)?.billable !== false,
    custom: e?.custom || "",
    vacationStatus: copy ? "Approved" : e?.vacationStatus || e?.original?.status || "Approved",
    // An entry opened inside a client, or an existing one, keeps its client when meetings are ticked.
    picked: !!(id || copy || scope),
    meetings: copy ? [] : (e?.refs || []).map((r) => r.id),
  };
  const meeting = meetingId && meetingById(meetingId);
  if (meeting) {
    data.date = meeting.date;
    data.meetings = [meeting.id];
    data.picked = false;
    applyMeetings(data, [], true);
  }
  modal("entry", copy ? "Copy time entry" : e ? "Edit time entry" : meeting ? "Record meeting" : "Quick entry",
    "", id ? "Save changes" : "Save entry", id ? button("delete-entry", "Delete entry", "danger-text", id) : "");
  Object.assign(view, { id, data, copy });
  drawEntry();
  // Start typing the time straight away.
  const time = form.elements.minutes || form.elements.start;
  time?.focus();
  time?.select();
}
function drawEntry() {
  const d = view.data,
    e = view.copy || workspace.entries.find((x) => x.id === view.id),
    eng = workspace.engagements.find((x) => x.id === d.engagement);
  const label = (e && D.context(workspace, e.task).engagement?.id === eng?.id && e.customLabel) || eng?.field;
  $("#fields").innerHTML =
    pickerFields(d, true, e?.task) +
    two(
      field("Date", input("date", d.date, "date", "required")),
      field(
        "Time entry",
        select("mode", opt("duration", "Duration", d.mode) + opt("exact", "Start and end", d.mode)),
      ),
    ) +
    (D.isPlanned(d) ? hint("Dated after today, so this is planned time. Reports count it once its day arrives.") : "") +
    (d.mode === "duration"
      ? field("Duration", input("minutes", d.minutes, "text", 'required autocomplete="off" placeholder="1h 30m, 1:30, 1.5 or 90m"') +
          '<small class="field-note" id="duration-read" aria-live="polite"></small>')
      : two(
          field("Start", input("start", d.start, "text", clockAttrs)),
          field("End", input("end", d.end, "text", clockAttrs)),
        ) +
        two(
          field("Break in minutes", input("breakMinutes", d.breakMinutes, "number", 'required min="0" step="any"')),
          field("End date (if different)", input("endDate", d.endDate, "date")),
        )) +
    field(
      "Notes",
      '<textarea name="note" maxlength="3000" placeholder="Outcome or work completed">' +
        esc(d.note) +
        "</textarea>",
    ) +
    pullFields(d) +
    (label ? field(label, input("custom", d.custom, "text", 'maxlength="250"')) : "") +
    (D.timeOffType(workspace, e, d.task) === "Vacation" ? field("Vacation status",
      select("vacationStatus", ["Approved", "Planned", "Taken", "Cancelled"].map(x => opt(x, x, d.vacationStatus)).join(""))) : "") +
    '<label class="check"><input type="checkbox" name="billable"' +
    (d.billable ? " checked" : "") +
    ">Billable</label>" +
    (e?.original && !view.copy
      ? hint("Original tracker · " + [e.original.type, e.original.status].join(" · ") +
          (e.original.manualGrossHours != null ? " · " + e.original.manualGrossHours + " gross hours in workbook" : ""))
      : "");
  fitNote();
  readDuration();
}
// Under the duration box: how Daybook reads what has been typed so far.
function readDuration() {
  const box = form.elements.minutes,
    out = $("#duration-read");
  if (!box || !out) return;
  const text = box.value.trim(),
    minutes = D.duration(text);
  out.classList.toggle("warning", Boolean(text) && !minutes);
  out.textContent = !text
    ? ""
    : !minutes
      ? "Not a duration yet. Try 1h 30m, 1:30, 1.5 or 90m."
      : "Saves as " + D.hours(minutes) + (/^\d+$/.test(text) ? ". For hours, type " + text + "h." : ".");
}
// The notes box grows with its lines, up to part of the window, so meeting lines and typed work stay in view.
function fitNote() {
  const t = form.elements.note;
  if (!(t instanceof HTMLTextAreaElement)) return;
  t.style.height = "auto";
  t.style.height = Math.min(t.scrollHeight + 2, Math.round(innerHeight * 0.4)) + "px";
}
form.addEventListener("input", (event) => {
  if (event.target.name === "note") fitNote();
  if (event.target.name === "minutes") readDuration();
});
function entryTimestamp(date, clock, previous) {
  const stamp = D.stamp(date, clock);
  if (previous == null || D.clock(previous) !== clock) return stamp;
  if (D.day(previous) === date) return previous;
  // The form shows minutes, but timers can record fractions of a minute.
  const time = new Date(previous);
  return new Date(stamp).setSeconds(time.getSeconds(), time.getMilliseconds());
}
// Link ticked meetings to the entry and learn where their series belong.
function entryRefs(s, existing, task, pulled) {
  const shown = view.shownMeetings || [];
  const refs = (existing?.refs || []).filter((r) => !shown.includes(r.id) || pulled.meetings.includes(r.id));
  for (const id of pulled.meetings) {
    if (refs.some((r) => r.id === id)) continue;
    const m = meetingById(id);
    if (!m) throw Error("A ticked meeting is no longer in the calendar. Untick it and try again.");
    const other = D.meetEntry(s, m.id);
    if (other && other.id !== existing?.id) throw Error("“" + m.title + "” is already recorded in another entry.");
    refs.push({ id: m.id, fingerprint: D.fingerprint(m) });
    D.learnMeeting(s, m, task);
  }
  return refs;
}
function saveEntry(s, d, pulled = { meetings: [] }) {
  const task = resolveTask(s, d),
    { engagement } = D.context(s, task.id);
  const existing = s.entries.find((e) => e.id === view.id);
  const template = existing || view.copy;
  if (!/^\d{4}-\d\d-\d\d$/.test(d.date) || D.day(D.stamp(d.date, "12:00")) !== d.date)
    throw Error("Choose a valid date.");
  let minutes = D.duration(d.minutes),
    start = null,
    end = null,
    breakMinutes = 0;
  if (d.mode === "exact") {
    d.start = clock24(d.start);
    d.end = clock24(d.end);
    start = entryTimestamp(d.date, d.start, template?.start);
    end = entryTimestamp(d.endDate || d.date, d.end, template?.end);
    breakMinutes = Number(d.breakMinutes || 0);
    minutes = (end - start) / 60000 - breakMinutes;
    // Some workbook rows have an explicit duration that differs from the clock range.
    if (template?.original && template.start != null) {
      const originalEndDate = moveEndDate(D.day(template.end), template.date, d.date) || d.date;
      if (D.clock(template.start) === d.start && D.clock(template.end) === d.end &&
          originalEndDate === (d.endDate || d.date))
        minutes = template.minutes + template.breakMinutes - breakMinutes;
    }
    if (!Number.isFinite(minutes) || minutes <= 0 || breakMinutes < 0)
      throw Error("End must follow start, with a break shorter than the work period.");
  } else if (existing && existing.start == null && d.minutes === D.durationText(existing.minutes)) {
    minutes = existing.minutes;
    breakMinutes = existing.breakMinutes;
  }
  if (minutes <= 0) throw Error("Enter a duration such as 1h 30m, 1:30, 1.5 or 90m.");
  const record = {
    id: existing?.id || D.uid(),
    task: task.id,
    date: d.date,
    minutes,
    start,
    end,
    breakMinutes,
    billable: !!d.billable,
    note: d.note.trim(),
    custom: d.custom || "",
    customLabel:
      (template && D.context(s, template.task).engagement?.id === engagement.id && template.customLabel) ||
      engagement.field,
    source: existing?.source || (pulled.meetings.length ? "Calendar" : "Quick entry"),
    refs: entryRefs(s, existing, task.id, pulled),
  };
  const leaveType = D.timeOffType(s, existing, task.id);
  if (leaveType || (existing && D.timeOffType(s, existing))) record.timeOffType = leaveType;
  if (leaveType === "Vacation") record.vacationStatus = D.vacationStatuses.includes(d.vacationStatus) ? d.vacationStatus : "Approved";
  if (existing) Object.assign(existing, record);
  else s.entries.push(record);
  return record.date;
}
// A timer left running: set when the work really started and ended, or throw the timer away.
const longTimer = () => Boolean(workspace.timer) && Date.now() - workspace.timer.started >= 12 * 3600000;
function timerDialog(reason) {
  const t = workspace.timer;
  if (!t) return notice("No timer is running.");
  const { client, task } = D.context(workspace, t.task);
  const now = Date.now();
  modal("timer", "Adjust the running timer",
    '<p class="manage-group"><strong>' + esc(client.name + " / " + task.name) + "</strong></p>" +
    hint((reason ? reason + " " : "") + "Running for " + D.hours((now - t.started) / 60000) +
      ". Set when the work started and ended, then record it. Time that crosses midnight is split by day.") +
    two(field("Started on", input("startDate", D.day(t.started), "date", "required")),
      field("Start", input("start", D.clock(t.started), "text", clockAttrs))) +
    two(field("Ended on", input("endDate", D.day(now), "date", "required")),
      field("End", input("end", D.clock(now), "text", clockAttrs))),
    "Record time", button("timer-discard", "Discard timer", "danger-text"));
}
function saveTimer(s, data) {
  if (!s.timer) throw Error("The timer is no longer running.");
  const started = D.stamp(data.startDate, clock24(data.start)),
    ended = D.stamp(data.endDate, clock24(data.end));
  if (!Number.isFinite(started) || !Number.isFinite(ended) || ended <= started) throw Error("End must follow start.");
  if (ended > Date.now() + 60000) throw Error("Choose an end time that has already passed.");
  s.timer.started = started;
  D.stop(s, ended);
}
// Recording a meeting on a day that already has work adds it to one of those entries, so the day's time does
// not grow. Separate time is a choice made here, or what Record does on a day with no work recorded.
function recordMeeting(id) {
  const m = meetingById(id);
  if (!m) return notice("This meeting is no longer in the calendar.");
  const candidates = D.meetingEntries(workspace, m);
  if (!candidates.length) return entryDialog("", null, id);
  modal("meeting", "Record meeting", "", "Add to entry", button("record-separate", "Record as separate time", "subtle", id));
  Object.assign(view, { id, meeting: m, candidates, data: { link: candidates[0].id } });
  drawMeeting();
}
// Skipping a meeting: dismiss it, or ignore its series.
function skipMeeting(id) {
  const m = meetingById(id);
  if (!m) return notice("This meeting is no longer in the calendar.");
  modal("skip", "Skip meeting", meetingSummary(m) +
    (m.series ? hint("Always ignore this series hides every future occurrence too.") : ""), "",
    button("dismiss", "Dismiss", "danger-text", id) +
    (m.series ? button("ignore-series", "Always ignore this series", "danger-text", m.series) : ""));
}
const meetingSummary = (m) =>
  '<p class="manage-group"><strong>' + esc(m.title) + "</strong></p>" +
  hint(dateText(m.date, { weekday: "short", month: "short", day: "numeric" }) + " · " + meetingLine(m)) +
  (D.meetingPeople(m, own) ? hint(D.meetingPeople(m, own)) : "");
function drawMeeting() {
  const { data: d, meeting: m, candidates } = view;
  const [a, b] = D.meetingRange(m);
  const entry = candidates.find((e) => e.id === d.link);
  const covered = entry.start != null && D.overlap(a, b, entry.start, entry.end);
  const theirs = D.context(workspace, predictedTask(m)).client, client = D.context(workspace, entry.task).client;
  $("#fields").innerHTML = meetingSummary(m) +
    (theirs && theirs.id !== client.id ? '<p class="field-note warning">' + esc("Suggested client: " + theirs.name + ". This entry is for " + client.name +
      ", so adding the meeting puts its title in the notes for " + client.name + ".") + "</p>" : "") +
    field("Add to", select("link", candidates.map((e) => {
      const ctx = D.context(workspace, e.task);
      return opt(e.id, (e.start != null ? D.clock(e.start) + "–" + D.clock(e.end) + " · " : "") + D.hours(e.minutes) + " · " +
        ctx.client.name + " / " + ctx.task.name, d.link);
    }).join(""))) +
    hint("Adds the meeting as a line in that entry’s notes. The entry stays at " + D.hours(entry.minutes) + ".") +
    hint(covered
      ? "The meeting falls within this entry’s hours. Separate time is added on top, so those hours count twice."
      : "If the meeting was extra work, choose Record as separate time. That adds its time to the day.");
}
// Ticked meetings are a multi-value field that formData() would collapse.
function pulledFields() {
  return { meetings: new FormData(form).getAll("meeting") };
}
function captureFields() {
  const d = view.data,
    data = formData();
  Object.assign(d, data);
  if (view.type === "entry") d.billable = !!data.billable;
  if (view.type === "entry") d.meetings = pulledFields().meetings;
}
form.addEventListener("change", (event) => {
  const name = event.target.name;
  if (name === "start" || name === "end") {
    try { event.target.value = clock24(event.target.value); } catch {}
  }
  if (!["entry", "meeting"].includes(view?.type)) return;
  if (view.type === "entry" && name === "date" && event.target.value) {
    const endDate = form.elements.endDate;
    const moved = moveEndDate(endDate ? endDate.value : view.data.endDate, view.data.date, event.target.value);
    if (endDate) endDate.value = moved;
    view.data.endDate = moved;
    view.data.date = event.target.value;
    // The meetings offered follow the date; meetings on another date drop out, with their note lines,
    // unless the entry already holds them.
    captureFields();
    const before = view.data.meetings;
    const held = new Set((workspace.entries.find((x) => x.id === view.id)?.refs || []).map((r) => r.id));
    view.data.meetings = before.filter((id) => held.has(id) || meetingById(id)?.date === view.data.date);
    applyMeetings(view.data, before);
    return drawEntry();
  }
  if (!["client", "engagement", "task", "mode", "link", "billable", "meeting"].includes(name)) return;
  const before = view.data.meetings || [];
  captureFields();
  const d = view.data;
  if (["client", "engagement", "task"].includes(name)) d.picked = true;
  if (name === "meeting") applyMeetings(d, before);
  if (name === "client") {
    const task = D.clientTimerTasks(workspace, d.client).preferred;
    Object.assign(d, defaultPick(task?.id, d.client));
    d.link = "";
    d.custom = "";
  }
  if (name === "engagement") {
    d.task = "";
    d.link = "";
    d.custom = "";
  }
  if (name === "task") d.link = "";
  if (name === "client" || name === "engagement")
    d.billable = workspace.engagements.find((e) => e.id === d.engagement)?.billable !== false;
  if (name === "link" && d.link)
    Object.assign(d, defaultPick(workspace.entries.find((e) => e.id === d.link).task));
  if (view.type === "entry") drawEntry();
  else drawMeeting();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!view || saving) return;
  const data = formData();
  if (view.type === "delete-entry") {
    const id = view.id;
    return change(s => { s.entries = s.entries.filter(entry => entry.id !== id); }, "Entry deleted.", closeDialog);
  }
  if (view.type === "restore-backup") return persist(() => view.restored, "", () => location.reload());
  if (view.type === "vacation-booking" || view.type === "vacation-allowance") return saveVacationForm(data);
  if (view.type === "timer") return change((s) => saveTimer(s, data), "Time recorded.", closeDialog);
  if (view.type === "settings") {
    void change(
      (s) => {
        const target = D.duration(data.target);
        if (!target || target > 1440) throw Error("Use a target of up to 24 hours.");
        if (data.holidayCountry && !data.holidayRegion) throw Error("Choose a state or province for holidays.");
        s.settings = { ...s.settings, target, home: data.home, holidayRegion: data.holidayRegion || "" };
      },
      "Settings saved.",
      closeDialog,
    );
  } else if (view.type === "calendars") {
    const switched = workspace.settings.outlook !== (data.outlook === "outlook");
    void change(
      (s) => {
        s.settings = { ...s.settings, outlook: data.outlook === "outlook" };
        saveMatching(s, data);
      },
      "Calendar sources saved.",
      () => {
        closeDialog();
        if (switched) {
          meetings = [];
          calendarList = [];
          calendarRead = "";
          calendarStatus = "Checking calendar…";
          renderMeetings();
        }
        void checkCalendar();
      },
    );
  } else if (view.type === "entity") void change((s) => saveEntity(s, data), "Saved.", catalog);
  else if (view.type === "entry") {
    let savedClient;
    const pulled = pulledFields();
    void change(
      (s) => {
        saveEntry(s, data, pulled);
        const e = s.entries.find((x) => x.id === view.id) || s.entries.at(-1);
        savedClient = D.context(s, e.task).client.id;
      },
      "Time entry saved.",
      () => {
        selectedDate = data.date;
        if (scope) scope = savedClient;
        closeDialog();
        render();
      },
    );
  } else if (view.type === "meeting") {
    const snapshot = view.meeting;
    void change(
      (s) => {
        const latest = meetings.find((m) => m.id === snapshot.id);
        if (!latest || D.fingerprint(latest) !== D.fingerprint(snapshot))
          throw Error("This meeting changed. Reopen it to see the latest details.");
        D.linkMeeting(s, latest, data.link);
      },
      "Meeting added to the entry. Its time did not change.",
      closeDialog,
    );
  } else if (view.type === "date") {
    selectedDate = data.date;
    closeDialog();
    render();
  }
});
document.addEventListener("click", (event) => {
  const b = event.target.closest("[data-action]");
  if (!b || !workspace || saving) return;
  const action = b.dataset.action,
    id = b.dataset.id;
  if (action === "menu") return $("#sidebar").classList.toggle("open");
  if (action === "scope") {
    if (pageName !== "calendar") navigatePage("daily");
    copyEntryId = "";
    scope = id;
    $("#sidebar").classList.remove("open");
    render();
    return;
  }
  if (action === "calendar" || action === "vacation" || action === "setup") {
    navigatePage(action);
    $("#sidebar").classList.remove("open");
    render();
    if (action === "setup") $("#setup-title").focus();
    return;
  }
  if (action.startsWith("cal-")) return calendarAction(action, id, b);
  if (action === "vacation-new" || action === "vacation-edit") return vacationBookingDialog(id);
  if (action === "vacation-allowance") return vacationAllowanceDialog();
  if (action === "reports") {
    copyEntryId = "";
    openCompanyReports();
    $("#sidebar").classList.remove("open");
    return;
  }
  if (action === "daily") {
    if (pageName === "reports") scope = $("#report-client").value;
    navigatePage("daily");
    copyEntryId = "";
    $("#sidebar").classList.remove("open");
    render();
    return;
  }
  if (action === "report-company") {
    $("#report-client").value = id;
    return renderCompanyReport();
  }
  if (action.startsWith("report-") && reportPeriodAction(action)) return;
  if (action === "report-excel" || action === "report-print") return void exportCompanyReport(action);
  if (action === "close") return closeDialog();
  if (action === "settings") return settings();
  if (action === "sources") {
    $("#sidebar").classList.remove("open");
    return calendarSources();
  }
  if (action === "sources-refresh") {
    b.disabled = true;
    return void checkCalendar().then(() => {
      if (view?.type === "calendars") calendarSources();
    });
  }
  if (action === "timer-edit") return timerDialog();
  if (action === "timer-discard") return void change((s) => { s.timer = null; }, "Timer discarded. No time was recorded.", closeDialog);
  if (action === "delete-entry") {
    const entry = workspace.entries.find(row => row.id === id);
    if (!entry) return;
    modal("delete-entry", "Delete this time entry?", hint(entry.date + " · " + D.hours(entry.minutes) + " · " +
      D.context(workspace, entry.task).client.name) + hint("This removes the entry from the calendar and reports."), "Delete entry");
    view.id = id;
    return;
  }
  if (action === "backup") return void downloadBackup();
  if (action === "restore") return $("#backup-file").click();
  if (action === "catalog") return catalog();
  if (action === "quick" || action === "edit") return entryDialog(id);
  if (action === "review") return skipMeeting(id);
  if (action === "record") return recordMeeting(id);
  if (action === "record-separate") return entryDialog("", null, id);
  if (action === "pending-date") {
    selectedDate = id;
    return render();
  }
  if (action === "ignore-series")
    return void change(
      (s) => {
        if (!s.ignored.includes(id)) s.ignored.push(id);
      },
      "Meetings in this series will no longer be offered.",
      closeDialog,
    );
  if (action === "refresh") {
    calendarStatus = "Checking calendar…";
    renderMeetings();
    return void checkCalendar();
  }
  if (action === "date") {
    modal(
      "date",
      "Workspace date",
      field("Date", input("date", selectedDate, "date", "required")),
      "View date",
      button("today", "Today", "text-button"),
    );
    return;
  }
  if (action === "today") {
    selectedDate = D.day();
    closeDialog();
    render();
    return;
  }
  if ((action === "stop" || action === "start" || action === "start-client") && longTimer())
    return timerDialog(action === "stop" ? "This timer has been left running." : "Finish the timer that was left running first.");
  if (action === "start" || action === "start-client") {
    const taskId = $("#timer-task")?.value;
    return void change(
      (s) => (action === "start-client" ? D.startClient(s, id, taskId) : D.start(s, id)),
      "Timer started.",
      () => {
        if (action === "start-client") timerPicks.delete(id);
        selectedDate = D.day();
        render();
      },
    );
  }
  if (action === "stop") return void change((s) => D.stop(s), "Time recorded.");
  if (action === "pin")
    return void change(
      (s) => {
        const task = s.tasks.find((t) => t.id === id);
        task.pinned = !task.pinned;
      },
      null,
      catalog,
    );
  if (action === "dismiss")
    return void change(
      (s) => {
        if (!s.ignored.includes(id)) s.ignored.push(id);
      },
      "Meeting dismissed.",
      closeDialog,
    );
  if (action === "archive") {
    const kind = view.kind;
    if (!window.confirm("Archive this " + kind + "? Its existing time entries will remain available."))
      return;
    return void change(
      (s) => {
        const timer = D.context(s, s.timer?.task);
        if (s.timer && timer[kind]?.id === id)
          throw Error("Stop the running timer before archiving this item.");
        s[entityKey[kind]].find((x) => x.id === id).archived = true;
        if (kind === "client" && s.settings.home === id) s.settings.home = "";
      },
      "Archived.",
      catalog,
    );
  }
  if (/^(client|engagement|task)-(new|edit)$/.test(action)) return entity(action.split("-")[0], id);
});
document.addEventListener("change", (event) => {
  if (event.target.id === "vacation-year") {
    vacationYear = Number(event.target.value);
    return renderVacation();
  }
  if (event.target.id === "timer-task") timerPicks.set(scope, event.target.value);
  if (pageName === "reports" && event.target.closest(".report-filters")) reportFilterChanged(event.target);
});
window.addEventListener("hashchange", () => {
  pageName = pageFromUrl();
  if (!workspace) return;
  copyEntryId = "";
  if (dialog.open) closeDialog();
  if (pageName === "reports") openCompanyReports();
  else render();
});
dialog.addEventListener("close", () => {
  if (!dialog.open) view = null;
});
document.querySelectorAll("[data-icon]").forEach((el) => {
  el.innerHTML = icon(el.dataset.icon);
});
async function boot() {
  try {
    bindCalendarDrag();
    await load();
    $("#outlook-guide").hidden = !outlookAvailable;
    if (daybookStore.browserOnly) {
      $(".local small").textContent = "Saved in this browser";
      $("#storage-guide").textContent = "Your work saves in this browser profile. Download a backup before clearing browsing data, changing browsers, or moving the HTML file.";
    }
    if (workspace.originalTracker) {
      $("#workspace-name").textContent = "Daybook";
      document.title = "Daybook";
      $("#report-all-dates").hidden = false;
      showOriginalRecords(workspace.originalTracker);
    }
    scope = workspace.settings.home;
    if (pageName === "reports") openCompanyReports();
    else render();
    await checkCalendar();
    setInterval(() => {
      const today = D.day();
      if (today !== lastDay) {
        if (selectedDate === lastDay) selectedDate = today;
        lastDay = today;
        render();
      }
      tick();
    }, 1000);
    setInterval(checkCalendar, 60000);
    document.addEventListener("visibilitychange", async () => {
      if (document.hidden || saving || dialog.open) return;
      try {
        await load();
        render();
        void checkCalendar();
      } catch (e) {
        notice(e.message);
      }
    });
  } catch (e) {
    $("#title").textContent = "Workspace unavailable";
    $("#scope-details").textContent = e.message;
  }
}
void boot();
