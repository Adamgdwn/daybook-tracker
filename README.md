# Daybook

Track time across clients and send each company a report of its hours and work notes. Daybook is free, works offline, and keeps your records on your computer.

**[Try Daybook as a single HTML file](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.2.0/Daybook.html)** · Save the file, then double-click it. Use a regular browser window and return in the same browser profile. You can take your work into the desktop app later.

For everyday tracking, the installed edition saves directly to a workspace file. These downloads are part of the [cross-platform preview](https://github.com/Adamgdwn/daybook-tracker/releases/tag/v0.2.0).

| Your computer | Download | First launch |
| --- | --- | --- |
| Mac with macOS 13.5 or later | [Apple silicon](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.2.0/Daybook-macOS-arm64.zip) · [Intel](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.2.0/Daybook-macOS-x64.zip) | Open the ZIP and drag **Daybook** to **Applications**. The preview is unnotarized. [Mac opening instructions](docs/getting-started.md#mac) |
| Ubuntu, Debian or Linux Mint | [Intel/AMD 64-bit](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.2.0/Daybook-Linux-amd64.deb) · [ARM64](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.2.0/Daybook-Linux-arm64.deb) | Open the package with your software installer, then launch **Daybook** from Applications. |
| Windows, Intel/AMD 64-bit | [Windows ZIP](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.2.0/Daybook-Windows-x64.zip) | Right-click the ZIP, choose **Extract All**, then double-click **Open Daybook.cmd**. |

[See the calendar](#review-your-week) · [See a two-week report](#report-client-hours) · [Getting started guide](docs/getting-started.md)

## Record your first entry

1. Open your download using the directions above. Daybook opens in your browser with an empty client list.
2. In the sidebar, open **Workspace setup → Add a client**. Enter a name, click **Add client**, then **Done**. Daybook creates a **General** engagement for you.
3. Select your client in the sidebar. Click **Start timer** when you begin and **End timer** when you finish. Open **Calendar** and select today to see your saved entry.

Already finished the work? Open **Quick entry**, choose or create a task, enter a duration such as `45m`, and add a note you’d like the client to see. Click **Save entry**.

## Track a day across clients

Pin tasks you repeat, such as design reviews or supplier interviews. Starting another task closes the previous timer. **Daily coverage** adds up recorded time across clients. The screenshots below use fictional clients. Your own client list and time ledger start empty.

![Daily Workspace with a timer running for Tidemark Studio, 4 hours 15 minutes recorded across three clients, pinned tasks, and a meeting inbox.](docs/images/daily-workspace.png)

## Review your week

Open **Calendar → Week**. The example shows **12h 30m** across three clients. Select Wednesday and the entries below the grid show where its **2h 30m** went. The design review took 90 minutes and the supplier interview took an hour. Filled dots mark recorded time. Hollow dots mark meetings you can review after they end.

![Week of November 22–28 with daily totals and a color for each client. Wednesday, November 25 is selected, with two recorded entries and three meeting suggestions.](docs/images/calendar-week.png)

## Report client hours

Open **Company reports**, choose a **Company**, and set **From** and **Through**. Both dates count. For a two-week report, choose a Monday and the Sunday 13 days later. You can use the same fields for any billing period.

![Tidemark Studio company report for November 16–29, 2026. Seven entries total 9 hours 30 minutes, with 8 hours 15 minutes billable and 1 hour 15 minutes non-billable. The company, dates, and export buttons are visible.](docs/images/biweekly-company-report.png)

Here, Tidemark Studio has **9h 30m recorded** and **8h 15m billable**. **Download Excel** gives you the numbers in a spreadsheet. **Print / PDF** gives the client a page with their dates, hours, and work notes. [See the client’s copy](docs/getting-started.md#export-one-companys-report)

## Data, meetings, and backups

Every edition includes the time-entry calendar, meeting review, vacation tracker, and Excel and printable company reports. The inbox starts with sample meetings. Live calendar capture is available in the Windows desktop edition with classic Outlook.

Use **Workspace setup → Download backup** to keep a copy of all your work. In another edition, choose **Restore backup** and select that file. HTML saves in the current browser profile, so make a backup before clearing browser data or moving the file. [Backup and storage guide](docs/getting-started.md#back-up-or-move-to-another-pc)

## Help shape Daybook

What did you have to type twice? Which label made you stop and think? Tell us what you were trying to do. A sketch or screenshot with invented client details is welcome. [Suggest a feature or design change](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml) · [Contribute code](CONTRIBUTING.md)

Daybook is available under the [MIT license](LICENSE). Bundled components carry their [own notices](licenses).
