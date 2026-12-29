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
  // Holidays by region. Each line of the lists below is one holiday: its rule, its name and, in brackets, the years it
  // applies to, such as [2021-] or [-2019]. A rule is one of:
  //   07-01        a fixed date                07-01>mon    the same, moved to Monday when it falls on a Sunday
  //   3mon02       third Monday of February    mon<05-25    the Monday before May 25
  //   tue>=11-02   first Tuesday on or after November 2     easter-2    days from Easter Sunday
  // An ending of /2 or /4 keeps every second or fourth year: tue>=11-02/2 is an even-year election. 01-20/4+1 is the
  // year after. sun<03-01-2 is two days before the last Sunday of February.
  const isoDate = (year, month, d) => year + "-" + pad(month) + "-" + pad(d);
  const weekdayOf = (date) => new Date(date + "T12:00:00").getDay();
  const weekdays = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  // The first given weekday on or after a date.
  const weekdayFrom = (date, name) => shiftDate(date, (weekdays.indexOf(name) - weekdayOf(date) + 7) % 7);
  // Easter Sunday in the Gregorian calendar (the Meeus/Jones/Butcher method).
  function easterSunday(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100;
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
    return isoDate(year, Math.floor(n / 31), (n % 31) + 1);
  }
  const holidayRules = [
    [/^(\d\d)-(\d\d)(>mon)?$/, (year, [, m, d, moves]) => {
      const date = isoDate(year, m, d);
      return moves && weekdayOf(date) === 0 ? shiftDate(date, 1) : date;
    }],
    [/^(\d)([a-z]{3})(\d\d)$/, (year, [, nth, name, m]) => shiftDate(weekdayFrom(isoDate(year, m, 1), name), 7 * (nth - 1))],
    [/^([a-z]{3})>=(\d\d)-(\d\d)$/, (year, [, name, m, d]) => weekdayFrom(isoDate(year, m, d), name)],
    [/^([a-z]{3})<(\d\d)-(\d\d)(-\d)?$/, (year, [, name, m, d, days]) =>
      shiftDate(weekdayFrom(isoDate(year, m, d), name), Number(days || 0) - 7)],
    [/^easter([+-]\d+)$/, (year, [, days]) => shiftDate(easterSunday(year), Number(days))],
  ];
  // The rule's date that year, or "" in a year it skips.
  function holidayDate(rule, year) {
    const [base, every] = rule.split("/");
    const [step, offset = 0] = (every || "1").split("+").map(Number);
    if (year % step !== offset) return "";
    for (const [pattern, find] of holidayRules) {
      const match = pattern.exec(base);
      if (match) return find(year, match);
    }
    throw Error("Unknown holiday rule: " + rule);
  }
  function parseHolidays(text) {
    return text.split("\n").filter((line) => line.trim()).map((line) => {
      const [, rule, name, from, to] = /^\s*(\S+) (.+?)(?: \[(\d*)-(\d*)\])?$/.exec(line);
      return { rule, name, from: Number(from || 0), to: Number(to || 9999) };
    });
  }
  // Holidays checked in December 2026 against each government's own list. Days a governor grants year by
  // year can't be predicted, so future ones are left out. Dates are the legal ones: a weekend holiday stays on its day unless the law itself moves it.
  // Where a government sets a standing holiday's date each year, only published years are listed.
  // Canada: statutory holidays under employment standards law, then ("others") days commonly given but not required.
  // United States: paid state office holidays. A state's list starts from the federal one, leaves out the rules in "not",
  // and a line with the same rule as a federal holiday replaces it.
  const canadaAlways = "01-01 New Year’s Day\neaster-2 Good Friday\n1mon09 Labour Day\n12-25 Christmas Day";
  const usFederal = `01-01 New Year’s Day
    3mon01 Martin Luther King Jr. Day [1986-]
    3mon02 Presidents’ Day
    mon<06-01 Memorial Day
    06-19 Juneteenth [2021-]
    07-04 Independence Day
    1mon09 Labor Day
    2mon10 Columbus Day
    11-11 Veterans Day
    4thu11 Thanksgiving Day
    12-25 Christmas Day`;
  const canada = [
    ["AB", "Alberta", `3mon02 Family Day [1990-]
      mon<05-25 Victoria Day
      07-01>mon Canada Day
      2mon10 Thanksgiving Day
      11-11 Remembrance Day`, `easter+1 Easter Monday
      1mon08 Heritage Day
      12-26 Boxing Day`],
    ["BC", "British Columbia", `2mon02 Family Day [2013-2018]
      3mon02 Family Day [2019-]
      mon<05-25 Victoria Day
      07-01>mon Canada Day
      1mon08 B.C. Day
      09-30 National Day for Truth and Reconciliation [2023-]
      2mon10 Thanksgiving Day
      11-11 Remembrance Day`, `easter+1 Easter Monday
      12-26 Boxing Day`],
    ["MB", "Manitoba", `3mon02 Louis Riel Day [2008-]
      mon<05-25 Victoria Day
      07-01 Canada Day
      09-30 Orange Shirt Day [2024-]
      2mon10 Thanksgiving Day`, `1mon08 Terry Fox Day
      11-11 Remembrance Day (special rules)
      12-26 Boxing Day`],
    ["NB", "New Brunswick", `3mon02 Family Day [2018-]
      07-01>mon Canada Day
      1mon08 New Brunswick Day
      11-11 Remembrance Day`, `mon<05-25 Victoria Day
      2mon10 Thanksgiving Day
      12-26 Boxing Day`],
    ["NL", "Newfoundland and Labrador", `07-01 Memorial Day / Canada Day
      11-11 Remembrance Day`, `2mon10 Thanksgiving Day
      12-26 Boxing Day`],
    ["NT", "Northwest Territories", `mon<05-25 Victoria Day
      06-21 National Indigenous Peoples Day [2002-]
      07-01 Canada Day
      1mon08 Civic Holiday
      09-30 National Day for Truth and Reconciliation [2022-]
      2mon10 Thanksgiving Day
      11-11 Remembrance Day`, `easter+1 Easter Monday
      12-26 Boxing Day`],
    ["NS", "Nova Scotia", `3mon02 Nova Scotia Heritage Day [2015-]
      07-01 Canada Day`, `easter+1 Easter Monday
      mon<05-25 Victoria Day
      1mon08 Natal Day
      11-11 Remembrance Day (special rules)`],
    ["NU", "Nunavut", `mon<05-25 Victoria Day
      07-01 Canada Day
      07-09 Nunavut Day [2020-]
      1mon08 Civic Holiday
      09-30 National Day for Truth and Reconciliation [2022-]
      2mon10 Thanksgiving Day
      11-11 Remembrance Day`, ""],
    ["ON", "Ontario", `3mon02 Family Day [2008-]
      mon<05-25 Victoria Day
      07-01>mon Canada Day
      2mon10 Thanksgiving Day
      12-26 Boxing Day`, `easter+1 Easter Monday
      1mon08 Civic Holiday
      11-11 Remembrance Day`],
    ["PE", "Prince Edward Island", `2mon02 Islander Day [2009-2009]
      3mon02 Islander Day [2010-]
      07-01 Canada Day
      09-30 National Day for Truth and Reconciliation [2022-]
      11-11 Remembrance Day`, ""],
    ["QC", "Quebec", `mon<05-25 National Patriots’ Day
      06-24>mon Québec National Holiday
      07-01>mon Canada Day
      2mon10 Thanksgiving Day`, "easter+1 Easter Monday"],
    ["SK", "Saskatchewan", `01-01>mon New Year’s Day
      3mon02 Family Day [2007-]
      mon<05-25 Victoria Day
      07-01>mon Canada Day
      1mon08 Saskatchewan Day
      2mon10 Thanksgiving Day
      11-11>mon Remembrance Day
      12-25>mon Christmas Day`, `easter+1 Easter Monday
      12-26 Boxing Day`],
    ["YT", "Yukon", `mon<05-25 Victoria Day
      06-21 National Indigenous Peoples Day [2017-]
      07-01 Canada Day
      3mon08 Discovery Day
      09-30 National Day for Truth and Reconciliation [2023-]
      2mon10 Thanksgiving Day
      11-11 Remembrance Day`, `sun<03-01-2 Heritage Day
      easter+1 Easter Monday
      12-26 Boxing Day`],
  ];
  const unitedStates = [
    ["AL", "Alabama", "", `3mon01 Martin Luther King Jr. and Robert E. Lee’s Birthday
      3mon02 George Washington and Thomas Jefferson’s Birthday
      4mon04 Confederate Memorial Day
      1mon06 Jefferson Davis’ Birthday
      2mon10 Columbus Day / Fraternal Day / American Indian Heritage Day
      fri>=11-23 Day after Thanksgiving`],
    ["AK", "Alaska", "2mon10", `mon<04-01 Seward’s Day
      06-19 Juneteenth [2025-]
      10-18 Alaska Day`],
    ["AZ", "Arizona", "06-19", `3mon01 Martin Luther King Jr. / Civil Rights Day
      3mon02 Lincoln/Washington Presidents’ Day`],
    ["AR", "Arkansas", "06-19 2mon10", `3mon02 George Washington’s Birthday and Daisy Gatson Bates Day
      12-24 Christmas Eve`],
    ["CA", "California", "06-19 2mon10", `03-31 Cesar Chavez Day [-2025]
      03-31 Farmworkers Day [2026-]
      fri>=11-23 Day after Thanksgiving`],
    ["CO", "Colorado", "", `06-19 Juneteenth [2022-]
      2mon10 Columbus Day [-2019]
      1mon10 Frances Xavier Cabrini Day [2020-]`],
    ["CT", "Connecticut", "", `02-12 Lincoln’s Birthday
      3mon02 Washington’s Birthday
      easter-2 Good Friday
      06-19 Juneteenth [2023-]`],
    ["DE", "Delaware", "3mon02 2mon10", `easter-2 Good Friday
      06-19 Juneteenth [2022-]
      tue>=11-02/2 Election Day
      fri>=11-23 Day after Thanksgiving`],
    ["DC", "District of Columbia", "", `01-20>mon/4+1 Inauguration Day
      3mon02 Washington’s Birthday
      04-16 Emancipation Day
      2mon10 Columbus Day [-2018]
      2mon10 Indigenous Peoples’ Day [2019-]`],
    ["FL", "Florida", "3mon02 06-19 2mon10", "fri>=11-23 Day after Thanksgiving"],
    ["GA", "Georgia", "3mon02", `easter-2 State Holiday [2025-2027]
      06-19 Juneteenth [2022-]
      fri>=11-23 State Holiday
      12-26 Washington’s Birthday [2025-2025]
      12-24 Washington’s Birthday [2026-2026]
      12-23 Washington’s Birthday [2027-2027]`],
    ["HI", "Hawaii", "06-19 2mon10", `03-26 Prince Jonah Kūhiō Kalanianaʻole Day
      easter-2 Good Friday
      06-11 King Kamehameha I Day
      3fri08 Statehood Day
      tue>=11-02/2 Election Day`],
    ["ID", "Idaho", "", "3mon01 Martin Luther King Jr. / Idaho Human Rights Day"],
    ["IL", "Illinois", "", `02-12 Lincoln’s Birthday
      06-19 Juneteenth [2022-]
      tue>=11-02/2 Election Day [2022-]
      fri>=11-23 Day after Thanksgiving`],
    ["IN", "Indiana", "3mon02 06-19", `easter-2 Good Friday
      tue>=05-02 Primary Election Day
      tue>=11-02 Election Day
      fri>=11-23 Lincoln’s Birthday
      12-24 Washington’s Birthday [2026-2026]
      12-23 Washington’s Birthday [2027-2027]`],
    ["IA", "Iowa", "3mon02 06-19 2mon10", "fri>=11-23 Day after Thanksgiving"],
    ["KS", "Kansas", "3mon02 2mon10", `06-19 Juneteenth [2024-]
      fri>=11-23 Day after Thanksgiving`],
    ["KY", "Kentucky", "3mon02 2mon10", `06-19 Juneteenth [2024-]
      tue>=11-02/4 Presidential Election Day
      fri>=11-23 Day after Thanksgiving
      12-24 Christmas extra day [2026-2026]
      12-31 New Year’s extra day [2026-2026]
      12-23 Christmas extra day [2027-2027]
      12-30 New Year’s extra day [2027-2027]`],
    ["LA", "Louisiana", "3mon02 2mon10", `easter-47 Mardi Gras
      easter-2 Good Friday
      06-19 Juneteenth [2022-]
      tue>=11-02/2 Election Day`],
    ["ME", "Maine", "", `3mon04 Patriots’ Day
      06-19 Juneteenth [2022-]
      2mon10 Columbus Day [-2018]
      2mon10 Indigenous Peoples’ Day [2019-]
      fri>=11-23 Day after Thanksgiving`],
    ["MD", "Maryland", "", `06-19 Juneteenth [2022-]
      tue>=11-02/2 Election Day
      fri>=11-23 American Indian Heritage Day`],
    ["MA", "Massachusetts", "", "3mon04 Patriots’ Day"],
    ["MI", "Michigan", "2mon10", `06-19 Juneteenth [2022-]
      tue>=11-02/2 Election Day
      fri>=11-23 Day after Thanksgiving
      12-24 Christmas Eve
      12-31 New Year’s Eve`],
    ["MN", "Minnesota", "2mon10", `06-19 Juneteenth [2023-]
      fri>=11-23 Day after Thanksgiving`],
    ["MS", "Mississippi", "06-19 2mon10", `3mon01 Martin Luther King Jr. and Robert E. Lee’s Birthdays
      mon<05-01 Confederate Memorial Day
      mon<06-01 Memorial Day / Jefferson Davis’ Birthday`],
    ["MO", "Missouri", "", `02-12 Lincoln’s Birthday
      3mon02 Washington’s Birthday
      05-08 Truman Day`],
    ["MT", "Montana", "06-19", `2mon10 Columbus Day [-2024]
      2mon10 Indigenous Peoples’ Day / Columbus Day [2025-]
      tue>=11-02/2 Election Day [-2022]`],
    ["NE", "Nebraska", "", `fri<05-01 Arbor Day
      06-19 Juneteenth [2022-]
      fri>=11-23 Day after Thanksgiving`],
    ["NV", "Nevada", "2mon10", `06-19 Juneteenth [2023-]
      fri<11-01 Nevada Day
      fri>=11-23 Family Day`],
    ["NH", "New Hampshire", "06-19 2mon10", `3mon01 Martin Luther King Jr. / Civil Rights Day
      fri>=11-23 Day after Thanksgiving`],
    ["NJ", "New Jersey", "06-19", `easter-2 Good Friday
      3fri06 Juneteenth [2021-]
      tue>=11-02 Election Day`],
    ["NM", "New Mexico", "3mon02", `06-19 Juneteenth [2022-]
      2mon10 Indigenous Peoples’ Day
      fri>=11-23 Presidents’ Day (observed)`],
    ["NY", "New York", "", `3mon02 Washington’s Birthday
      06-19 Juneteenth [2020-]`],
    ["NC", "North Carolina", "3mon02 06-19 2mon10", `easter-2 Good Friday
      fri>=11-23 Day after Thanksgiving
      12-24 Christmas holiday [2026-2027]
      12-28 Christmas holiday [2026-2026]
      12-23 Christmas holiday [2027-2027]
      12-27 Christmas holiday [2027-2027]`],
    ["ND", "North Dakota", "06-19 2mon10", "easter-2 Good Friday"],
    ["OH", "Ohio", "", ""],
    ["OK", "Oklahoma", "06-19 2mon10", `fri>=11-23 Day after Thanksgiving
      12-24 Christmas holiday [2026-2027]
      12-23 Christmas holiday [2027-2027]`],
    ["OR", "Oregon", "2mon10", `06-19 Juneteenth [2022-]
      fri>=11-23 Day after Thanksgiving`],
    ["PA", "Pennsylvania", "", `06-19 Juneteenth [2019-]
      2mon10 Columbus Day / Indigenous Peoples’ Day [-2025]
      2mon10 Indigenous Peoples’ Day [2026-]
      fri>=11-23 Day after Thanksgiving`],
    ["RI", "Rhode Island", "3mon02", `06-19 Juneteenth [2024-]
      2mon08 Victory Day
      tue>=11-02/2 Election Day`],
    ["SC", "South Carolina", "06-19 2mon10", `05-10 Confederate Memorial Day
      fri>=11-23 Day after Thanksgiving
      12-24 Christmas Eve
      12-26 Day after Christmas`],
    ["SD", "South Dakota", "", `06-19 Juneteenth [2022-]
      2mon10 Native Americans’ Day`],
    ["TN", "Tennessee", "2mon10", `easter-2 Good Friday
      06-19 Juneteenth [2023-]
      fri>=11-23 Day after Thanksgiving`],
    ["TX", "Texas", "06-19 2mon10", `fri>=11-23 Day after Thanksgiving
      12-24 Christmas Eve
      12-26 Day after Christmas`],
    ["UT", "Utah", "", `3mon02 Washington and Lincoln Day [-2026]
      3mon02 Presidents’ Day [2027-]
      3mon06 Juneteenth [2022-2026]
      06-19 Juneteenth [2027-]
      07-24 Pioneer Day`],
    ["VT", "Vermont", "", `1tue03 Town Meeting Day
      06-19 Juneteenth [2027-]
      08-16 Bennington Battle Day [-2025]
      2mon10 Indigenous Peoples’ Day [2026-]
      fri>=11-23 Day after Thanksgiving`],
    ["VA", "Virginia", "", `3mon02 George Washington Day
      06-19 Juneteenth [2020-]
      2mon10 Columbus Day / Yorktown Victory Day
      tue>=11-02 Election Day [2020-]
      fri>=11-23 Day after Thanksgiving`],
    ["WA", "Washington", "2mon10", `06-19 Juneteenth [2022-]
      fri>=11-23 Native American Heritage Day`],
    ["WV", "West Virginia", "", `2tue05/2 Primary Election Day
      06-19 Juneteenth [2021-2024]
      06-20 West Virginia Day
      tue>=11-02/2 Election Day
      fri>=11-23 Lincoln’s Day`],
    ["WI", "Wisconsin", "3mon02 06-19 2mon10 11-11", `12-24 Christmas Eve
      12-31 New Year’s Eve`],
    ["WY", "Wyoming", "06-19 2mon10", ""],
  ];
  // A region's own line replaces a shared one with the same rule, or the same rule moved off a Sunday.
  const without = (list, rules) => list.filter((h) => !rules.includes(h.rule));
  const plainRules = (list) => list.map((h) => h.rule.replace(">mon", ""));
  const always = parseHolidays(canadaAlways), federal = parseHolidays(usFederal);
  const byName = (list) => list.sort((a, b) => a.name.localeCompare(b.name));
  const holidayCountries = [
    { code: "CA", name: "Canada", division: "province or territory", label: "Stat holiday", note: "optional", noteLabel: "Optional holiday",
      regions: byName(canada.map(([code, name, text, others]) => {
        const own = parseHolidays(text);
        return { code: "CA-" + code, name, holidays: [...without(always, plainRules(own)), ...own], others: parseHolidays(others) };
      })) },
    { code: "US", name: "United States", division: "state", label: "State holiday", note: "federal", noteLabel: "Federal holiday, state offices open",
      regions: byName(unitedStates.map(([code, name, not, text]) => {
        const own = parseHolidays(text);
        return { code: "US-" + code, name, holidays: [...without(federal, [...not.split(" "), ...plainRules(own)]), ...own], others: federal };
      })) },
  ];
  // "" means no holidays. A workspace imported from the original tracker, an Alberta workbook, shows Alberta until a
  // region is chosen.
  function holidayRegion(s) {
    const code = s.settings.holidayRegion ?? (s.originalTracker ? "CA-AB" : "");
    const country = holidayCountries.find((c) => c.code === code.slice(0, 2));
    const region = country?.regions.find((r) => r.code === code);
    return region ? { ...region, country } : null;
  }
  const holidayYears = new Map();
  // The region's holidays that year, by date. One with a note (optional or federal) is not its legal holiday.
  function regionHolidays(region, year) {
    const key = region?.code + "/" + year;
    if (!region) return new Map();
    if (!holidayYears.has(key)) {
      const found = new Map();
      for (const [note, list] of [["", region.holidays], [region.country.note, region.others]]) {
        for (const h of list) {
          const date = year >= h.from && year <= h.to ? holidayDate(h.rule, year) : "";
          if (!date) continue;
          const same = found.get(date);
          if (!same) found.set(date, { name: h.name, note });
          else if (same.note === note) same.name += " / " + h.name;
        }
      }
      holidayYears.set(key, new Map([...found].sort(([a], [b]) => a.localeCompare(b))));
    }
    return holidayYears.get(key);
  }
  const holidayOn = (region, date) => regionHolidays(region, Number(date.slice(0, 4))).get(date);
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
      settings: { target: 450, home: "", outlook: false, holidayRegion: "" },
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
    // Holidays come from the chosen region's rules, as on the calendar. The rows imported from the old workbook had wrong
    // dates; they stay in originalTracker.statHolidays and are shown only under the original records.
    const region = holidayRegion(s);
    for (const [date, h] of regionHolidays(region, year)) {
      add({ kind: "holiday", id: "holiday/" + date, type: "Stat", name: h.name, start: date, end: date,
        days: 0, hours: 0, status: h.note ? region.country.noteLabel : region.country.label, source: "Holiday" });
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
  //   "calendar:<Outlook calendar label>"    -> suggested task for that calendar ("" = none)
  //   "exclude:<Outlook calendar label>"     -> "@skip" when that calendar's meetings are not included
  // Before December 29, 2026 "calendar:" also held "@skip". That still counts as not included.
  // Older workspaces can also hold "domain:<email domain>" keys. They are no longer read.
  const SKIP = "@skip";
  const calendarIncluded = (s, label) => s.rules["exclude:" + label] !== SKIP && s.rules["calendar:" + label] !== SKIP;
  // Include or leave out one calendar. Its suggested task is kept either way.
  function includeCalendar(s, label, include) {
    if (s.rules["calendar:" + label] === SKIP) s.rules["calendar:" + label] = "";
    if (include) delete s.rules["exclude:" + label];
    else s.rules["exclude:" + label] = SKIP;
  }
  const calendarsOf = (m) => m.calendars || (m.calendar ? [m.calendar] : []);
  function ownAddresses(meetings) {
    const own = new Set();
    for (const m of meetings) for (const c of calendarsOf(m)) {
      const address = c.split(" / ")[0].toLowerCase();
      if (address.includes("@")) own.add(address);
    }
    return own;
  }
  const usable = (s, id) => {
    const { task, engagement, client } = context(s, id);
    return !!(task && !task.archived && engagement && !engagement.archived && client && !client.archived);
  };
  function suggestedTask(s, meeting) {
    const candidates = [s.rules[meeting.series]];
    for (const c of calendarsOf(meeting)) if (calendarIncluded(s, c)) candidates.push(s.rules["calendar:" + c]);
    candidates.push(meeting.task);
    return candidates.find((id) => id && usable(s, id)) || "";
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
      // Answered from any one account is answered.
      if (!row.unanswered) seen.unanswered = false;
      if (!row.away) seen.away = false;
      if (!row.free) seen.free = false;
      for (const a of row.attendees || [])
        if (!seen.attendees.some((x) => x.email === a.email && x.name === a.name)) seen.attendees.push(a);
    }
    return [...byId.values()];
  }
  // When Outlook cannot read one calendar, keep the meetings last read from it.
  function keepUnread(previous, result) {
    const failed = new Set((result.calendars || []).filter((c) => c.failed).map((c) => c.label));
    const read = new Set(result.events.map((m) => m.id));
    return result.events.concat(previous.filter((m) => !read.has(m.id) && calendarsOf(m).some((c) => failed.has(c))));
  }
  // Outlook can hold a meeting that ends when it starts. It counts as one minute so it can still overlap recorded time.
  function meetingRange(m) {
    const start = stamp(m.date, m.start);
    return [start, Math.max(stamp(m.date, m.end), start + 60000)];
  }
  const meetingTimes = (m) => (m.end === m.start ? m.start : m.start + "–" + m.end);
  // An out-of-office item is often a copy that blocks time on one calendar for a meeting held on another.
  // It counts as a copy when meetings on other included calendars cover at least half of its time.
  function awayCopy(s, m, meetings) {
    if (!m.away) return false;
    const mine = calendarsOf(m), [a, b] = meetingRange(m);
    let covered = 0, cursor = a;
    const others = meetings.filter((x) => !x.away && !x.free && x.date === m.date &&
      calendarsOf(x).some((c) => calendarIncluded(s, c)) && !calendarsOf(x).some((c) => mine.includes(c)))
      .map((x) => [stamp(x.date, x.start), stamp(x.date, x.end)]).sort((x, y) => x[0] - y[0]);
    for (const [from, to] of others) {
      const start = Math.max(from, cursor), end = Math.min(to, b);
      if (end > start) { covered += end - start; cursor = end; }
    }
    return covered * 2 >= b - a;
  }
  const started = (m, now) => stamp(m.date, m.start) <= now;
  function pendingMeetings(s, meetings, scope, now = Date.now()) {
    const handled = new Set(s.ignored);
    for (const entry of s.entries) for (const ref of entry.refs || []) handled.add(ref.id);
    return meetings.filter((m) => started(m, now) && !handled.has(m.id) && !(m.series && handled.has(m.series)) &&
      // A meeting on two calendars is offered while either one is included.
      (!calendarsOf(m).length || calendarsOf(m).some((c) => calendarIncluded(s, c))) && !awayCopy(s, m, meetings) &&
      (!scope || context(s, suggestedTask(s, m)).client?.id === scope));
  }
  // The note line a meeting contributes to an entry: title, then who attended.
  // A pulled meeting becomes one line of the entry's notes: its time and title.
  function meetingNote(m) {
    return "• " + meetingTimes(m) + " " + m.title;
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
  function learnMeeting(s, m, task) {
    if (m.series) s.rules[m.series] = task;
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
    learnMeeting(s, m, fields.task);
  }
  // Work already recorded on the meeting's day, which the meeting can join without adding time.
  // Entries whose hours cover it come first, then entries for the client it suggests. Time off is left out.
  function meetingEntries(s, m) {
    const [a, b] = meetingRange(m), suggested = suggestedTask(s, m);
    const client = suggested && context(s, suggested).client?.id;
    const covers = (e) => e.start != null && overlap(a, b, e.start, e.end);
    const rank = (e) => (covers(e) ? 0 : 2) + (client && context(s, e.task).client?.id === client ? 0 : 1);
    return s.entries.filter((e) => (e.date === m.date || covers(e)) && !timeOffType(s, e)).sort((x, y) => rank(x) - rank(y));
  }
  // Mark a meeting as recorded inside an entry from its day. Its line joins that entry's notes, the entry's
  // time and billing stay as they are, and a recurring series learns the entry's task unless it belongs to another client.
  function linkMeeting(s, m, entryId) {
    if (meetEntry(s, m.id)) throw Error("This meeting already has a time entry.");
    const entry = meetingEntries(s, m).find((e) => e.id === entryId);
    if (!entry) throw Error("Choose work recorded on the day of this meeting.");
    entry.refs = [...(entry.refs || []), { id: m.id, fingerprint: fingerprint(m) }];
    entry.note = [entry.note, meetingNote(m)].filter(Boolean).join("\n");
    const suggested = suggestedTask(s, m);
    if (!suggested || context(s, suggested).client?.id === context(s, entry.task).client?.id) learnMeeting(s, m, entry.task);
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
    holidayCountries,
    holidayRegion,
    regionHolidays,
    holidayOn,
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
    awayCopy,
    meetingRange,
    meetingTimes,
    reviewMeeting,
    mergeMeetings,
    ownAddresses,
    meetingNote,
    meetingPeople,
    linkMeeting,
    meetingEntries,
    learnMeeting,
    meetingSpan,
    SKIP,
    calendarIncluded,
    includeCalendar,
    keepUnread,
  };
});
