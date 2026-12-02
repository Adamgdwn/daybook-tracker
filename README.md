# Daybook

Daybook is a free, local time tracker for independent consultants who split a day across several clients. Select a client, start a timer, and get on with the work. At the end of the week, pick a company and turn its hours and work notes into a report you can send.

**[Download Daybook for Windows x64](https://github.com/Adamgdwn/daybook-tracker/releases/latest/download/Daybook-Windows-x64.zip)** · [Getting started](docs/getting-started.md) · [Suggest a feature or design change](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml)

## Your first entry

1. Extract the downloaded ZIP with **Extract All** and double-click **Open Daybook.cmd**. Daybook opens in your default browser. The Windows download includes its runtime.
2. Open **Workspace setup → Add a client**, enter a name, and save. Daybook creates a **General** engagement so you can start right away.
3. Select the client in the sidebar. Choose **Start timer**, then **End timer**. Open **Calendar** and select today to see the saved entry.

### When you switch clients during the day

Pin work you do often, such as design reviews or site visits. Starting another task closes the previous timer. Use **Quick entry** for time you missed, or open **Meeting inbox** to review a completed meeting. Daybook remembers the client and task you choose for the next meeting in the same series.

![Daily Workspace with a running timer for Tidemark Studio, 4 hours 15 minutes recorded across three clients, pinned tasks, and three sample meetings.](docs/images/daily-workspace.png)

### When a client asks for their hours

Open **Company reports**, select a company, and set **From** and **Through**. The report shows recorded, billable, and non-billable time alongside the work notes. Choose **Download Excel** for a spreadsheet or **Print / PDF** for a copy to send. In the example below, 30 minutes of kickoff preparation were recorded as non-billable.

![Tidemark Studio's report for December 1 and 2 totals 4 hours 45 minutes, including 4 hours 15 minutes billable and 30 minutes non-billable.](docs/images/company-report.png)

Both screenshots use fictional clients. Your first workspace starts with an empty client list and time ledger.

## Where your data lives

Daybook runs on your PC. Each person who downloads it gets their own workspace, with records saved under `%LOCALAPPDATA%\Daybook\workspace`. The calendar starts with sample meetings. To use your own, choose **Classic Outlook on this PC** in **Workspace settings**. Meeting suggestions become recorded time when you review and confirm them. The [user guide](docs/getting-started.md) covers calendar setup, vacation balances, and backups.

## Help shape Daybook

What did you have to type twice? Which label made you stop and think? [Open a feature or design idea](https://github.com/Adamgdwn/daybook-tracker/issues/new?template=idea.yml) and describe the moment it happened. A sketch or screenshot with invented client details is welcome. If you want to build the change yourself, the [contributing guide](CONTRIBUTING.md) explains how to run Daybook from source and submit a pull request.

Daybook is available under the [MIT license](LICENSE). Bundled components carry their [own notices](licenses).
