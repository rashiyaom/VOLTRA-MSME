import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  accountStorageKey,
  exampleHistory,
  initializeAccountWorkspace,
  type AccountWorkspace,
} from "./accountWorkspace";
import { buildBillForecast, monitoredLoadsFromHistory, readBillPlanSettings } from "./billPlan";
const seed: AccountWorkspace = {
  version: "household-v1",
  title: "Example",
  seededAt: "2026-12-07",
  historyStart: "2026-11-01",
  historyEnd: "2026-12-06",
  cycleStart: "2026-12-01",
  cycleEnd: "2026-12-31",
  tariffRate: 9,
  target: 2500,
  notes: "Example rate",
  scenarios: [],
  devices: [
    ["c1", "Kitchen refrigerator", 150, 8],
    ["c2", "Bedroom air conditioner", 1200, 6],
    ["c3", "LED lighting", 60, 6],
  ].map(([id, name, watts, hours]) => ({
    id: String(id),
    name: String(name),
    watts: Number(watts),
    hours: Number(hours),
    category: "other",
    essential: id === "c1",
    startHour: 0,
    endHour: 0,
    description: "",
  })),
};
describe("seeded household", () => {
  beforeEach(() => {
    const values = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => values.get(k) || null,
      setItem: (k: string, v: string) => values.set(k, v),
    });
    localStorage.setItem(
      "voltra_operator_session",
      JSON.stringify({ profile: { id: "seed-test", workspace: seed } }),
    );
  });
  afterEach(() => vi.unstubAllGlobals());
  it("contains 36 complete days across 3 devices, with exact daily energy and honest provenance", () => {
    const rows = exampleHistory();
    expect(rows).toHaveLength(36 * 288 * 3);
    expect(rows.every((r) => r.source === "demo" && r.estimated)).toBe(true);
    expect(rows.reduce((n, r) => n + r.wh, 0) / 1000).toBeCloseTo(36 * 8.76, 6);
    initializeAccountWorkspace();
    const settings = readBillPlanSettings("demo");
    const loads = monitoredLoadsFromHistory(rows, seed.devices);
    expect(loads.every((l) => l.confidence === "estimated")).toBe(true);
    expect(buildBillForecast(settings, loads, new Date(2026, 11, 7)).projectedBill).toBeCloseTo(
      2444.04,
      2,
    );
  });
  it("preserves edits and isolates a second account", () => {
    initializeAccountWorkspace();
    const key = accountStorageKey("voltra.bill-plan.demo");
    localStorage.setItem(key, JSON.stringify({ ...readBillPlanSettings("demo"), target: 3000 }));
    initializeAccountWorkspace();
    expect(readBillPlanSettings("demo").target).toBe(3000);
    localStorage.setItem("voltra_operator_session", JSON.stringify({ profile: { id: "another" } }));
    expect(exampleHistory()).toHaveLength(0);
    expect(readBillPlanSettings("demo").configured).toBe(false);
  });
});
