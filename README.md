# Daybook

Track time across clients and send each company a report of its hours and work notes. Daybook is free, works offline, and keeps your records on your computer.

**[Try Daybook as a single HTML file](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.6.0/Daybook.html)** · Save the file, then double-click it. Use a regular browser window and return in the same browser profile. You can take your work into the desktop app later.

Want to look around first? [Open the sample workspace](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.6.0/Daybook-Demo.html) by saving the file and double-clicking it. It contains fictional clients and keeps its work separate from your own.

For everyday tracking, the [Daybook 0.6.0 desktop downloads](https://github.com/Adamgdwn/daybook-tracker/releases/tag/v0.6.0) save directly to a workspace file.

| Your computer | Download | First launch |
| --- | --- | --- |
| Mac with macOS 13.5 or later | [Apple silicon](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.6.0/Daybook-macOS-arm64.zip) · [Intel](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.6.0/Daybook-macOS-x64.zip) | Open the ZIP and drag **Daybook** to **Applications**. The Mac app is unnotarized. [Mac opening instructions](docs/getting-started.md#mac) |
| Ubuntu, Debian or Linux Mint | [Intel/AMD 64-bit](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.6.0/Daybook-Linux-amd64.deb) · [ARM64](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.6.0/Daybook-Linux-arm64.deb) | Open the package with your software installer, then launch **Daybook** from Applications. |
| Windows, Intel/AMD 64-bit | [Windows ZIP](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.6.0/Daybook-Windows-x64.zip) | Right-click the ZIP, choose **Extract All**, then double-click **Open Daybook.cmd**. Run **Create desktop shortcut.cmd** once to add the clock-and-pencil icon. |

[See the calendar](#review-your-week) · [See a two-week report](#report-client-hours) · [Getting started guide](docs/getting-started.md)

## Record your first entry

1. Open your download using the directions above. Daybook opens in your browser with an empty client list.
2. In the sidebar, open **Workspace setup → Add a client**. Enter a name, click **Add client**, then **Done**. Daybook creates a **General** engagement for you.
3. Select your client in the sidebar. Click **Start timer** when you begin and **End timer** when you finish. Open **Calendar** and select today to see your saved entry.

Use **Quick entry** to record hours for any date. Choose or create a task, enter a duration or start and end times, and click **Save entry**. Type a duration the way you think of it: `1h 30m`, `1:30`, `1.5` or `90m`. Time dated after today is saved as planned, and reports count it once its day arrives. Select an entry’s duration to revise it later.

## Track a day across clients

Pin tasks you repeat, such as design reviews or supplier interviews. Starting another task closes the previous timer. If a timer was left running, **Adjust** sets when the work ended. **Daily coverage** adds up recorded time across clients. The screenshots below use fictional clients. Your own client list and time ledger start empty.

![Daily Workspace with a timer running for Tidemark Studio, 4 hours 15 minutes recorded across three clients, pinned tasks, and meetings not yet recorded.](docs/images/daily-workspace.png)

## Review your week

Open **Calendar → Week**. The example shows **6h** across three clients. Select Wednesday, December 2 to see its four entries totaling **4h 15m**, including a 90-minute supplier interview. The calendar reports recorded time only. Meetings wait under **Not yet recorded** until you pull them into an entry.

![Week of November 29–December 5, 2026 with daily totals and a color for each client. Wednesday, December 2 is selected, with four recorded entries.](docs/images/calendar-week.png)

## Report client hours

Open **Company reports** and choose a **Company** and a **Period**: a month, two weeks or a week. The arrows step to the period before or after, and Daybook opens on the current period next time. To start two-week periods on a particular day, set **From** to that day. For any other range, choose **Custom dates** and set **From** and **Through**; both dates count. The example runs from November 19 through December 2.

![Tidemark Studio company report for November 19–December 2, 2026. Six entries total 7 hours 15 minutes, with 6 hours 30 minutes billable and 45 minutes non-billable. The company, two-week period, dates, and export buttons are visible.](docs/images/biweekly-company-report.png)

Here, Tidemark Studio has **7h 15m recorded**, of which **6h 30m is billable**. Each entry shows whether it is billable. **Download Excel** gives you the numbers in a spreadsheet. **Print / PDF** gives the client a page with their dates, hours, and work notes. [See the client’s copy](docs/getting-started.md#export-one-companys-report)

## Data, meetings, and backups

Every edition includes the time-entry calendar with holidays for your Canadian province or US state, meeting review, vacation tracker, and Excel and printable company reports. **Not yet recorded** starts with sample meetings. Live calendar capture is available in the Windows desktop edition with classic Outlook. It reads every synchronized calendar in the profile and sends each meeting to a client by its recurring series, its attendees' organization or its calendar.

Use **Workspace setup → Download backup** to keep a copy of all your work. In another edition, choose **Restore backup** and select that file. HTML saves in the current browser profile, so make a backup before clearing browser data or moving the file. [Backup and storage guide](docs/getting-started.md#back-up-or-move-to-another-pc)

## Help shape Daybook

What did you have to type twice? Which label made you stop and think? Tell us what you were trying to do. A sketch or screenshot with invented client details is welcome. [Suggest a feature or design change](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml) · [Contribute code](CONTRIBUTING.md)

Daybook is available under the [MIT license](LICENSE). Bundled components carry their [own notices](licenses).
