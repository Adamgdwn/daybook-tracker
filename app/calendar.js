"use strict";

let calendarMode = "month";
let copyEntryId = "";
let lastCalendarCells = "";
const weekdayDate = { weekday: "long", month: "long", day: "numeric", year: "numeric" };

function placeDayPanels(destination) {
  for (const [name, panelId] of [["timer", "timer"], ["entries", "entries-panel"], ["meetings", "meeting-panel"]]) {
    const anchor = $("#" + destination + "-" + name + "-anchor");
    const panel = $("#" + panelId);
    if (anchor.nextElementSibling !== panel) anchor.after(panel);
  }
}

function calendarItems(dates) {
  const days = new Map(dates.map((date) => [date, { items: [], minutes: 0 }]));
  for (const entry of workspace.entries) {
    const day = days.get(entry.date);
    if (!day || !scoped(entry.task)) continue;
    const { task, client } = D.context(workspace, entry.task);
    day.minutes += entry.minutes;
    day.items.push({ id: entry.id, client, kind: "recorded", label: task.name, time: entry.start == null ? "" : D.clock(entry.start), detail: D.hours(entry.minutes) });
  }
  for (const meeting of D.pendingMeetings(workspace, meetings, scope)) {
    const day = days.get(meeting.date);
    if (!day) continue;
    const { client } = D.context(workspace, predictedTask(meeting));
    day.items.push({ id: meeting.id, client, kind: "meeting", label: meeting.title, time: meeting.start, detail: meeting.start });
  }
  for (const day of days.values()) day.items.sort((a, b) => (a.time || "24:00").localeCompare(b.time || "24:00"));
  return days;
}

function calendarChip(item) {
  const label = [item.detail, item.label, item.client?.name || "Unassigned meeting"].join(" · ");
  return '<button type="button" class="cal-chip ' + item.kind + '" style="--tone:' + tone(item.client) +
    '" data-action="cal-item" data-kind="' + item.kind + '" data-id="' + esc(item.id) +
    '" title="' + esc(label) + '" aria-label="' + esc(item.kind + " · " + label) + '"' +
    (item.kind === "recorded" ? ' draggable="true"' : "") + '><i></i><span>' +
    esc(item.detail + " " + item.label) + '</span></button>';
}

function calendarCell(date, day, today) {
  const selected = date === selectedDate;
  const outside = calendarMode === "month" && date.slice(0, 7) !== selectedDate.slice(0, 7);
  const label = dateText(date, weekdayDate) + ", " + D.hours(day.minutes) + " recorded, " + day.items.length + " items";
  const limit = calendarMode === "week" ? 6 : 2;
  return '<div class="cal-cell' + (outside ? " outside" : "") + (selected ? " selected" : "") +
    (date === today ? " today" : "") + '" data-cell-date="' + date + '"><button class="cal-day" data-action="cal-day" data-id="' +
    date + '" aria-pressed="' + selected + '" aria-label="' + esc(label) + '"' +
    (date === today ? ' aria-current="date"' : "") + '><b>' + Number(date.slice(-2)) + '</b><small>' +
    (day.minutes ? esc(D.hours(day.minutes)) : "") + '</small></button><div class="cal-chips">' +
    day.items.slice(0, limit).map(calendarChip).join("") + '</div>' +
    (day.items.length > limit ? button("cal-more", "+" + (day.items.length - limit) + " more", "cal-more", date) : "") + '</div>';
}

function renderCalendar() {
  const dates = D.periodDates(selectedDate, calendarMode);
  const days = calendarItems(dates);
  const today = D.day();
  const monthMode = calendarMode === "month";
  $("#calendar-title").textContent = monthMode ? dateText(selectedDate, { month: "long", year: "numeric" }) :
    dateText(dates[0], { month: "short", day: "numeric" }) + " – " + dateText(dates[6], { month: "short", day: "numeric", year: "numeric" });
  $("#calendar-scope").textContent = "Calendar · " + (currentClient()?.name || "All clients");
  for (const el of document.querySelectorAll("[data-action=cal-mode]")) el.setAttribute("aria-pressed", String(el.dataset.id === calendarMode));
  const cells = dates.map((date) => calendarCell(date, days.get(date), today)).join("");
  const grid = $("#calendar-grid");
  if (lastCalendarCells !== cells) {
    const active = grid.contains(document.activeElement) ? document.activeElement.dataset : null;
    grid.innerHTML = cells;
    lastCalendarCells = cells;
    if (active?.id) grid.querySelector('[data-action="' + CSS.escape(active.action) + '"][data-id="' + CSS.escape(active.id) + '"]')?.focus({ preventScroll: true });
  }
  const totals = new Map();
  let recorded = 0;
  for (const [date, day] of days) {
    if (monthMode && date.slice(0, 7) !== selectedDate.slice(0, 7)) continue;
    recorded += day.minutes;
  }
  if (!monthMode && !scope) {
    for (const entry of workspace.entries) {
      if (!days.has(entry.date)) continue;
      const { client } = D.context(workspace, entry.task);
      totals.set(client, (totals.get(client) || 0) + entry.minutes);
    }
  }
  $("#calendar-totals").innerHTML = '<strong>' + esc(D.hours(recorded)) + '</strong> recorded this ' + calendarMode +
    [...totals].map(([client, minutes]) => '<span class="cal-subtotal"><i style="background:' + tone(client) + '"></i>' + esc(client.name + " " + D.hours(minutes)) + '</span>').join("");
  $("#agenda-date").textContent = dateText(selectedDate, weekdayDate);
  $("#agenda-hours").textContent = D.hours(days.get(selectedDate).minutes) + " recorded · " + (currentClient()?.name || "All clients");
  $("#calendar-add").disabled = selectedDate > today;
  $("#calendar-add").title = selectedDate > today ? "Time entries are available for today and earlier dates." : "";
  const copying = workspace.entries.find((e) => e.id === copyEntryId);
  $("#calendar-copy").hidden = !copying;
  if (copying) $("#calendar-copy").innerHTML = '<span>Choose a date to copy <strong>' +
    esc(D.context(workspace, copying.task).task.name) + '</strong>.</span>' + button("cal-cancel-copy", "Cancel", "text-button");
  $("#calendar-window").textContent = "Meeting checks cover " +
    dateText(D.shiftDate(today, -7), { month: "short", day: "numeric" }) + " – " +
    dateText(D.shiftDate(today, 7), { month: "short", day: "numeric", year: "numeric" }) + ".";
}

function openCalendarCopy(id, date) {
  if (date > D.day()) return notice("Choose today or an earlier day for a copy.");
  const entry = workspace.entries.find((e) => e.id === id);
  if (!entry || !D.activeTasks(workspace).some((task) => task.id === entry.task))
    return notice("Choose an entry with an active client and task to copy.");
  copyEntryId = "";
  selectedDate = date;
  render();
  entryDialog("", entry);
}

function calendarAction(action, id, el) {
  if (action === "cal-copy") {
    copyEntryId = id;
    renderCalendar();
    $("#calendar-copy").scrollIntoView({ block: "nearest" });
    return;
  }
  if (action === "cal-cancel-copy") copyEntryId = "";
  if (action === "cal-prev" || action === "cal-next") selectedDate = D.shiftPeriod(selectedDate, calendarMode, action === "cal-prev" ? -1 : 1);
  if (action === "cal-mode") calendarMode = id;
  if (action === "cal-today") selectedDate = D.day();
  if (action === "cal-day" || action === "cal-more" || action === "cal-item") {
    const date = el.closest("[data-cell-date]").dataset.cellDate;
    if (copyEntryId) return openCalendarCopy(copyEntryId, date);
    selectedDate = date;
    render();
    if (action === "cal-item") {
      if (el.dataset.kind === "recorded") return entryDialog(id);
      const meeting = meetings.find((m) => m.id === id);
      if (meeting && D.stamp(date, meeting.end) <= Date.now()) return meetingDialog(id);
    }
    if (action !== "cal-day") $("#agenda-date").scrollIntoView({ block: "start" });
    return;
  }
  render();
}

function bindCalendarDrag() {
  const grid = $("#calendar-grid");
  let dragged = "";
  grid.addEventListener("keydown", (event) => {
    const button = event.target.closest(".cal-day");
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!button || !delta) return;
    event.preventDefault();
    selectedDate = D.shiftDate(button.dataset.id, delta);
    render();
    grid.querySelector('.cal-day[data-id="' + selectedDate + '"]').focus();
  });
  grid.addEventListener("dragstart", (event) => {
    const chip = event.target.closest(".cal-chip.recorded");
    if (!chip) return;
    dragged = chip.dataset.id;
    event.dataTransfer.setData("text/plain", dragged);
    event.dataTransfer.effectAllowed = "copy";
  });
  grid.addEventListener("dragover", (event) => {
    const cell = event.target.closest("[data-cell-date]");
    if (!dragged || !cell || cell.dataset.cellDate > D.day()) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    cell.classList.add("drop-target");
  });
  grid.addEventListener("dragleave", (event) => {
    const cell = event.target.closest("[data-cell-date]");
    if (cell && !cell.contains(event.relatedTarget)) cell.classList.remove("drop-target");
  });
  grid.addEventListener("drop", (event) => {
    const cell = event.target.closest("[data-cell-date]");
    if (!dragged || !cell) return;
    event.preventDefault();
    cell.classList.remove("drop-target");
    openCalendarCopy(dragged, cell.dataset.cellDate);
    dragged = "";
  });
  grid.addEventListener("dragend", () => {
    dragged = "";
    grid.querySelectorAll(".drop-target").forEach((el) => el.classList.remove("drop-target"));
  });
}
