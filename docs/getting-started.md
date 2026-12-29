# Getting started with Daybook

## Open your own workspace

### One HTML file

[Download Daybook.html](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.7.1/Daybook.html). Save it somewhere you can find again, then double-click it to open in a regular browser window. Keep using the same file and browser profile. The timer, calendar, reports, and vacation tracker work offline. Your entries save in the browser. Use **Workspace setup → Download backup** to keep a separate copy.

To practice or record a walkthrough, [download the demo](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.7.1/Daybook-Demo.html) and open it the same way. Look for **Sample workspace** in the sidebar. Tidemark Studio, Reed & Finch, and Studio admin are fictional. The standard download opens a fresh workspace on first use.

### Mac

Choose **Apple menu → About This Mac**. If you see **Chip** and an Apple M-series name, get the [Apple silicon ZIP](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.7.1/Daybook-macOS-arm64.zip). If you see **Processor** and Intel, get the [Intel ZIP](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.7.1/Daybook-macOS-x64.zip). Both require macOS 13.5 or later.

Double-click the ZIP, drag **Daybook** into **Applications**, and open it there. This Mac app is unnotarized. If macOS asks for developer verification, the HTML edition is the quickest way to start. Apple also documents how to approve an individual app you trust. [Apple’s opening instructions](https://support.apple.com/en-us/102445)

### Linux

On Ubuntu, Debian, or Linux Mint, download the [.deb for 64-bit Intel or AMD](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.7.1/Daybook-Linux-amd64.deb) or the [.deb for ARM64](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.7.1/Daybook-Linux-arm64.deb). Open it with your software installer, choose **Install**, and launch **Daybook** from your applications menu.

If your file manager shows the contents of the package, open a terminal in the download folder and run `sudo apt install ./Daybook-Linux-amd64.deb` (use `arm64` in the filename on ARM). You can also use the HTML file on other Linux distributions.

### Windows

On a 64-bit Intel or AMD PC, [download the Windows ZIP](https://github.com/Adamgdwn/daybook-tracker/releases/download/v0.7.1/Daybook-Windows-x64.zip). In File Explorer, right-click it and choose **Extract All**, then double-click **Open Daybook.cmd** in the extracted folder. If extensions are hidden, look for **Open Daybook**. Keep the extracted folder together in a permanent location on your PC. To launch from your desktop, double-click **Create desktop shortcut.cmd** once in that folder. You can then double-click the **Daybook** clock-and-pencil icon. If another Daybook shortcut already uses that name, look for **Daybook (public edition)**. When upgrading from an earlier desktop version, restart your computer before opening the new copy. It will find your existing workspace.

## Set up a client once

Open **Workspace setup** near the bottom of the sidebar. Choose **Add a client**, enter the name, click **Add client**, then **Done**. Select the new client in the sidebar to start timing. Daybook creates a **General** engagement, so you can record your first entry right away.

When you want more detail, return to **Workspace setup → Manage clients and tasks**. You can rename a client, add a project as an engagement, or pin a frequent task to the daily workspace. An engagement can have its own monthly hours budget, billable default, and custom field for entries.

## Record and check a day

- **Work in progress.** Select the client, choose a task, and press **Start timer**. Press **End timer** to save. A first timer can create a **General work** task for you. Starting a different task switches the timer at the same instant. Timers record whole minutes. If a timer was left running, choose **Adjust** to set when the work ended, or to discard it.
- **Manual time entries.** Choose **Quick entry** and enter a duration such as `45m`, `2.5h`, `1:30` or `1.5`, or enter start and end times. A decimal is read as hours and a whole number as minutes, and Daybook shows how it read what you typed. You can record work in advance and edit it afterward. Time dated after today is saved as planned, and reports count it once its day arrives.
- **Repeated work.** In **Calendar**, open the original date, choose **Copy** on an entry, then pick the destination day. Review the entry and save. Use **Month** or **Week** to check the result.
- **Coverage.** Set your daily target in **Workspace settings**. The daily coverage bar shows the time already recorded across clients and how much of the target remains.

## Read the calendar

Open **Calendar** in the sidebar. Choose **Week** to see each day’s entries and totals together, or **Month** to find a particular date. With **All clients** selected, the week shows a subtotal for each company. Select a client in the sidebar to see just their work.

Select a date to read its **Time entries** beneath the grid. The calendar is for reporting: it shows time already recorded, not upcoming meetings. A day with meetings you have not recorded yet shows a count, such as **3 to record**. Choose the count to see them. In the [weekly calendar example](images/calendar-week.png), Wednesday’s four saved entries add up to 4h 15m. Select the date to see the individual time entries.

To show holidays, choose **Show holidays** under the calendar and pick a country, then a province or state. Canada and the United States are included. In Canada, the full shade marks statutory holidays and the lighter shade marks optional days. In the United States, the full shade marks days state offices close and the lighter shade marks federal holidays when they stay open; private employers set their own. Holidays stay on their actual date unless the law moves them. They also appear in the vacation tracker and never change your balance. Check your government’s list before relying on a date.

## Pull meetings into a time entry

**Not yet recorded** starts with sample meetings so you can try the workflow on every platform. For live meetings in the Windows desktop edition, open and sign in to **classic Outlook for Windows** with the profile you want to use. In Daybook, open **Calendar sources** in the sidebar, set **Read meetings from** to **Classic Outlook on this PC** and save. **Calendar sources** then lists every calendar Daybook found, including calendars with no meetings yet. Set each one to **Include these meetings** or **Don’t include these meetings**. Under each calendar you see how many meetings were found and what was left out, such as private or all-day items. Invitations you have not answered are offered and marked **Not answered**. Items Outlook shows as **Free** are offered and marked too. So are items shown as **Out of office**, unless meetings on your other included calendars cover at least half of the same time. Those are treated as copies and named under the calendar.

Daybook reads eligible meetings from every synchronized calendar in that profile, from the last 31 days through today. A meeting later today can be added to an entry now, and joins **Not yet recorded** once it starts. Open **Quick entry** and tick meetings under **Add meetings to notes**, below the notes. Each meeting becomes a line in the notes with its time and title, so the notes list what you did. Set the entry’s time yourself; ticking meetings does not change it. Meetings for the chosen client come first. The rest are under **Other meetings that day**. **Not yet recorded** lists the meetings waiting for an entry. Choose **Record** to add a meeting to work you already recorded that day. It becomes a line in that entry’s notes, and the entry’s time does not change. **Record as separate time**, or **Record** on a day with no work yet, starts a new entry with the meeting’s time filled in. If Outlook has no length for a meeting, enter the end time yourself. Choose **Skip…** to dismiss a meeting or ignore its series. In **Daily Workspace**, the list shows how many meetings are waiting on other days, and **Next** takes you to the next one.

Each meeting is matched to a client, engagement and task. The task you confirmed for its recurring series comes first. Next comes the client suggested for its calendar. Billable follows the engagement. Change the suggestions in **Calendar sources**, under **Suggested client for each calendar**. This integration reads Outlook appointments. Saved timers and entries appear in Daybook’s own calendar.

## Export one company’s report

1. Open **Company reports** in the sidebar. Under **Company**, select the client you’ll send the report to. **All companies** gives you an internal summary.
2. Choose a **Period**: a month, two weeks or a week. Use the arrows to step to the period you want, or **Current** to return to today’s. To start two-week periods on a particular day, set **From** to that day. For example, November 19 through December 2 covers fourteen days. For any other range, such as the [December 1–2 example](images/company-report.png), choose **Custom dates** and set **From** and **Through**. Daybook opens on the current period next time.
3. Check the company name, date range, work notes, and billable total. In the [two-week example](images/biweekly-company-report.png), Tidemark Studio logged 7h 15m, of which 6h 30m is billable. Each entry shows whether it is billable. To change that, open the entry in the workspace, choose **Edit**, and save the change. Time dated after today is listed as planned and left out of the totals.
4. Choose **Download Excel** for a spreadsheet. For a client copy like the one below, choose **Print / PDF**, select **Save as PDF** in your browser, and save the file. This example uses landscape orientation with browser headers and footers turned off.

![Printable Tidemark Studio report for November 19 through December 2. The page shows three totals and six dated entries with work notes, hours, and whether each is billable.](images/biweekly-print-preview.png)

## Record time off

Open **Vacation tracker**, select the year, and choose **Edit allowance**. Enter the entitlement and carry-forward in days. **Add vacation** lets you choose dates, adjust the days to book, and set the status. For each absence, use one booking or one vacation time entry so its days are counted once.

## Back up or move to another PC

1. Finish your edits and end any active timer. Open **Workspace setup → Download backup**. Keep the dated JSON file somewhere you can find it again.
2. On the destination computer, open Daybook and go to **Workspace setup → Restore backup**. Select the JSON file. If the destination already contains work you want to keep, use **Download current backup** before continuing.
3. Check the client and entry counts, then choose **Replace workspace**. Open a familiar client or date range to confirm. Continue tracking in the copy you want to keep current. Each copy saves independently.

The installed editions also keep a **workspace.json** on disk. A copy of this file, including one from Daybook 0.1.0, works with **Restore backup**.

| Edition | Workspace location |
| --- | --- |
| Mac | `~/Library/Application Support/Daybook/workspace/` |
| Linux | `~/.local/share/daybook/workspace/`, or `$XDG_DATA_HOME/daybook/workspace/` when configured |
| Windows | `%LOCALAPPDATA%\Daybook\workspace\` |
| Standalone HTML | Browser storage for the profile you used. Use **Download backup** before clearing browsing data, changing browsers, or moving the file. |

To give someone a fresh copy, send the [Daybook download page](https://github.com/Adamgdwn/daybook-tracker#readme). A workspace backup contains your client records and notes.
