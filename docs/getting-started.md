# Getting started with Daybook

## Open your own workspace

1. On the [latest release](https://github.com/Adamgdwn/daybook-tracker/releases/latest), download **Daybook-Windows-x64.zip** under **Assets**.
2. In File Explorer, right-click the ZIP, select **Extract All**, and open the extracted folder. Double-click **Open Daybook.cmd**. Keep the whole folder together.
3. Your browser opens Daybook at `http://127.0.0.1:8777/`. Open the same launcher to return another day. The packaged app is for 64-bit Intel and AMD Windows PCs.

## Set up a client once

Open **Workspace setup** just above **Workspace settings** in the sidebar. Choose **Add a client**, enter a name, save, and select **Done**. The client now has a **General** engagement. Use **Manage clients and tasks** to rename it, add a project as another engagement, or set a monthly hours budget, a billable default, and a custom field for entries. Pin a frequent task to put its timer on the daily workspace.

## Record and check a day

- **Work in progress.** Select the client, choose a task, and press **Start timer**. Press **End timer** to save. A first timer can create a **General work** task for you. Starting a different task switches the timer at the same instant.
- **Work you already finished.** Choose **Quick entry** and enter a duration such as `45m` or `2.5h`. Add a note you would recognize on a client report.
- **Repeated work.** In **Calendar**, open the original date, choose **Copy** on an entry, then pick the destination day. Review the entry and save. Use **Month** or **Week** to check the result.
- **Coverage.** Set your daily target in **Workspace settings**. The daily coverage bar shows the time already recorded across clients and how much of the target remains.

## Turn a meeting into a time entry

The meeting inbox starts with sample events so you can try the workflow. For live meetings, open and sign in to **classic Outlook for Windows** with the profile you want to use. In Daybook, choose **Workspace settings → Calendar source → Classic Outlook on this PC** and save.

Daybook reads eligible meetings from that profile’s default calendar over a window of seven days on either side of today. Open **All clients** to see unassigned meetings. After a meeting ends, choose **Review**, select its task, and confirm the time. If a timer already covered the meeting, stop it and link the meeting to the matching timed entry. The next occurrence in the same series will suggest the same task. This integration reads Outlook appointments. Saved timers and entries appear in Daybook’s own calendar.

## Export one company’s report

Open **Company reports**. Select the company, choose the first and last date, and review its hours and notes. **Download Excel** saves a spreadsheet. **Print / PDF** opens your browser’s print dialog, where you can choose **Save as PDF**. Send that exported file to the client. Use **All companies** for your own summary.

## Record time off

Open **Vacation tracker**, select the year, and choose **Edit allowance**. Enter the entitlement and carry-forward in days. **Add vacation** lets you choose dates, adjust the days to book, and set the status. For each absence, use one booking or one vacation time entry so its days are counted once.

## Back up or move to another PC

Finish your edits and end any active timer. Press **Windows+R**, enter `%LOCALAPPDATA%\Daybook\workspace`, and copy **workspace.json** to your backup location. It contains your clients, tasks, notes, and recorded time.

To move to another PC, extract and open Daybook there once. Close its browser tabs, keep a copy of any existing destination workspace, and replace **workspace.json** in that same folder with your backup. Reopen Daybook and check a familiar client and report. To share the app with a colleague, send the [release download](https://github.com/Adamgdwn/daybook-tracker/releases/latest).
