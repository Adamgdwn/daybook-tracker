"use strict";

// A read and its revision check share one transaction, including across tabs.
let browserDatabase;
function openBrowserDatabase() {
  if (!browserDatabase) browserDatabase = new Promise((resolve, reject) => {
    const request = indexedDB.open("Daybook workspace", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("records");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return browserDatabase;
}

async function browserRecord(revision, workspace) {
  let db;
  try { db = await openBrowserDatabase(); }
  catch {
    throw Error("This browser blocked local file storage. Open Daybook.html in a regular Chrome or Edge window, or use the desktop edition.");
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction("records", "readwrite");
    const records = tx.objectStore("records");
    const read = records.get("workspace");
    let result, failure;
    read.onsuccess = () => {
      const current = read.result || { revision: 0, workspace: Daybook.seed() };
      if (workspace === undefined) {
        if (!read.result) records.put(current, "workspace");
        result = current;
      } else if (revision !== current.revision) {
        failure = Object.assign(Error("Another tab saved a change. Review the refreshed workspace and try again."), { status: 409 });
        tx.abort();
      } else {
        result = { revision: revision + 1 };
        records.put({ ...result, workspace }, "workspace");
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(failure || Error("The browser could not save this workspace. Check available storage and download a backup."));
  });
}

const daybookStore = {
  browserOnly: true,
  load: () => browserRecord(),
  save: browserRecord,
  calendar: workspace => Daybook.sampleCalendar(workspace),
};
