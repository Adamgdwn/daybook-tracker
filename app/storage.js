"use strict";

async function daybookRequest(route, options) {
  const response = await fetch(route, options);
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(result.error || "Could not open the local workspace."), { status: response.status });
  return result;
}

const daybookStore = {
  browserOnly: false,
  load: () => daybookRequest("/api/workspace"),
  save: (revision, workspace) => daybookRequest("/api/workspace", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ revision, workspace }),
  }),
  calendar: () => daybookRequest("/api/calendar"),
};
