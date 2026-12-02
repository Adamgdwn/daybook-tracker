# Daybook

Track time across clients and send each company a report of its hours and work notes. Daybook is free and runs on your Windows PC. Your records stay on that computer.

**[Download Daybook for Windows](https://github.com/Adamgdwn/daybook-tracker/releases/latest/download/Daybook-Windows-x64.zip)** (64-bit Intel or AMD). You can open the download without a GitHub account.

[See the calendar](#review-your-week) · [See a two-week report](#report-client-hours) · [Getting started guide](docs/getting-started.md)

## Record your first entry

1. Right-click the downloaded ZIP, choose **Extract All**, then double-click **Open Daybook.cmd** in the extracted folder. Daybook opens in your browser.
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

Daybook saves your workspace under `%LOCALAPPDATA%\Daybook\workspace`. The meeting inbox starts with sample events. To use your own, select **Classic Outlook on this PC** in **Workspace settings**. Review a completed meeting to record its time. The guide explains how to [connect your calendar](docs/getting-started.md#turn-a-meeting-into-a-time-entry), [track vacation](docs/getting-started.md#record-time-off), and [back up your workspace](docs/getting-started.md#back-up-or-move-to-another-pc).

## Help shape Daybook

What did you have to type twice? Which label made you stop and think? Tell us what you were trying to do. A sketch or screenshot with invented client details is welcome. [Suggest a feature or design change](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml) · [Contribute code](CONTRIBUTING.md)

Daybook is available under the [MIT license](LICENSE). Bundled components carry their [own notices](licenses).
