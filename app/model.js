/* Shared by the local server and the Today view. Times use the computer's local calendar. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.Daybook = factory();
})(globalThis, function () {
  const colors = ["pine", "blue", "clay", "plum", "gold", "teal"];
  const uid = () => crypto.randomUUID();
  const pad = (n) => String(n).padStart(2, "0");
  function day(value = Date.now()) {
    const d = new Date(value);
    return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
  }
  const clock = (value) => {
    const d = new Date(value);
    return pad(d.getHours()) + ":" + pad(d.getMinutes());
  };
  const stamp = (date, time) => new Date(date + "T" + time + ":00").getTime();
  function shiftDate(date, days) {
    const d = new Date(date + "T12:00:00");
    d.setDate(d.getDate() + days);
    return day(d);
  }
  function shiftPeriod(date, mode, step) {
    if (mode === "week") return shiftDate(date, 7 * step);
    const d = new Date(date + "T12:00:00");
    const wanted = d.getDate();
    d.setMonth(d.getMonth() + step + 1, 0);
    d.setDate(Math.min(wanted, d.getDate()));
    return day(d);
  }
  function periodDates(date, mode) {
    const anchor = new Date(date + "T12:00:00");
    let length = 7;
    if (mode === "month") {
      anchor.setDate(1);
      const last = new Date(anchor);
      last.setMonth(last.getMonth() + 1, 0);
      length = 7 * Math.ceil((anchor.getDay() + last.getDate()) / 7);
    }
    anchor.setDate(anchor.getDate() - anchor.getDay());
    const dates = [];
    for (let i = 0; i < length; i++) {
      dates.push(day(anchor));
      anchor.setDate(anchor.getDate() + 1);
    }
    return dates;
  }
  function duration(value) {
    const s = String(value).trim().toLowerCase();
    const hm = /^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*m?)?$/.exec(s);
    const m = /^(\d+(?:\.\d+)?)\s*m?$/.exec(s);
    const n = hm ? Number(hm[1]) * 60 + Number(hm[2] || 0) : m ? Number(m[1]) : 0;
    return n > 0 && n <= 1440 ? Math.round(n * 60) / 60 : 0;
  }
  function hours(mins) {
    if (mins > 0 && mins < 1) return "<1m";
    const n = Math.max(0, Math.round(mins));
    return [n >= 60 ? Math.floor(n / 60) + "h" : "", n % 60 || n === 0 ? (n % 60) + "m" : ""]
      .filter(Boolean)
      .join(" ");
  }
  function seed(now = Date.now()) {
    return {
      version: 1, clients: [], engagements: [], tasks: [], entries: [],
      timer: null, ignored: [], rules: {},
      settings: { target: 450, home: "", outlook: false },
      sampleDay: day(now),
    };
  }
  function samples(date, rules = {}) {
    return [
      ["weekly", "Weekly strategy review", "09:00", "09:45", "north-review"],
      ["operations", "Operations check-in", "10:30", "11:00", "field-review"],
      ["planning", "Planning session", "16:00", "16:30", "advisory"],
    ].map(([key, title, start, end, task]) => ({
      id: "sample/" + key + "/" + date,
      series: "sample/" + key,
      title,
      date,
      start,
      end,
      task: rules["sample/" + key] || task,
      source: "Sample calendar",
    }));
  }
  function sampleCalendar(workspace, today = day()) {
    const weeklyDay = new Date(workspace.sampleDay + "T12:00:00").getDay();
    const events = [];
    for (let offset = -7; offset <= 7; offset++) {
      const date = shiftDate(today, offset);
      if (date < workspace.sampleDay) continue;
      const weekday = new Date(date + "T12:00:00").getDay();
      for (const event of samples(date, workspace.rules)) {
        if (weekday === weeklyDay || (weekday > 0 && weekday < 6 && event.series === "sample/operations"))
          events.push(event);
      }
    }
    return { source: "Sample calendar", events };
  }
  function context(s, taskId) {
    const task = s.tasks.find((t) => t.id === taskId);
    const engagement = s.engagements.find((e) => e.id === task?.engagement);
    const client = s.clients.find((c) => c.id === engagement?.client);
    return { task, engagement, client };
  }
  function activeTasks(s) {
    return s.tasks.filter((t) => {
      const { engagement, client } = context(s, t.id);
      return !t.archived && engagement && !engagement.archived && client && !client.archived;
    });
  }
  function clientTimerTasks(s, clientId) {
    const tasks = activeTasks(s).filter((t) => context(s, t.id).client.id === clientId);
    const recent = s.entries.findLast((e) => e.source === "Timer" && tasks.some((t) => t.id === e.task));
    const preferred = tasks.find((t) => t.id === recent?.task) || tasks.find((t) => t.pinned) || tasks[0];
    return { tasks, preferred };
  }
  function startClient(s, clientId, taskId, now = Date.now()) {
    const client = s.clients.find((c) => c.id === clientId && !c.archived);
    if (!client) throw Error("Choose an active client.");
    const { tasks, preferred } = clientTimerTasks(s, clientId);
    let task = taskId ? tasks.find((t) => t.id === taskId) : preferred;
    if (taskId && !task) throw Error("Choose an active task for this client.");
    if (!task) {
      let engagement = s.engagements.find((e) => e.client === clientId && !e.archived);
      if (!engagement) {
        engagement = { id: uid(), client: clientId, name: "General", budget: 0, field: "", billable: true };
        s.engagements.push(engagement);
      }
      task = { id: uid(), engagement: engagement.id, name: "General work", pinned: false };
      s.tasks.push(task);
    }
    start(s, task.id, now);
  }
  const vacationPlanned = ["Draft", "Planned", "Submitted"];
  const vacationTaken = ["Approved", "Taken", "Adjusted", "Exported", "Paid", "Imported"];
  const vacationStatuses = [...vacationPlanned, ...vacationTaken, "Cancelled"];
  const vacationBookings = s => s.vacation?.bookings ?? s.originalTracker?.vacationBookings ?? [];
  function timeOffType(s, e, taskId = e?.task) {
    if (e && taskId === e.task) {
      if (Object.hasOwn(e, "timeOffType")) return e.timeOffType;
      if (e.original) return ["Vacation", "Stat"].includes(e.original.type) ? e.original.type : null;
    }
    const task = context(s, taskId).task?.name;
    return task === "Vacation" ? "Vacation" : task === "Stat holiday" ? "Stat" : null;
  }
  function vacationBalance(s, year, today = day()) {
    const archive = s.originalTracker || {};
    const annual = s.vacation?.years?.[year] || archive.vacationYears?.find(y => y.year === year);
    const entitlement = annual?.vacationDays ?? 0, carry = annual?.carriedOver ?? 0;
    const rows = [];
    function add(row) {
      if (row.type === "Vacation" && vacationPlanned.includes(row.status) && row.end < today) row.status = "Taken";
      rows.push(row);
    }
    for (const b of vacationBookings(s)) {
      if (b.year !== year || !vacationStatuses.includes(b.status)) continue;
      add({ kind: "booking", id: b.id, type: "Vacation", name: b.discussionPoint || "Vacation",
        start: b.fromDate, end: b.toDate || b.fromDate, days: b.totalDays ?? b.hours / 8,
        hours: b.hours, status: b.status, note: b.notes, source: "Booking" });
    }
    for (const e of s.entries) {
      if (Number(e.date.slice(0, 4)) !== year) continue;
      const type = timeOffType(s, e);
      if (!type) continue;
      const status = e.vacationStatus || e.original?.status || "Taken";
      const hours = status === "Cancelled" ? 0 : (e.minutes + (e.breakMinutes || 0)) / 60;
      add({ kind: "entry", id: e.id, type, name: type === "Stat" ? "Stat holiday" : type,
        start: e.date, end: e.date, days: Number((hours / 8).toFixed(2)), hours,
        status, note: e.note, source: "Time entry" });
    }
    for (const h of archive.statHolidays || []) {
      if (h.year === year) add({ kind: "holiday", id: h.id, type: "Stat", name: h.name,
        start: h.date, end: h.date, days: 0, hours: 0, status: h.worked ? "Worked" : "Stat holiday", source: "Holiday" });
    }
    rows.sort((a, b) => a.start.localeCompare(b.start));
    const sum = statuses => rows.reduce((n, r) => n + (r.type === "Vacation" && statuses.includes(r.status) ? r.days : 0), 0);
    const planned = sum(vacationPlanned), taken = sum(vacationTaken);
    return { entitlement, carry, planned, taken, remaining: entitlement + carry - planned - taken, rows };
  }
  function billingStatus(entry) {
    return entry.billingStatus || entry.original?.billingStatus || (entry.billable ? "Unbilled" : "Not billable");
  }
  function companyReport(s, clientId, from, through) {
    const groups = new Map();
    const emptyGroup = (client) => ({ client, minutes: 0, billable: 0, unbilled: 0, count: 0 });
    if (!clientId) {
      for (const client of s.clients) {
        if (!client.archived) groups.set(client.id, emptyGroup(client));
      }
    }
    const rows = [];
    let minutes = 0,
      billable = 0, unbilled = 0;
    for (const entry of s.entries) {
      if (entry.date < from || entry.date > through) continue;
      const { client, engagement, task } = context(s, entry.task);
      if (!client || (clientId && client.id !== clientId)) continue;
      const billed = entry.billable ? entry.minutes : 0;
      const group = groups.get(client.id) || emptyGroup(client);
      const outstanding = billingStatus(entry) === "Unbilled" ? billed : 0;
      group.unbilled += outstanding;
      unbilled += outstanding;
      group.minutes += entry.minutes;
      group.billable += billed;
      group.count++;
      groups.set(client.id, group);
      minutes += entry.minutes;
      billable += billed;
      if (clientId) rows.push({ entry, engagement, task });
    }
    rows.sort(
      (a, b) => a.entry.date.localeCompare(b.entry.date) || (a.entry.start || 0) - (b.entry.start || 0),
    );
    return {
      groups: [...groups.values()].sort((a, b) => a.client.name.localeCompare(b.client.name)),
      rows,
      minutes,
      billable,
      unbilled,
    };
  }
  function stop(s, end = Date.now()) {
    if (!s.timer) return;
    const { started, task } = s.timer;
    const { engagement } = context(s, task);
    let start = started;
    while (start < end) {
      const midnight = new Date(start);
      midnight.setHours(24, 0, 0, 0);
      const until = Math.min(end, +midnight);
      s.entries.push({
        id: uid(),
        date: day(start),
        task,
        minutes: (until - start) / 60000,
        start,
        end: until,
        breakMinutes: 0,
        billable: !!engagement?.billable,
        note: "",
        source: "Timer",
        refs: [],
      });
      start = until;
    }
    s.timer = null;
  }
  function start(s, task, now = Date.now()) {
    if (!activeTasks(s).some((t) => t.id === task)) throw Error("Choose an active task.");
    if (s.timer?.task === task) return;
    stop(s, now);
    s.timer = { task, started: now };
  }
  const fingerprint = (m) => JSON.stringify([m.date, m.start, m.end, m.title]);
  const overlap = (a, b, c, d) => a < d && c < b;
  const meetEntry = (s, id) => s.entries.find((e) => (e.refs || []).some((r) => r.id === id));
  function suggestedTask(s, meeting) {
    const id = s.rules[meeting.series] || meeting.task;
    const { task, engagement, client } = context(s, id);
    return task && !task.archived && engagement && !engagement.archived && client && !client.archived ? id : "";
  }
  function pendingMeetings(s, meetings, scope) {
    const handled = new Set(s.ignored);
    for (const entry of s.entries) for (const ref of entry.refs || []) handled.add(ref.id);
    return meetings.filter((m) => !handled.has(m.id) && (!scope || context(s, suggestedTask(s, m)).client?.id === scope));
  }
  function reviewMeeting(s, m, fields, linkId, now = Date.now()) {
    if (meetEntry(s, m.id)) throw Error("This meeting already has a time entry.");
    const a = stamp(m.date, m.start),
      b = stamp(m.date, m.end);
    if (!Number.isFinite(b) || b <= a || b > now) throw Error("Review this meeting after it ends.");
    if (!activeTasks(s).some((t) => t.id === fields.task)) throw Error("Choose a client and task.");
    if (s.timer && overlap(a, b, s.timer.started, now))
      throw Error("Stop the overlapping timer first, then link its time.");
    const timed = s.entries.filter((e) => e.start != null && overlap(a, b, e.start, e.end));
    const ref = { id: m.id, fingerprint: fingerprint(m) };
    if (linkId) {
      const entry = timed.find((e) => e.id === linkId && e.task === fields.task);
      if (!entry) throw Error("Choose an overlapping entry for the same task.");
      entry.refs = [...(entry.refs || []), ref];
      entry.note = [entry.note, m.title, fields.note].filter(Boolean).join("\n");
    } else {
      if (timed.length) throw Error("Link the overlapping time or adjust that entry before confirming.");
      if (!(fields.minutes > 0 && fields.minutes <= 1440)) throw Error("Enter a valid duration.");
      const end = a + Math.round(fields.minutes * 60000);
      if (end > now || day(end - 1) !== m.date)
        throw Error("Choose a duration ending today or earlier, within the meeting day.");
      if (
        s.entries.some((e) => e.start != null && overlap(a, end, e.start, e.end)) ||
        (s.timer && overlap(a, end, s.timer.started, now))
      )
        throw Error("The adjusted duration overlaps other recorded time.");
      s.entries.push({
        id: uid(),
        task: fields.task,
        date: m.date,
        start: a,
        end,
        breakMinutes: 0,
        minutes: fields.minutes,
        billable: context(s, fields.task).engagement.billable,
        note: [m.title, fields.note].filter(Boolean).join("\n"),
        source: "Calendar",
        refs: [ref],
      });
    }
    if (m.series) s.rules[m.series] = fields.task;
  }
  return {
    colors,
    uid,
    day,
    clock,
    stamp,
    shiftDate,
    shiftPeriod,
    periodDates,
    duration,
    hours,
    seed,
    samples,
    sampleCalendar,
    context,
    activeTasks,
    clientTimerTasks,
    startClient,
    billingStatus,
    companyReport,
    vacationBalance,
    vacationBookings,
    vacationStatuses,
    timeOffType,
    stop,
    start,
    fingerprint,
    overlap,
    meetEntry,
    suggestedTask,
    pendingMeetings,
    reviewMeeting,
  };
});
