import { describe, expect, it } from "vitest";
import {
  buildBillForecast,
  billBreakdown,
  validCycle,
  defaultBillPlanSettings,
  inferCategory,
  manualApplianceToLoad,
  monitoredLoadsFromHistory,
  type HouseholdLoad,
  type ManualAppliance,
} from "./billPlan";

describe("bill plan", () => {
  it("recognizes known appliance labels without inventing unknown appliances", () => {
    expect(inferCategory("Bedroom AC")).toBe("air_conditioner");
    expect(inferCategory("Load 2 (CT sensor)")).toBe("other");
  });

  it("converts only an explicitly added appliance into estimated usage", () => {
    const appliance: ManualAppliance = {
      id: "manual-1",
      name: "Washing machine",
      category: "washing_machine",
      watts: 500,
      quantity: 1,
      hoursPerUse: 1,
      usesPerWeek: 3,
      essential: false,
    };
    const load = manualApplianceToLoad(appliance);
    expect(load.monitored).toBe(false);
    expect(load.confidence).toBe("estimated");
    expect(load.dailyKwh).toBeCloseTo(1.5 / 7);
  });

  it("extrapolates partial days without calling them measured", () => {
    const day = new Date("2026-10-01T00:00:00").getTime() / 1000;
    const loads = monitoredLoadsFromHistory(
      Array.from({ length: 5 }, (_, index) => ({
        id: `hardware:c1:${day + index * 86400}`,
        source: "hardware" as const,
        circuitId: "c1",
        name: "Bedroom AC",
        start: day + index * 86400,
        seconds: 12 * 3600,
        activeSeconds: 2 * 3600,
        wh: 1000,
        peakW: 900,
        estimated: false,
      })),
      [{ id: "c1", name: "Circuit 1", equipment: "Bedroom AC" }],
    );
    expect(loads[0].confidence).toBe("learning");
    expect(loads[0].dailyKwh).toBeCloseTo(2);
    expect(loads[0].category).toBe("air_conditioner");
  });

  it("keeps an affordable home on track", () => {
    const settings = {
      ...defaultBillPlanSettings(new Date("2026-10-15")),
      target: 2500,
      fixedCharges: 100,
      taxPercent: 0,
      tariffRate: 8,
      cycleStart: "2026-10-01",
      cycleEnd: "2026-10-30",
    };
    const loads: HouseholdLoad[] = [
      {
        id: "c1",
        name: "Cooling",
        category: "air_conditioner",
        dailyKwh: 4,
        hoursPerDay: 4,
        monitored: true,
        confidence: "measured",
        coverageDays: 7,
        essential: false,
      },
    ];
    const forecast = buildBillForecast(settings, loads, new Date("2026-10-15"));
    expect(forecast.projectedBill).toBe(1060);
    expect(forecast.loads[0].status).toBe("on-track");
    expect(forecast.daysRemaining).toBe(16);
    expect(forecast.daysElapsed).toBe(14);
  });

  it("reduces flexible loads and reports when a target is not achievable", () => {
    const settings = {
      ...defaultBillPlanSettings(new Date("2026-10-15")),
      target: 500,
      fixedCharges: 100,
      taxPercent: 0,
      tariffRate: 10,
      cycleStart: "2026-10-01",
      cycleEnd: "2026-10-30",
    };
    const loads: HouseholdLoad[] = [
      {
        id: "fridge",
        name: "Fridge",
        category: "refrigerator",
        dailyKwh: 4,
        hoursPerDay: 24,
        monitored: false,
        confidence: "estimated",
        coverageDays: 0,
        essential: true,
      },
      {
        id: "ac",
        name: "AC",
        category: "air_conditioner",
        dailyKwh: 5,
        hoursPerDay: 5,
        monitored: true,
        confidence: "learning",
        coverageDays: 2,
        essential: false,
      },
    ];
    const forecast = buildBillForecast(settings, loads, new Date("2026-10-15"));
    expect(forecast.loads.find((load) => load.id === "ac")?.recommendedHoursPerDay).toBeLessThan(5);
    expect(forecast.achievable).toBe(false);
    expect(forecast.plannedBill).toBeGreaterThan(settings.target);
  });
});

const baselineSettings = { ...defaultBillPlanSettings(new Date("2026-12-07T12:00:00")),
  cycleStart: "2026-12-01", cycleEnd: "2026-12-31", target: 2500, tariffRate: 9, fixedCharges: 0, taxPercent: 0 };
const load = (dailyKwh: number, overrides: Partial<HouseholdLoad> = {}): HouseholdLoad => ({
  id: "ac", name: "AC", category: "air_conditioner", dailyKwh, hoursPerDay: 6,
  monitored: true, confidence: "estimated", coverageDays: 14, essential: false, ...overrides,
});

describe("explainable bill arithmetic", () => {
  it("reconciles the three-device seeded household at the supplied ₹9 rate", () => {
    const result = buildBillForecast(baselineSettings, [
      load(1.2, { id: "fridge", category: "refrigerator", essential: true }),
      load(7.2), load(0.36, { id: "lights", category: "lighting" }),
    ], new Date("2026-12-07T12:00:00"));
    expect(result.projectedKwh).toBeCloseTo(271.56);
    expect(result.projectedBill).toBeCloseTo(2444.04);
    expect(result.plannedBill).toBeCloseTo(2444.04);
    expect(result.daysElapsed).toBe(6);
    expect(result.daysRemaining).toBe(25);
    expect(result.achievable).toBe(true);
  });

  it("calculates fixed charges and duty with no hidden early rounding", () => {
    const result = billBreakdown(123.456, { tariffRate: 9, fixedCharges: 150, taxPercent: 5 });
    expect(result.energy).toBeCloseTo(1111.104);
    expect(result.tax).toBeCloseTo(63.0552);
    expect(result.total).toBeCloseTo(1324.1592);
  });

  it("never applies savings to completed days", () => {
    const result = buildBillForecast({ ...baselineSettings, target: 1800 }, [load(10)], new Date("2026-12-16T12:00:00"));
    expect(result.elapsedKwh).toBe(150);
    expect(result.plannedKwh).toBeCloseTo(150 + 5.5 * 16);
    expect(result.loads[0].reductionKwh).toBeCloseTo(4.5 * 16);
    expect(result.minimumBill).toBeCloseTo(2142);
    expect(result.achievable).toBe(false);
  });

  it("preserves all essential energy and rejects budgets below fixed costs", () => {
    const result = buildBillForecast({ ...baselineSettings, target: 100, fixedCharges: 200 }, [
      load(1.2, { category: "refrigerator", essential: true }),
    ], new Date("2026-12-01T12:00:00"));
    expect(result.loads[0].recommendedDailyKwh).toBe(1.2);
    expect(result.energyBudgetKwh).toBe(0);
    expect(result.achievable).toBe(false);
  });

  it("does not offer retrospective savings after a cycle ends", () => {
    const result = buildBillForecast({ ...baselineSettings, target: 1000 }, [load(10)], new Date("2027-01-01T12:00:00"));
    expect(result.daysRemaining).toBe(0);
    expect(result.plannedBill).toBe(result.projectedBill);
    expect(result.loads[0].reductionKwh).toBe(0);
  });

  it("uses the full allowance for a future cycle", () => {
    const result = buildBillForecast(baselineSettings, [load(10)], new Date("2026-11-30T12:00:00"));
    expect(result.daysElapsed).toBe(0);
    expect(result.daysRemaining).toBe(31);
    expect(result.plannedBill).toBeCloseTo(2500);
  });

  it("requires evidence instead of assuming one hour of instantaneous power", () => {
    const loads = monitoredLoadsFromHistory([], [{ id: "c1", name: "AC", watts: 1200 }]);
    expect(loads[0].dailyKwh).toBe(0);
    expect(buildBillForecast(baselineSettings, loads).hasUsageData).toBe(false);
    expect(buildBillForecast(baselineSettings, loads).achievable).toBe(false);
  });

  it("keeps complete synthetic history labelled estimated", () => {
    const start = new Date("2026-11-01T00:00:00").getTime() / 1000;
    const rows = Array.from({ length: 7 }, (_, i) => ({ id: String(i), source: "demo" as const,
      circuitId: "c1", name: "AC", start: start + i * 86400, seconds: 86400,
      activeSeconds: 21600, wh: 7200, peakW: 1200, estimated: true }));
    const [result] = monitoredLoadsFromHistory(rows, [{ id: "c1", name: "AC" }]);
    expect(result.confidence).toBe("estimated");
    expect(result.coverageDays).toBe(7);
    expect(result.dailyKwh).toBeCloseTo(7.2);
  });

  it("uses the newest complete history independent of row order", () => {
    const start = new Date("2026-11-01T00:00:00").getTime() / 1000;
    const rows = Array.from({ length: 15 }, (_, i) => ({ id: String(i), source: "hardware" as const,
      circuitId: "c1", name: "AC", start: start + i * 86400, seconds: 86400,
      activeSeconds: 21600, wh: i === 0 ? 100000 : 7200, peakW: 1200, estimated: false }));
    const [result] = monitoredLoadsFromHistory(rows.reverse(), [{ id: "c1", name: "AC" }]);
    expect(result.confidence).toBe("measured");
    expect(result.dailyKwh).toBeCloseTo(7.2);
  });

  it("validates calendar dates and inclusive leap-year cycles", () => {
    expect(validCycle("2026-02-30", "2026-03-01")).toBe(false);
    expect(validCycle("2026-12-31", "2026-12-01")).toBe(false);
    expect(validCycle("2026-01-01", "2026-04-01")).toBe(false);
    const result = buildBillForecast({ ...baselineSettings, cycleStart: "2028-02-01", cycleEnd: "2028-02-29" }, [load(1)], new Date("2028-02-01T12:00:00"));
    expect(result.billingDays).toBe(29);
  });
});
