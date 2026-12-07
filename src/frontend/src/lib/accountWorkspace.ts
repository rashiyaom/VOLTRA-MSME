import type { UsageBucket } from "./usagePatterns";

export interface ExampleDevice {
  id: string;
  name: string;
  category: string;
  watts: number;
  standbyWatts?: number;
  hours: number;
  essential: boolean;
  startHour: number;
  endHour: number;
  description: string;
}
export interface AccountWorkspace {
  version: string;
  title: string;
  seededAt: string;
  historyStart: string;
  historyEnd: string;
  cycleStart: string;
  cycleEnd: string;
  tariffRate: number;
  target: number;
  notes: string;
  devices: ExampleDevice[];
  scenarios: Array<{ name: string; description: string }>;
}
export function accountScope(): string {
  try {
    const session = JSON.parse(localStorage.getItem("voltra_operator_session") || "null");
    return session?.profile?.id ? encodeURIComponent(session.profile.id) : "guest";
  } catch {
    return "guest";
  }
}
export function accountStorageKey(key: string): string {
  const scope = accountScope();
  return scope === "guest" ? key : `${key}.account.${scope}`;
}
export function readAccountWorkspace(): AccountWorkspace | null {
  try {
    const workspace = JSON.parse(localStorage.getItem("voltra_operator_session") || "null")?.profile
      ?.workspace;
    return workspace?.version === "household-v1" && workspace.devices?.length === 3
      ? workspace
      : null;
  } catch {
    return null;
  }
}
export function initializeAccountWorkspace(): void {
  const workspace = readAccountWorkspace();
  if (!workspace) return;
  const putMissing = (key: string, value: unknown) => {
    if (!localStorage.getItem(accountStorageKey(key)))
      localStorage.setItem(accountStorageKey(key), JSON.stringify(value));
  };
  for (const source of ["demo", "hardware"]) {
    const devices = source === "demo" ? workspace.devices : workspace.devices.slice(0, 2);
    putMissing(`voltra.usage.${source}`, {
      configured: true,
      goal: "Keep essential appliances running and understand the bill",
      retentionDays: 90,
      feedback: {},
      circuits: Object.fromEntries(
        devices.map((d) => [
          d.id,
          {
            name: d.name,
            equipment: d.name,
            schedule: !d.essential,
            startHour: d.startHour,
            endHour: d.endHour,
            days: [0, 1, 2, 3, 4, 5, 6],
            thresholdW: 25,
            runtimeHours: d.hours,
          },
        ]),
      ),
    });
    putMissing(`voltra.bill-plan.${source}`, {
      configured: true,
      target: workspace.target,
      cycleStart: workspace.cycleStart,
      cycleEnd: workspace.cycleEnd,
      tariffRate: workspace.tariffRate,
      fixedCharges: 0,
      taxPercent: 0,
      tariffNote: workspace.notes,
      manualAppliances:
        source === "hardware"
          ? [
              {
                id: "manual:lighting",
                name: "Living room LED lighting (manual estimate)",
                category: "lighting",
                watts: 60,
                quantity: 1,
                hoursPerUse: 6,
                usesPerWeek: 7,
                essential: false,
              },
            ]
          : [],
    });
  }
  if (!localStorage.getItem(accountStorageKey("voltrics-utility-rate")))
    localStorage.setItem(accountStorageKey("voltrics-utility-rate"), String(workspace.tariffRate));
}

// Fixed seed dates ensure reopening a page never invents additional historical readings.
let cachedKey = "";
let cachedRows: UsageBucket[] = [];
export function exampleHistory(): UsageBucket[] {
  const seed = readAccountWorkspace();
  if (!seed || localStorage.getItem(accountStorageKey("voltra.example-history-hidden")) === "true")
    return [];
  const key = `${accountScope()}:${seed.seededAt}`;
  if (key === cachedKey) return cachedRows;
  const rows: UsageBucket[] = [];
  const first = new Date(`${seed.historyStart}T00:00:00+05:30`).getTime() / 1000;
  const end = new Date(`${seed.historyEnd}T00:00:00+05:30`).getTime() / 1000 + 86400;
  for (let start = first; start < end; start += 300) {
    const minutes = ((start - first) % 86400) / 60;
    for (const device of seed.devices) {
      const active =
        device.id === "c1"
          ? minutes % 60 < 20
          : device.id === "c2"
            ? minutes >= 1320 || minutes < 240
            : minutes >= 1080;
      const watts = active ? device.watts : 0;
      rows.push({
        id: `demo:${device.id}:${start}`,
        source: "demo",
        circuitId: device.id,
        name: device.name,
        start,
        seconds: 300,
        activeSeconds: active ? 300 : 0,
        wh: watts / 12,
        peakW: watts,
        estimated: true,
      });
    }
  }
  cachedKey = key;
  cachedRows = rows;
  return rows;
}
