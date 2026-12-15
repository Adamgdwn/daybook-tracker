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
  // Typed durations, in minutes. Accepted: 1h 30m, 1.5h, 1 hr 30 min, 90m, 1:30, a decimal such as 1.5
  // (hours) and a whole number such as 90 (minutes). Anything else is 0, which callers reject.
  function duration(value) {
    const s = String(value).trim().toLowerCase().replace(",", ".");
    const number = "(\\d+(?:\\.\\d+)?|\\.\\d+)";
    const hour = "(?:h|hr|hrs|hour|hours)", minute = "(?:m|min|mins|minute|minutes)";
    const match = (pattern) => new RegExp("^" + pattern + "$").exec(s);
    let m, n = 0;
    if ((m = match("(\\d+):([0-5]\\d)"))) n = Number(m[1]) * 60 + Number(m[2]);
    else if ((m = match(number + "\\s*" + hour + "(?:\\s*" + number + "\\s*" + minute + "?)?")))
      n = Number(m[1]) * 60 + Number(m[2] || 0);
    else if ((m = match(number + "\\s*" + minute))) n = Number(m[1]);
    else if (match("\\d+")) n = Number(s);
    else if (match(number)) n = Number(s) * 60;
    const seconds = Math.round(n * 60);
    return Number.isSafeInteger(seconds) && seconds > 0 ? seconds / 60 : 0;
  }
  // A duration as the entry form shows it: 7h 30m, or 37.48m for a timer entry recorded to the second.
  function durationText(mins) {
    return Number.isInteger(mins) ? hours(mins) : Math.round(mins * 100) / 100 + "m";
  }
  const daysBetween = (a, b) => Math.round((stamp(b, "12:00") - stamp(a, "12:00")) / 86400000);
  // Reporting periods. A cycle is { unit: "month" } or { unit: "days", length, anchor }: periods of that many
  // days, one of which starts on the anchor date. Returns the period holding the date, moved by step periods.
  function reportPeriod(cycle, date, step = 0) {
    if (cycle?.unit === "days" && Number.isInteger(cycle.length) && cycle.length > 0 && cycle.anchor) {
      const index = Math.floor(daysBetween(cycle.anchor, date) / cycle.length) + step;
      const from = shiftDate(cycle.anchor, index * cycle.length);
      return { from, through: shiftDate(from, cycle.length - 1) };
    }
    const first = new Date(date + "T12:00:00");
    first.setDate(1);
    first.setMonth(first.getMonth() + step);
    const last = new Date(first);
    last.setMonth(last.getMonth() + 1, 0);
    return { from: day(first), through: day(last) };
  }
  // The cycle a pair of dates describes: a whole calendar month, or a run of days starting on the first date.
  function reportCycle(from, through) {
    const month = reportPeriod({ unit: "month" }, from);
    if (month.from === from && month.through === through) return { unit: "month" };
    return { unit: "days", length: daysBetween(from, through) + 1, anchor: from };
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
    return { source: "Sample calendar", events, calendars: [] };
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
      if (Number(e.date.slice(0, 4)) !== year || /\.xlsx$/i.test(e.original?.source || "")) continue;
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
  // Time dated after today is planned: it is listed, but it joins the recorded totals only once its day arrives.
  const isPlanned = (entry, today = day()) => entry.date > today;
  function companyReport(s, clientId, from, through, today = day()) {
    const groups = new Map();
    const emptyGroup = (client) => ({ client, minutes: 0, billable: 0, planned: 0, count: 0 });
    if (!clientId) {
      for (const client of s.clients) {
        if (!client.archived) groups.set(client.id, emptyGroup(client));
      }
    }
    const rows = [];
    let minutes = 0,
      billable = 0,
      planned = 0;
    for (const entry of s.entries) {
      if (entry.date < from || entry.date > through) continue;
      const { client, engagement, task } = context(s, entry.task);
      if (!client || (clientId && client.id !== clientId)) continue;
      const group = groups.get(client.id) || emptyGroup(client);
      groups.set(client.id, group);
      const ahead = isPlanned(entry, today);
      if (clientId) rows.push({ entry, engagement, task, planned: ahead });
      if (ahead) {
        group.planned += entry.minutes;
        planned += entry.minutes;
        continue;
      }
      const billed = entry.billable ? entry.minutes : 0;
      group.minutes += entry.minutes;
      group.billable += billed;
      group.count++;
      minutes += entry.minutes;
      billable += billed;
    }
    rows.sort(
      (a, b) => a.entry.date.localeCompare(b.entry.date) || (a.entry.start || 0) - (b.entry.start || 0),
    );
    return {
      groups: [...groups.values()].sort((a, b) => a.client.name.localeCompare(b.client.name)),
      rows,
      minutes,
      billable,
      planned,
    };
  }
  // Timers record whole minutes, so entries add up to the totals shown: the start is taken back to its minute
  // when the timer stops, and a stopped timer always records at least one minute. Returns when the recorded
  // time ends, so a switched timer starts there.
  const wholeMinute = (time) => Math.floor(time / 60000) * 60000;
  function stop(s, end = Date.now()) {
    if (!s.timer) return;
    const { started, task } = s.timer;
    const { engagement } = context(s, task);
    let start = wholeMinute(started);
    end = Math.max(wholeMinute(end), start + 60000);
    const finished = end;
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
    return finished;
  }
  function start(s, task, now = Date.now()) {
    if (!activeTasks(s).some((t) => t.id === task)) throw Error("Choose an active task.");
    if (s.timer?.task === task) return;
    s.timer = { task, started: stop(s, now) ?? now };
  }
  const fingerprint = (m) => JSON.stringify([m.date, m.start, m.end, m.title]);
  const overlap = (a, b, c, d) => a < d && c < b;
  const meetEntry = (s, id) => s.entries.find((e) => (e.refs || []).some((r) => r.id === id));
  // Calendar matching. Rules live in s.rules under three kinds of key:
  //   a recurring series id                  -> task confirmed for that series
  //   "domain:<attendee email domain>"       -> task for meetings with that organization ("" = asked, no rule)
  //   "calendar:<Outlook calendar label>"    -> default task for that calendar ("" = none, "@skip" = never offer)
  const SKIP = "@skip";
  const publicDomains = new Set(["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com",
    "yahoo.com", "yahoo.ca", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "shaw.ca", "telus.net"]);
  const calendarsOf = (m) => m.calendars || (m.calendar ? [m.calendar] : []);
  const domainOf = (email) => (/@([^@\s>]+)$/.exec(String(email || "").toLowerCase()) || [])[1] || "";
  function ownAddresses(meetings) {
    const own = new Set();
    for (const m of meetings) for (const c of calendarsOf(m)) {
      const address = c.split(" / ")[0].toLowerCase();
      if (address.includes("@")) own.add(address);
    }
    return own;
  }
  // Organizations in the meeting, excluding your own accounts and personal mail services.
  function meetingDomains(m, own = ownAddresses([m])) {
    const ownDomains = new Set([...own].map(domainOf));
    const counts = new Map();
    for (const a of m.attendees || []) {
      const d = domainOf(a.email);
      if (!d || own.has(a.email.toLowerCase()) || ownDomains.has(d) || publicDomains.has(d)) continue;
      counts.set(d, (counts.get(d) || 0) + 1);
    }
    return [...counts].sort((a, b) => b[1] - a[1]).map(([d]) => d);
  }
  function domainRule(s, domain) {
    for (let d = domain; d.includes("."); d = d.slice(d.indexOf(".") + 1))
      if (Object.hasOwn(s.rules, "domain:" + d)) return { key: "domain:" + d, task: s.rules["domain:" + d] };
    return null;
  }
  const usable = (s, id) => {
    const { task, engagement, client } = context(s, id);
    return !!(task && !task.archived && engagement && !engagement.archived && client && !client.archived);
  };
  function suggestedTask(s, meeting, own) {
    const candidates = [s.rules[meeting.series]];
    for (const d of meetingDomains(meeting, own)) candidates.push(domainRule(s, d)?.task);
    for (const c of calendarsOf(meeting)) candidates.push(s.rules["calendar:" + c]);
    candidates.push(meeting.task);
    return candidates.find((id) => id && usable(s, id)) || "";
  }
  // Domains in a meeting that have never been asked about.
  function newDomains(s, meeting, own) {
    return meetingDomains(meeting, own).filter((d) => !domainRule(s, d));
  }
  // Outlook can hold the same invitation in more than one synchronized calendar.
  function mergeMeetings(rows) {
    const byId = new Map();
    for (const row of rows) {
      const seen = byId.get(row.id);
      if (!seen) {
        byId.set(row.id, { ...row, calendars: calendarsOf(row), attendees: [...(row.attendees || [])] });
        continue;
      }
      for (const c of calendarsOf(row)) if (!seen.calendars.includes(c)) seen.calendars.push(c);
      for (const a of row.attendees || [])
        if (!seen.attendees.some((x) => x.email === a.email && x.name === a.name)) seen.attendees.push(a);
    }
    return [...byId.values()];
  }
  const started = (m, now) => stamp(m.date, m.start) <= now;
  function pendingMeetings(s, meetings, scope, now = Date.now()) {
    const handled = new Set(s.ignored);
    for (const entry of s.entries) for (const ref of entry.refs || []) handled.add(ref.id);
    const own = ownAddresses(meetings);
    return meetings.filter((m) => started(m, now) && !handled.has(m.id) && !(m.series && handled.has(m.series)) &&
      !calendarsOf(m).some((c) => s.rules["calendar:" + c] === SKIP) &&
      (!scope || context(s, suggestedTask(s, m, own)).client?.id === scope));
  }
  // The note line a meeting contributes to an entry: title, then who attended.
  // A pulled meeting becomes one line of the entry's notes: its time and title.
  function meetingNote(m) {
    return "• " + m.start + "–" + m.end + " " + m.title;
  }
  // Who else attended, for reviewing a meeting. Long invitations are shortened.
  function meetingPeople(m, own = ownAddresses([m])) {
    const people = (m.attendees || [])
      .filter((a) => !own.has(String(a.email).toLowerCase()))
      .map((a) => a.name || a.email)
      .filter(Boolean);
    return people.slice(0, 6).join(", ") + (people.length > 6 ? ", +" + (people.length - 6) + " more" : "");
  }
  // Remember what the user confirmed so the next meeting lands in the same place.
  function learnMeeting(s, m, task, remember = [], own) {
    if (m.series) s.rules[m.series] = task;
    for (const d of newDomains(s, m, own)) s.rules["domain:" + d] = remember.includes(d) ? task : "";
  }
  // Pull several meetings into one entry: the span runs first start to last end, and the gaps become break time.
  function meetingSpan(list) {
    const ranges = list.map((m) => [stamp(m.date, m.start), stamp(m.date, m.end)]).sort((a, b) => a[0] - b[0]);
    let covered = 0, cursor = -Infinity;
    for (const [a, b] of ranges) {
      if (b <= cursor) continue;
      covered += b - Math.max(a, cursor);
      cursor = b;
    }
    const start = ranges[0][0], end = Math.max(...ranges.map((r) => r[1]));
    return { start, end, breakMinutes: (end - start - covered) / 60000, minutes: covered / 60000 };
  }
  function reviewMeeting(s, m, fields, linkId) {
    if (meetEntry(s, m.id)) throw Error("This meeting already has a time entry.");
    const a = stamp(m.date, m.start),
      b = stamp(m.date, m.end);
    if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) throw Error("Choose a meeting with a valid time range.");
    if (!activeTasks(s).some((t) => t.id === fields.task)) throw Error("Choose a client and task.");
    const ref = { id: m.id, fingerprint: fingerprint(m) };
    if (linkId) {
      const entry = s.entries.find((e) => e.id === linkId && e.task === fields.task &&
        e.start != null && overlap(a, b, e.start, e.end));
      if (!entry) throw Error("Choose an overlapping entry for the same task.");
      entry.refs = [...(entry.refs || []), ref];
      entry.note = [entry.note, meetingNote(m), fields.note].filter(Boolean).join("\n");
    } else {
      const end = a + Math.round(fields.minutes * 60000);
      if (!Number.isFinite(fields.minutes) || !Number.isFinite(new Date(end).getTime()) || end <= a)
        throw Error("Enter a valid duration.");
      s.entries.push({
        id: uid(),
        task: fields.task,
        date: m.date,
        start: a,
        end,
        breakMinutes: 0,
        minutes: fields.minutes,
        billable: context(s, fields.task).engagement.billable,
        note: [meetingNote(m), fields.note].filter(Boolean).join("\n"),
        source: "Calendar",
        refs: [ref],
      });
    }
    learnMeeting(s, m, fields.task, fields.remember || [], fields.own);
  }
  // Mark a meeting as recorded inside time that already overlaps it. Its line joins that entry's notes,
  // and a recurring series learns the entry's task. Organizations are left to be asked about later.
  function linkMeeting(s, m, entryId) {
    if (meetEntry(s, m.id)) throw Error("This meeting already has a time entry.");
    const a = stamp(m.date, m.start),
      b = stamp(m.date, m.end);
    const entry = s.entries.find((e) => e.id === entryId && e.start != null && overlap(a, b, e.start, e.end));
    if (!entry) throw Error("Choose recorded time that overlaps this meeting.");
    entry.refs = [...(entry.refs || []), { id: m.id, fingerprint: fingerprint(m) }];
    entry.note = [entry.note, meetingNote(m)].filter(Boolean).join("\n");
    if (m.series) s.rules[m.series] = entry.task;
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
    durationText,
    hours,
    reportPeriod,
    reportCycle,
    seed,
    samples,
    sampleCalendar,
    context,
    activeTasks,
    clientTimerTasks,
    startClient,
    isPlanned,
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
    mergeMeetings,
    ownAddresses,
    meetingDomains,
    newDomains,
    meetingNote,
    meetingPeople,
    linkMeeting,
    learnMeeting,
    meetingSpan,
    SKIP,
  };
});
