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
  const today = D.day();
  const days = new Map(dates.map((date) => [date, { items: [], minutes: 0, planned: date > today, waiting: 0 }]));
  for (const entry of workspace.entries) {
    const day = days.get(entry.date);
    if (!day || !scoped(entry.task)) continue;
    const { task, client } = D.context(workspace, entry.task);
    day.minutes += entry.minutes;
    day.items.push({ id: entry.id, client, kind: "recorded", planned: day.planned, label: task.name, time: entry.start == null ? "" : D.clock(entry.start), detail: D.hours(entry.minutes) });
  }
  // This is a reporting calendar: it shows saved time, and time dated after today as planned.
  // Meetings not recorded yet are only counted. They wait in "Not yet recorded" until they are pulled into an entry.
  for (const m of D.pendingMeetings(workspace, meetings, scope)) if (days.has(m.date)) days.get(m.date).waiting++;
  for (const day of days.values()) day.items.sort((a, b) => (a.time || "24:00").localeCompare(b.time || "24:00"));
  return days;
}

function calendarChip(item) {
  const label = [item.detail, item.label, item.client?.name || "Unassigned meeting", ...(item.planned ? ["planned"] : [])].join(" · ");
  return '<button type="button" class="cal-chip ' + item.kind + (item.planned ? " planned" : "") + '" style="--tone:' + tone(item.client) +
    '" data-action="cal-item" data-kind="' + item.kind + '" data-id="' + esc(item.id) +
    '" title="' + esc(label) + '" aria-label="' + esc(item.kind + " · " + label) + '"' +
    (item.kind === "recorded" ? ' draggable="true"' : "") + '><i></i><span>' +
    esc(item.detail + " " + item.label) + '</span></button>';
}

// The region's own holidays read "Alberta stat holiday". The lighter ones are optional, or federal only.
const holidayKind = (region, note) => (note ? region.country.noteLabel : region.name + " " + region.country.label.toLowerCase());
const holidayText = (region, holiday) => holiday.name + " (" + holidayKind(region, holiday.note) + ")";

function calendarCell(date, day, today) {
  const selected = date === selectedDate;
  const outside = calendarMode === "month" && date.slice(0, 7) !== selectedDate.slice(0, 7);
  const region = D.holidayRegion(workspace), holiday = D.holidayOn(region, date);
  const label = dateText(date, weekdayDate) + ", " + (holiday ? holidayText(region, holiday) + ", " : "") + D.hours(day.minutes) + (day.planned ? " planned, " : " recorded, ") + day.items.length + " items" + (day.waiting ? ", " + day.waiting + " to record" : "");
  const limit = calendarMode === "week" ? 6 : 2;
  return '<div class="cal-cell' + (outside ? " outside" : "") + (selected ? " selected" : "") +
    (date === today ? " today" : "") + (holiday ? " holiday" + (holiday.note ? " optional" : "") : "") + '" data-cell-date="' + date + '"><button class="cal-day" data-action="cal-day" data-id="' +
    date + '" aria-pressed="' + selected + '" aria-label="' + esc(label) + '"' +
    (date === today ? ' aria-current="date"' : "") + '><b>' + Number(date.slice(-2)) + '</b><small>' +
    (day.minutes ? esc(D.hours(day.minutes)) : "") + '</small></button>' +
    (holiday ? '<div class="cal-holiday" aria-hidden="true">' + esc(holiday.name) + (holiday.note ? ' <small>' + esc(holiday.note) + '</small>' : "") + '</div>' : "") + '<div class="cal-chips">' +
    day.items.slice(0, limit).map(calendarChip).join("") + '</div>' +
    (day.items.length > limit ? button("cal-more", "+" + (day.items.length - limit) + " more", "cal-more", date) : "") +
    (day.waiting ? '<button type="button" class="cal-wait" data-action="cal-wait" data-id="' + date + '" aria-label="' +
      esc(day.waiting + (day.waiting === 1 ? " meeting" : " meetings") + " to record, " + dateText(date, weekdayDate)) + '"><b>' + day.waiting + "</b><span> to record</span></button>" : "") + '</div>';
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
  let recorded = 0,
    planned = 0;
  for (const [date, day] of days) {
    if (monthMode && date.slice(0, 7) !== selectedDate.slice(0, 7)) continue;
    if (day.planned) planned += day.minutes;
    else recorded += day.minutes;
  }
  if (!monthMode && !scope) {
    for (const entry of workspace.entries) {
      if (!days.has(entry.date) || days.get(entry.date).planned) continue;
      const { client } = D.context(workspace, entry.task);
      totals.set(client, (totals.get(client) || 0) + entry.minutes);
    }
  }
  $("#calendar-totals").innerHTML = '<strong>' + esc(D.hours(recorded)) + '</strong> recorded this ' + calendarMode +
    (planned ? ' · <strong>' + esc(D.hours(planned)) + '</strong> planned' : "") +
    [...totals].map(([client, minutes]) => '<span class="cal-subtotal"><i style="background:' + tone(client) + '"></i>' + esc(client.name + " " + D.hours(minutes)) + '</span>').join("");
  $("#agenda-date").textContent = dateText(selectedDate, weekdayDate);
  const region = D.holidayRegion(workspace), holiday = D.holidayOn(region, selectedDate);
  $("#holiday-key").innerHTML = region ? ["", region.country.note].map((note) => '<span class="holiday-key' + (note ? " optional" : "") +
    '"><i></i>' + esc(holidayKind(region, note)) + '</span>').join("") : "";
  $("#holiday-region").textContent = region ? "Change region" : "Show holidays";
  $("#agenda-hours").textContent = (holiday ? holidayText(region, holiday) + " · " : "") + D.hours(days.get(selectedDate).minutes) +
    (days.get(selectedDate).planned ? " planned · " : " recorded · ") + (currentClient()?.name || "All clients");
  const copying = workspace.entries.find((e) => e.id === copyEntryId);
  $("#calendar-copy").hidden = !copying;
  if (copying) $("#calendar-copy").innerHTML = '<span>Choose a date to copy <strong>' +
    esc(D.context(workspace, copying.task).task.name) + '</strong>.</span>' + button("cal-cancel-copy", "Cancel", "text-button");
  $("#calendar-window").textContent = "Calendar meetings from " +
    dateText(D.shiftDate(today, -31), { month: "short", day: "numeric" }) + " through today can be pulled into entries.";
}

function openCalendarCopy(id, date) {
  const entry = workspace.entries.find((e) => e.id === id);
  if (!entry) return notice("This entry is no longer available to copy.");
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
  if (action === "cal-day" || action === "cal-more" || action === "cal-item" || action === "cal-wait") {
    const date = el.closest("[data-cell-date]").dataset.cellDate;
    if (copyEntryId) return openCalendarCopy(copyEntryId, date);
    selectedDate = date;
    render();
    if (action === "cal-item") {
      if (el.dataset.kind === "recorded") return entryDialog(id);
      return meetingDialog(id);
    }
    if (action === "cal-wait") return $("#meeting-panel").scrollIntoView({ block: "center" });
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
    if (!dragged || !cell) return;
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
