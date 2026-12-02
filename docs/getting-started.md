# Getting started with Daybook

## Open your own workspace

1. On a 64-bit Intel or AMD Windows PC, [download Daybook for Windows](https://github.com/Adamgdwn/daybook-tracker/releases/latest/download/Daybook-Windows-x64.zip). The ZIP includes everything you need to run it.
2. In File Explorer, right-click the ZIP and select **Extract All**. Open the extracted folder and double-click **Open Daybook.cmd**. If Windows hides file extensions, the launcher appears as **Open Daybook**.
3. Your browser opens a new workspace with an empty client list. Keep the extracted folder together and use the same launcher to return. If the tab closes, reopen **Open Daybook.cmd**.

## Set up a client once

Open **Workspace setup** just above **Workspace settings** in the sidebar. Choose **Add a client**, enter the name, click **Add client**, then **Done**. Select the new client in the sidebar to start timing. Daybook creates a **General** engagement, so you can record your first entry right away.

When you want more detail, return to **Workspace setup → Manage clients and tasks**. You can rename a client, add a project as an engagement, or pin a frequent task to the daily workspace. An engagement can have its own monthly hours budget, billing default, and custom field for entries.

## Record and check a day

- **Work in progress.** Select the client, choose a task, and press **Start timer**. Press **End timer** to save. A first timer can create a **General work** task for you. Starting a different task switches the timer at the same instant.
- **Work you already finished.** Choose **Quick entry** and enter a duration such as `45m` or `2.5h`. Add a note you would recognize on a client report.
- **Repeated work.** In **Calendar**, open the original date, choose **Copy** on an entry, then pick the destination day. Review the entry and save. Use **Month** or **Week** to check the result.
- **Coverage.** Set your daily target in **Workspace settings**. The daily coverage bar shows the time already recorded across clients and how much of the target remains.

## Read the calendar

Open **Calendar** in the sidebar. Choose **Week** to see each day’s entries and totals together, or **Month** to find a particular date. With **All clients** selected, the week shows a subtotal for each company. Select a client in the sidebar to see just their work.

Select a date to read its **Time entries** beneath the grid. Filled dots mark time already recorded. Hollow dots mark meeting suggestions. In the [weekly calendar example](images/calendar-week.png), Wednesday’s two saved entries add up to 2h 30m. The three suggested meetings are still available for review.

## Turn a meeting into a time entry

The meeting inbox starts with sample events so you can try the workflow. For live meetings, open and sign in to **classic Outlook for Windows** with the profile you want to use. In Daybook, choose **Workspace settings → Calendar source → Classic Outlook on this PC** and save.

Daybook reads eligible meetings from that profile’s default calendar over a window of seven days on either side of today. Open **All clients** to see unassigned meetings. After a meeting ends, choose **Review**, select its task, and confirm the time. If a timer already covered the meeting, stop it and link the meeting to the matching timed entry. The next occurrence in the same series will suggest the same task. This integration reads Outlook appointments. Saved timers and entries appear in Daybook’s own calendar.

## Export one company’s report

1. Open **Company reports** in the sidebar. Under **Company**, select the client you’ll send the report to. **All companies** gives you an internal summary.
2. Set **From** to the first day and **Through** to the last day you want included. For example, November 16 through November 29 covers two full weeks. The report updates when you finish changing a date.
3. Check the company name, date range, work notes, and billable total. In the [two-week example](images/biweekly-company-report.png), Tidemark Studio logged 9h 30m. Two non-billable entries account for 1h 15m, leaving 8h 15m billable.
4. Choose **Download Excel** for a spreadsheet. For a client copy like the one below, choose **Print / PDF**, select **Save as PDF** in your browser, and save the file. This example uses landscape orientation with browser headers and footers turned off.

![Printable Tidemark Studio report for November 16–29. The page contains the company, dates, three totals, and seven dated entries with their work notes, durations, and billable status.](images/biweekly-print-preview.png)

## Record time off

Open **Vacation tracker**, select the year, and choose **Edit allowance**. Enter the entitlement and carry-forward in days. **Add vacation** lets you choose dates, adjust the days to book, and set the status. For each absence, use one booking or one vacation time entry so its days are counted once.

## Back up or move to another PC

Finish your edits and end any active timer. Press **Windows+R**, enter `%LOCALAPPDATA%\Daybook\workspace`, and copy **workspace.json** to your backup location. It contains your clients, tasks, notes, and recorded time.

To move to another PC, extract and open Daybook there once. Close its browser tabs, keep a copy of any existing destination workspace, and replace **workspace.json** in that same folder with your backup. Reopen Daybook and check a familiar client and report. To share the app with a colleague, send the [release download](https://github.com/Adamgdwn/daybook-tracker/releases/latest).
