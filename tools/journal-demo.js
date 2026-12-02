"use strict";

// Loaded only by the optional demo. A distinct database keeps these examples separate.
globalThis.daybookDemo = {
  database: "Daybook public sample workspace",
  seed() {
    const today = Daybook.day();
    const workspace = Daybook.seed();
    workspace.clients = [
      { id: "tidemark", name: "Tidemark Studio", color: "blue" },
      { id: "reed", name: "Reed & Finch", color: "clay" },
      { id: "studio", name: "Studio admin", color: "pine" },
    ];
    workspace.engagements = [
      { id: "launch", client: "tidemark", name: "Retail launch", billable: true },
      { id: "sourcing", client: "reed", name: "Supplier programme", billable: true },
      { id: "office", client: "studio", name: "Practice management", billable: false },
    ];
    workspace.tasks = [
      { id: "launch-plan", engagement: "launch", name: "Launch plan", pinned: true },
      { id: "design", engagement: "launch", name: "Design review", pinned: false },
      { id: "interviews", engagement: "sourcing", name: "Supplier interviews", pinned: true },
      { id: "planning", engagement: "office", name: "Weekly planning", pinned: true },
    ];
    workspace.rules = { "sample/weekly": "design", "sample/operations": "interviews", "sample/planning": "planning" };
    workspace.sampleDay = Daybook.shiftDate(today, -7);
    const entries = [
      [-9, "launch-plan", 75, "Mapped the first three store milestones."],
      [-7, "design", 60, "Reviewed the sign layouts with the studio."],
      [-6, "interviews", 90, "Compared the first two supplier proposals."],
      [-4, "launch-plan", 120, "Drafted the opening-week schedule."],
      [-2, "design", 45, "Marked up the window display sketches."],
      [-1, "interviews", 60, "Confirmed samples and lead times."],
      [0, "planning", 30, "Set aside time for this week’s client reviews."],
      [0, "launch-plan", 75, "Sequenced the first store deliveries."],
      [0, "interviews", 90, "Reviewed packaging samples with two suppliers."],
      [0, "design", 60, "Annotated the revised checkout layout."],
    ];
    workspace.entries = entries.map(([offset, task, minutes, note], index) => ({
      id: "journal-entry-" + index, date: Daybook.shiftDate(today, offset), task,
      minutes, note, billable: task !== "planning" && offset !== -2,
      billingStatus: offset === -9 ? "Billed" : undefined, start: null, end: null, source: "Manual", refs: [],
    }));
    return workspace;
  },
};
