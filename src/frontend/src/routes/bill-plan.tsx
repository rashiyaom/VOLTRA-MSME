import { ApplianceVisual } from "@/components/ApplianceVisual";
import "@/bill-workspace.css";
import { readAccountWorkspace } from "@/lib/accountWorkspace";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  AirVent,
  ArrowRight,
  BadgeIndianRupee,
  CalendarDays,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleGauge,
  Clock3,
  Fan,
  Gauge,
  Info,
  Lightbulb,
  Loader2,
  Plus,
  Refrigerator,
  RefreshCw,
  ShieldCheck,
  Settings2,
  Sparkles,
  Trash2,
  TrendingDown,
  TriangleAlert,
  WashingMachine,
  Waves,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useVoltricsStore } from "@/stores/useVoltricsStore";
import { circuitWatts, type UsageBucket, type UsageSource } from "@/lib/usagePatterns";
import { readUsagePreferences } from "@/services/usageHistory";
import { usageHistory } from "@/services/usageHistory";
import {
  buildBillForecast,
  billBreakdown,
  validCycle,
  categoryLabels,
  defaultBillPlanSettings,
  manualApplianceToLoad,
  monitoredLoadsFromHistory,
  readBillPlanSettings,
  saveBillPlanSettings,
  type ApplianceCategory,
  type BillPlanSettings,
  type BillForecast,
  type LoadPlan,
  type ManualAppliance,
} from "@/lib/billPlan";
import { cn } from "@/lib/utils";
import {
  billPlanFingerprint,
  generateAiBillPlan,
  readCachedAiBillPlan,
  type AiBillPlan,
} from "@/services/billPlanAi";

export const Route = createFileRoute("/bill-plan")({
  head: () => ({
    meta: [
      { title: "Monthly bill planner · VOLTRA" },
      {
        name: "description",
        content:
          "Set a monthly electricity target and turn monitored household loads into a practical appliance plan.",
      },
    ],
  }),
  component: BillPlanPage,
});

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

const moneyExact = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const planDate = (value: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", options).format(new Date(`${value}T12:00:00`));

const emptyManual = (): ManualAppliance => ({
  id: "",
  name: "",
  category: "other",
  watts: 500,
  quantity: 1,
  hoursPerUse: 1,
  usesPerWeek: 7,
  essential: false,
});

function BillPlanPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  if (!ready) {
    return (
      <div className="bill-page">
        <div className="bill-shell bill-loading" role="status">
          <div className="bill-loading-mark">
            <BadgeIndianRupee />
          </div>
          <p>Preparing your monthly plan…</p>
        </div>
      </div>
    );
  }
  return <BillPlanWorkspace />;
}

function BillPlanWorkspace() {
  const { operatingMode, liveReading, tariffRate } = useVoltricsStore();
  const source: UsageSource = operatingMode === "SIMULATED" ? "demo" : "hardware";
  const [settings, setSettings] = useState<BillPlanSettings>(() => readBillPlanSettings(source));
  const [rows, setRows] = useState<UsageBucket[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupOpen, setSetupOpen] = useState(() => !settings.configured);
  const [applianceOpen, setApplianceOpen] = useState(false);
  const [draft, setDraft] = useState(settings);
  const [manualDraft, setManualDraft] = useState<ManualAppliance>(emptyManual);
  const [view, setView] = useState<"appliances" | "details" | "schedule">("appliances");
  const [selectedLoad, setSelectedLoad] = useState<string | null>(null);
  const [aiPlan, setAiPlan] = useState<AiBillPlan | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [selectedPlanDate, setSelectedPlanDate] = useState("");
  const planAbort = useRef<AbortController | null>(null);

  useEffect(() => {
    const modalOpen = setupOpen || applianceOpen;
    if (!modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (applianceOpen) setApplianceOpen(false);
      else setSetupOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", close);
    };
  }, [setupOpen, applianceOpen]);

  useEffect(() => {
    let active = true;
    const next = readBillPlanSettings(source);
    if (!next.configured) next.tariffRate = tariffRate || next.tariffRate;
    setSettings(next);
    setDraft(next);
    setLoading(true);
    usageHistory
      .read(source)
      .then((history) => active && setRows(history))
      .catch(() => active && setRows([]))
      .finally(() => active && setLoading(false));
    const refresh = () => {
      void usageHistory.read(source).then((history) => active && setRows(history));
    };
    window.addEventListener("voltra-usage-change", refresh);
    return () => {
      active = false;
      window.removeEventListener("voltra-usage-change", refresh);
    };
  }, [source, tariffRate]);

  const example = source === "demo" ? readAccountWorkspace() : null;
  const preferences = readUsagePreferences(source);
  const monitored = useMemo(
    () =>
      monitoredLoadsFromHistory(
        rows,
        liveReading.circuits.map((circuit) => ({
          id: circuit.id,
          name: preferences.circuits[circuit.id]?.name || circuit.name,
          equipment: preferences.circuits[circuit.id]?.equipment,
          watts: circuitWatts(liveReading, circuit.id)?.watts,
        })),
      ),
    [rows, liveReading, preferences.circuits],
  );
  const manual = useMemo(
    () => settings.manualAppliances.map(manualApplianceToLoad),
    [settings.manualAppliances],
  );
  const allLoads = useMemo(() => [...monitored, ...manual], [monitored, manual]);
  const forecast = useMemo(() => buildBillForecast(settings, allLoads), [settings, allLoads]);
  const planFingerprint = useMemo(
    () => billPlanFingerprint(source, settings, forecast),
    [source, settings, forecast],
  );
  useEffect(() => {
    const cached = readCachedAiBillPlan(source, planFingerprint);
    setAiPlan(cached);
    setAiError("");
    if (cached?.days.length) {
      const today = new Date().toLocaleDateString("en-CA");
      setSelectedPlanDate(
        cached.days.some((day) => day.date === today) ? today : cached.days[0].date,
      );
    } else {
      setSelectedPlanDate("");
    }
  }, [source, planFingerprint]);

  useEffect(() => () => planAbort.current?.abort(), []);
  const cycleStart = new Date(`${settings.cycleStart}T00:00:00`).getTime() / 1000;
  const cycleEnd = new Date(`${settings.cycleEnd}T23:59:59`).getTime() / 1000;
  const recordedKwh = rows
    .filter((row) => row.start >= cycleStart && row.start <= cycleEnd)
    .reduce((sum, row) => sum + row.wh / 1000, 0);
  const activePlanDay =
    aiPlan?.days.find((day) => day.date === selectedPlanDate) ?? aiPlan?.days[0];

  const persist = (next: BillPlanSettings, message?: string) => {
    saveBillPlanSettings(source, next);
    setSettings(next);
    setDraft(next);
    if (message) toast.success(message);
  };

  const buildWithGroq = async (nextSettings = settings, nextForecast = forecast) => {
    if (!nextForecast.loads.length) {
      setAiError("Add an appliance or connect circuit data before generating a plan.");
      return;
    }
    planAbort.current?.abort();
    const controller = new AbortController();
    planAbort.current = controller;
    setAiLoading(true);
    setAiError("");
    try {
      const plan = await generateAiBillPlan(source, nextSettings, nextForecast, controller.signal);
      setAiPlan(plan);
      const today = new Date().toLocaleDateString("en-CA");
      setSelectedPlanDate(
        plan.days.some((day) => day.date === today) ? today : plan.days[0]?.date || "",
      );
      toast.success("Your Groq monthly plan is ready");
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error instanceof Error ? error.message : "The plan could not be generated.";
      setAiError(message);
      toast.error(message);
    } finally {
      if (planAbort.current === controller) {
        planAbort.current = null;
        setAiLoading(false);
      }
    }
  };

  const saveGoal = () => {
    if (
      ![draft.target, draft.tariffRate, draft.fixedCharges, draft.taxPercent].every(
        Number.isFinite,
      ) ||
      draft.target <= 0 ||
      draft.tariffRate <= 0 ||
      draft.fixedCharges < 0 ||
      draft.taxPercent < 0 ||
      draft.taxPercent > 100
    ) {
      toast.error("Add a valid target, tariff, and billing period.");
      return;
    }
    if (!validCycle(draft.cycleStart, draft.cycleEnd)) {
      toast.error(
        "Choose valid billing dates, with the end on or after the start (up to 62 days).",
      );
      return;
    }
    const next = { ...draft, configured: true };
    persist(next, "Monthly bill settings saved");
    setSetupOpen(false);
  };

  const addAppliance = () => {
    if (
      !manualDraft.name.trim() ||
      ![
        manualDraft.watts,
        manualDraft.quantity,
        manualDraft.hoursPerUse,
        manualDraft.usesPerWeek,
      ].every(Number.isFinite) ||
      manualDraft.watts <= 0 ||
      !Number.isInteger(manualDraft.quantity) ||
      manualDraft.quantity <= 0 ||
      manualDraft.hoursPerUse <= 0 ||
      manualDraft.hoursPerUse > 24 ||
      manualDraft.usesPerWeek <= 0 ||
      manualDraft.hoursPerUse * manualDraft.usesPerWeek > 168
    ) {
      toast.error(
        "Use a name, positive power, whole-number quantity, and a schedule within 168 hours per week.",
      );
      return;
    }
    const appliance = {
      ...manualDraft,
      id: `manual-${Date.now()}`,
      name: manualDraft.name.trim(),
    };
    persist(
      { ...settings, manualAppliances: [...settings.manualAppliances, appliance] },
      `${appliance.name} added to this plan`,
    );
    setManualDraft(emptyManual());
    setApplianceOpen(false);
  };

  const removeAppliance = (id: string) => {
    const appliance = settings.manualAppliances.find((item) => item.id === id);
    persist(
      {
        ...settings,
        manualAppliances: settings.manualAppliances.filter((item) => item.id !== id),
      },
      `${appliance?.name || "Appliance"} removed`,
    );
    setSelectedLoad(null);
  };

  return (
    <div className="bill-page">
      <main className="bill-shell">
        <header className="bill-workspace-header">
          <div>
            <p className="bill-eyebrow">YOUR HOME / BILL PLAN</p>
            <h1>Every appliance. Every rupee.</h1>
            <p>Understand what each appliance costs and plan your monthly spend.</p>
          </div>
          <button
            type="button"
            className="bill-workspace-button"
            onClick={() => {
              setDraft(settings);
              setSetupOpen(true);
            }}
          >
            <Settings2 size={16} /> Edit budget & tariff
          </button>
        </header>
        <div className="bill-context-bar">
          <span>
            <CalendarDays size={15} />{" "}
            {planDate(settings.cycleStart, { day: "numeric", month: "short" })} –{" "}
            {planDate(settings.cycleEnd, { day: "numeric", month: "short", year: "numeric" })}
          </span>
          <span>
            ₹{settings.tariffRate.toFixed(2)} / unit <small>1 unit = 1 kWh</small>
          </span>
          <span className="bill-source-label">
            <i /> {source === "demo" ? "Simulated example" : "Hardware history + estimates"}
          </span>
        </div>
        <nav className="bill-view-tabs" aria-label="Bill plan sections">
          {(
            [
              ["appliances", "Your appliances"],
              ["details", "Bill details"],
              ["schedule", "Daily schedule"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-current={view === id ? "page" : undefined}
              onClick={() => setView(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        {view === "appliances" && (
          <div className="bill-appliance-layout">
            <section className="bill-plan-section">
              <div className="bill-section-heading bill-plan-heading">
                <div>
                  <h2>Where your electricity goes</h2>
                  <p>
                    {allLoads.length} appliances · estimated energy charges for this billing period
                  </p>
                </div>
                <button
                  type="button"
                  className="bill-add-button"
                  onClick={() => setApplianceOpen(true)}
                >
                  <Plus /> Add appliance
                </button>
              </div>

              {loading ? (
                <div className="bill-load-state">
                  <Loader2 className="animate-spin" /> Reading circuit history…
                </div>
              ) : allLoads.length ? (
                <div className="bill-load-list">
                  {forecast.loads.map((load) => (
                    <LoadRow
                      key={load.id}
                      load={load}
                      settings={settings}
                      source={source}
                      expanded={selectedLoad === load.id}
                      onToggle={() => setSelectedLoad(selectedLoad === load.id ? null : load.id)}
                      onRemove={load.monitored ? undefined : () => removeAppliance(load.id)}
                    />
                  ))}
                </div>
              ) : (
                <div className="bill-empty">
                  <div>
                    <Gauge />
                  </div>
                  <h3>No household loads yet</h3>
                  <p>
                    Connect your VOLTRA device or add an unmonitored appliance to begin the plan.
                  </p>
                  <button type="button" onClick={() => setApplianceOpen(true)}>
                    <Plus /> Add appliance
                  </button>
                </div>
              )}
            </section>

            <aside className="bill-receipt" aria-label="Monthly bill summary">
              <p className="bill-eyebrow">YOUR MONTH AT A GLANCE</p>
              <h2>Estimated bill</h2>
              <strong className="bill-receipt-total">
                {loading || !forecast.hasUsageData ? "—" : moneyExact(forecast.plannedBill)}
              </strong>
              <p className="bill-receipt-caption">
                For the {forecast.billingDays}-day period, following this plan.
              </p>
              <dl>
                <div>
                  <dt>Appliance energy</dt>
                  <dd>{moneyExact(billBreakdown(forecast.plannedKwh, settings).energy)}</dd>
                </div>
                <div>
                  <dt>Fixed charges</dt>
                  <dd>{moneyExact(settings.fixedCharges)}</dd>
                </div>
                <div>
                  <dt>Tax / duty ({settings.taxPercent}%)</dt>
                  <dd>{moneyExact(billBreakdown(forecast.plannedKwh, settings).tax)}</dd>
                </div>
              </dl>
              <div className="bill-budget-status">
                <span>
                  Your monthly budget <b>{money(settings.target)}</b>
                </span>
                <progress
                  max={settings.target}
                  value={Math.min(settings.target, forecast.plannedBill)}
                  aria-label="Estimated bill against budget"
                />
                <p>
                  {!forecast.hasUsageData
                    ? "Add usage history to compare with your budget."
                    : forecast.achievable
                      ? `${moneyExact(Math.max(0, settings.target - forecast.plannedBill))} within budget`
                      : `${moneyExact(Math.max(0, forecast.plannedBill - settings.target))} above budget`}
                </p>
              </div>
              <div className="bill-receipt-next">
                <Clock3 size={17} />
                <p>
                  <strong>{forecast.daysRemaining} days left in this period</strong>
                  <span>
                    {forecast.dailyEnergyAllowance.toFixed(2)} units/day available across all
                    appliances to meet your budget.
                  </span>
                </p>
              </div>
              <button
                type="button"
                className="bill-workspace-button"
                onClick={() => setView("details")}
              >
                See calculation & assumptions <ArrowRight size={15} />
              </button>
              <p className="bill-receipt-caption">
                {source === "demo"
                  ? "Example data, not a utility bill."
                  : "An estimate for the listed appliances."}{" "}
                Add any unlisted utility charges in your tariff settings.
              </p>
            </aside>
            <p className="bill-workspace-note">
              <Info size={15} />
              Add only appliances outside an existing monitored circuit, so the same electricity is
              not counted twice.
            </p>
          </div>
        )}
        {view === "details" && (
          <>
            <BillDetails settings={settings} forecast={forecast} source={source} />
            {example && (
              <details className="bill-trajectory-card bill-disclosure">
                <summary>
                  <span>
                    <strong>Your three-device example</strong>
                    <small>
                      Seeded history · {example.historyStart} to {example.historyEnd} · Asia/Kolkata
                    </small>
                  </span>
                  <ChevronRight />
                </summary>
                <div className="bill-section-heading">
                  <p>{example.notes}</p>
                </div>
                {example.devices.map((device) => (
                  <div className="bill-section-heading" key={device.id}>
                    <div>
                      <h3>{device.name}</h3>
                      <p>{device.description}</p>
                    </div>
                  </div>
                ))}
                {example.scenarios.map((scenario) => (
                  <div className="bill-section-heading" key={scenario.name}>
                    <div>
                      <h3>{scenario.name}</h3>
                      <p>{scenario.description}</p>
                    </div>
                  </div>
                ))}
              </details>
            )}

            <details className="bill-trajectory-card bill-disclosure">
              <summary>
                <span>
                  <strong>Projected bill over the cycle</strong>
                  <small>Linear model · estimated elapsed use · savings from today</small>
                </span>
                <ChevronRight />
              </summary>
              <div className="bill-section-heading">
                <div>
                  <p className="bill-eyebrow">MONTH-END TRAJECTORY</p>
                  <h2>Current pace and your plan</h2>
                  <p>
                    These lines model costs, not meter readings. Fixed charges are included from the
                    start.
                  </p>
                </div>
                <div className="bill-chart-legend" aria-label="Chart legend">
                  <span>
                    <i className="plan" /> Planned
                  </span>
                  <span>
                    <i className="current" /> Current pace
                  </span>
                  <span>
                    <i className="target" /> Target
                  </span>
                </div>
              </div>
              <TrajectoryChart
                days={forecast.billingDays}
                target={settings.target}
                projected={forecast.projectedBill}
                planned={forecast.plannedBill}
                elapsedDays={forecast.daysElapsed}
                fixed={billBreakdown(0, settings).total}
              />
              <div className="bill-chart-callout">
                <TrendingDown />
                <span>
                  Estimated saving across the remaining {forecast.daysRemaining} days:{" "}
                  <strong>
                    {money(Math.max(0, forecast.projectedBill - forecast.plannedBill))}
                  </strong>{" "}
                  compared with the same usage continuing.
                </span>
              </div>
            </details>
          </>
        )}
        {view === "schedule" && (
          <details
            open
            className="bill-ai-plan bill-disclosure"
            aria-labelledby="bill-ai-plan-title"
          >
            <summary>
              <span>
                <strong>Optional daily schedule</strong>
                <small>Generate personalised suggestions with your AI connection</small>
              </span>
              <ChevronRight />
            </summary>
            <div className="bill-ai-head">
              <div className="bill-ai-mark" aria-hidden="true">
                <Sparkles />
              </div>
              <div>
                <p className="bill-eyebrow">OPTIONAL AI ASSISTANT</p>
                <h2 id="bill-ai-plan-title">
                  {aiPlan?.headline || "Turn this estimate into a daily routine."}
                </h2>
                <p>
                  {aiPlan?.summary ||
                    "Generate a dated, appliance-level plan from your target, tariff, billing cycle, and VOLTRA usage evidence."}
                </p>
              </div>
              <button
                type="button"
                className="bill-ai-generate"
                disabled={aiLoading || !forecast.hasUsageData || forecast.daysRemaining === 0}
                onClick={() => void buildWithGroq()}
              >
                {aiLoading ? (
                  <Loader2 className="animate-spin" />
                ) : aiPlan ? (
                  <RefreshCw />
                ) : (
                  <Sparkles />
                )}
                {aiLoading
                  ? "Building every day…"
                  : aiPlan
                    ? "Regenerate plan"
                    : "Generate schedule"}
              </button>
            </div>

            {aiError && (
              <div className="bill-ai-error" role="alert">
                <TriangleAlert /> <span>{aiError}</span>
              </div>
            )}

            {aiLoading ? (
              <div className="bill-ai-building" role="status">
                <span className="bill-ai-loader">
                  <Sparkles />
                  <i />
                </span>
                <div>
                  <strong>Groq is allocating {forecast.billingDays} days</strong>
                  <p>
                    Balancing essential loads, flexible runtime, tariff, taxes, and the{" "}
                    {money(settings.target)} ceiling.
                  </p>
                </div>
              </div>
            ) : aiPlan && activePlanDay ? (
              <>
                <div className="bill-ai-metrics">
                  <span>
                    <small>Planned bill</small>
                    <strong>{money(forecast.plannedBill)}</strong>
                  </span>
                  <span>
                    <small>Planned energy</small>
                    <strong>{forecast.plannedKwh.toFixed(1)} kWh</strong>
                  </span>
                  <span>
                    <small>Projected saving</small>
                    <strong>
                      {money(Math.max(0, forecast.projectedBill - forecast.plannedBill))}
                    </strong>
                  </span>
                  <span>
                    <small>Plan source</small>
                    <strong>{aiPlan.source === "demo" ? "Demo evidence" : "Live history"}</strong>
                  </span>
                </div>

                <div className="bill-week-strip" aria-label="Weekly plan summary">
                  {aiPlan.weeks.map((week) => (
                    <button
                      type="button"
                      key={week.week}
                      className={cn(
                        selectedPlanDate >= week.startDate &&
                          selectedPlanDate <= week.endDate &&
                          "active",
                      )}
                      onClick={() => setSelectedPlanDate(week.startDate)}
                    >
                      <span>WEEK {week.week}</span>
                      <strong>{week.budgetKwh.toFixed(1)} kWh</strong>
                      <small>
                        {planDate(week.startDate, { day: "numeric", month: "short" })}–
                        {planDate(week.endDate, { day: "numeric", month: "short" })}
                      </small>
                    </button>
                  ))}
                </div>

                <div className="bill-calendar-strip" aria-label="Select a day in the billing plan">
                  {aiPlan.days.map((day) => (
                    <button
                      type="button"
                      key={day.date}
                      className={cn(day.date === activePlanDay.date && "active")}
                      onClick={() => setSelectedPlanDate(day.date)}
                      aria-pressed={day.date === activePlanDay.date}
                    >
                      <span>{planDate(day.date, { weekday: "short" })}</span>
                      <strong>{planDate(day.date, { day: "2-digit" })}</strong>
                      <small>{day.budgetKwh.toFixed(1)} kWh</small>
                    </button>
                  ))}
                </div>

                <article className="bill-day-card">
                  <div className="bill-day-date">
                    <CalendarCheck2 />
                    <div>
                      <span>
                        {planDate(activePlanDay.date, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })}
                      </span>
                      <h3>{activePlanDay.focus}</h3>
                    </div>
                    <div className="bill-day-budget">
                      <small>DAILY ENERGY</small>
                      <strong>{activePlanDay.budgetKwh.toFixed(2)} kWh</strong>
                      <span>≈ {money(activePlanDay.estimatedCostInr)}</span>
                    </div>
                  </div>
                  <div className="bill-day-grid">
                    <div className="bill-day-actions">
                      <p className="bill-eyebrow">TODAY'S CHECKLIST</p>
                      {activePlanDay.actions.map((action) => (
                        <div key={action}>
                          <Check />
                          <span>{action}</span>
                        </div>
                      ))}
                    </div>
                    <div className="bill-day-targets">
                      <p className="bill-eyebrow">APPLIANCE WINDOWS</p>
                      {activePlanDay.loadTargets.length ? (
                        activePlanDay.loadTargets.map((target) => (
                          <div key={target.loadId}>
                            <span className="bill-target-icon">
                              {categoryIcon(target.category as ApplianceCategory)}
                            </span>
                            <span>
                              <strong>{target.name}</strong>
                              <small>{target.note}</small>
                            </span>
                            <span className="bill-target-time">
                              <b>{target.hours.toFixed(1)} h</b>
                              <small>{target.timeWindow}</small>
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="bill-no-targets">
                          <Info /> No special appliance window today; follow the checklist and daily
                          envelope.
                        </div>
                      )}
                    </div>
                  </div>
                </article>

                <div className="bill-priority-row">
                  {aiPlan.priorities.map((priority, index) => (
                    <span key={priority}>
                      <b>{String(index + 1).padStart(2, "0")}</b>
                      {priority}
                    </span>
                  ))}
                </div>
                <p className="bill-ai-footnote">
                  Generated by {aiPlan.provider} · Cost remains an estimate; your utility meter and
                  tariff bill are authoritative.
                </p>
              </>
            ) : (
              <div className="bill-ai-empty">
                <div>
                  <CalendarCheck2 />
                </div>
                <strong>Create an appliance schedule</strong>
                <p>
                  Get daily suggestions based on your appliances and remaining budget. An AI
                  connection in Settings is required. This does not switch appliances automatically.
                </p>
              </div>
            )}
          </details>
        )}
      </main>

      {setupOpen && (
        <div
          className="bill-modal-backdrop"
          role="presentation"
          onMouseDown={() => setSetupOpen(false)}
        >
          <section
            className="bill-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bill-goal-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="bill-drawer-head">
              <div>
                <span>01 / SET YOUR LIMIT</span>
                <h2 id="bill-goal-title">What should this month cost?</h2>
              </div>
              <button type="button" aria-label="Close" onClick={() => setSetupOpen(false)}>
                <X />
              </button>
            </div>
            <div className="bill-target-input">
              <span>₹</span>
              <input
                type="number"
                min="1"
                inputMode="decimal"
                aria-label="Monthly bill target"
                value={draft.target}
                onChange={(event) => setDraft({ ...draft, target: Number(event.target.value) })}
              />
              <small>monthly maximum</small>
            </div>
            <div className="bill-quick-targets">
              {[1500, 2500, 4000, 6000].map((target) => (
                <button
                  type="button"
                  key={target}
                  className={draft.target === target ? "active" : ""}
                  onClick={() => setDraft({ ...draft, target })}
                >
                  {money(target)}
                </button>
              ))}
            </div>
            <div className="bill-form-grid">
              <label>
                <span>Cycle starts</span>
                <input
                  type="date"
                  value={draft.cycleStart}
                  onChange={(e) => setDraft({ ...draft, cycleStart: e.target.value })}
                />
              </label>
              <label>
                <span>Cycle ends</span>
                <input
                  type="date"
                  value={draft.cycleEnd}
                  onChange={(e) => setDraft({ ...draft, cycleEnd: e.target.value })}
                />
              </label>
              <label>
                <span>Tariff per kWh</span>
                <div className="bill-input-affix">
                  <b>₹</b>
                  <input
                    type="number"
                    min="0.01"
                    step="0.1"
                    value={draft.tariffRate}
                    onChange={(e) => setDraft({ ...draft, tariffRate: Number(e.target.value) })}
                  />
                </div>
              </label>
              <label>
                <span>Fixed charges</span>
                <div className="bill-input-affix">
                  <b>₹</b>
                  <input
                    type="number"
                    min="0"
                    value={draft.fixedCharges}
                    onChange={(e) => setDraft({ ...draft, fixedCharges: Number(e.target.value) })}
                  />
                </div>
              </label>
              <label>
                <span>Taxes and duty</span>
                <div className="bill-input-affix">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={draft.taxPercent}
                    onChange={(e) => setDraft({ ...draft, taxPercent: Number(e.target.value) })}
                  />
                  <b>%</b>
                </div>
              </label>
            </div>
            <div className="bill-form-note">
              <Info /> Flat-rate estimate: (kWh × rate + fixed charges) × (1 + tax %). Enter values
              from your utility bill. Slabs, time-of-use rates, fuel surcharges, subsidies, arrears,
              and utility-specific tax rules are not calculated here.
            </div>
            <button type="button" className="bill-primary-button" onClick={saveGoal}>
              Save bill settings <ArrowRight />
            </button>
          </section>
        </div>
      )}

      {applianceOpen && (
        <div
          className="bill-modal-backdrop"
          role="presentation"
          onMouseDown={() => setApplianceOpen(false)}
        >
          <section
            className="bill-drawer bill-appliance-drawer"
            role="dialog"
            aria-modal="true"
            aria-labelledby="bill-appliance-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="bill-drawer-head">
              <div>
                <span>ADD ONLY WHAT VOLTRA CANNOT SEE</span>
                <h2 id="bill-appliance-title">Add an unmonitored appliance</h2>
              </div>
              <button type="button" aria-label="Close" onClick={() => setApplianceOpen(false)}>
                <X />
              </button>
            </div>
            <div className="bill-form-grid bill-appliance-form">
              <label className="wide">
                <span>Appliance name</span>
                <input
                  autoFocus
                  type="text"
                  placeholder="e.g. Bedroom air conditioner"
                  value={manualDraft.name}
                  onChange={(e) => setManualDraft({ ...manualDraft, name: e.target.value })}
                />
              </label>
              <label className="wide">
                <span>Appliance type</span>
                <select
                  value={manualDraft.category}
                  onChange={(e) =>
                    setManualDraft({
                      ...manualDraft,
                      category: e.target.value as ApplianceCategory,
                    })
                  }
                >
                  {Object.entries(categoryLabels).map(([value, label]) => (
                    <option value={value} key={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span>Rated power</span>
                <div className="bill-input-affix">
                  <input
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={manualDraft.watts}
                    onChange={(e) =>
                      setManualDraft({ ...manualDraft, watts: Number(e.target.value) })
                    }
                  />
                  <b>W</b>
                </div>
              </label>
              <label>
                <span>Quantity</span>
                <input
                  type="number"
                  min="1"
                  inputMode="numeric"
                  value={manualDraft.quantity}
                  onChange={(e) =>
                    setManualDraft({ ...manualDraft, quantity: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                <span>Hours each use</span>
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  inputMode="decimal"
                  value={manualDraft.hoursPerUse}
                  onChange={(e) =>
                    setManualDraft({ ...manualDraft, hoursPerUse: Number(e.target.value) })
                  }
                />
              </label>
              <label>
                <span>Uses per week</span>
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  inputMode="decimal"
                  value={manualDraft.usesPerWeek}
                  onChange={(e) =>
                    setManualDraft({ ...manualDraft, usesPerWeek: Number(e.target.value) })
                  }
                />
              </label>
            </div>
            <label className="bill-check-row">
              <input
                type="checkbox"
                checked={manualDraft.essential}
                onChange={(e) => setManualDraft({ ...manualDraft, essential: e.target.checked })}
              />
              <span>
                <strong>Treat as essential</strong>
                <small>The planner preserves all of its baseline use.</small>
              </span>
              <Check />
            </label>
            <div className="bill-form-note">
              <Info /> Add only appliances outside a monitored circuit. Enter average operating
              watts; nameplate watts can overstate cycling appliances such as refrigerators.
            </div>
            <button type="button" className="bill-primary-button" onClick={addAppliance}>
              Add to household plan <Plus />
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

function BillDetails({
  settings,
  forecast,
  source,
}: {
  settings: BillPlanSettings;
  forecast: BillForecast;
  source: UsageSource;
}) {
  const breakdown = billBreakdown(forecast.plannedKwh, settings);
  const baselineDaily = forecast.projectedKwh / forecast.billingDays;
  const scenario = (factor: number) =>
    billBreakdown(forecast.elapsedKwh + baselineDaily * factor * forecast.daysRemaining, settings)
      .total;
  return (
    <details open className="bill-disclosure bill-explanation">
      <summary>
        <span>
          <strong>Bill breakdown & what-if scenarios</strong>
          <small>Check the arithmetic, assumptions, and budget limits</small>
        </span>
        <ChevronRight />
      </summary>
      <div className="bill-explanation-grid">
        <section>
          <p className="bill-eyebrow">YOUR ESTIMATED BILL</p>
          <dl className="bill-breakdown">
            <div>
              <dt>
                Energy · {forecast.plannedKwh.toFixed(3)} kWh × ₹{settings.tariffRate.toFixed(2)}
              </dt>
              <dd>{moneyExact(breakdown.energy)}</dd>
            </div>
            <div>
              <dt>Fixed charges</dt>
              <dd>{moneyExact(breakdown.fixed)}</dd>
            </div>
            <div>
              <dt>Tax / duty · {settings.taxPercent}% of energy + fixed</dt>
              <dd>{moneyExact(breakdown.tax)}</dd>
            </div>
            <div className="bill-breakdown-total">
              <dt>Estimated total</dt>
              <dd>{moneyExact(breakdown.total)}</dd>
            </div>
          </dl>
          <p className="bill-method">
            Energy budget = max(0, (target ÷ (1 + tax / 100) − fixed) ÷ rate):{" "}
            <strong>{forecast.energyBudgetKwh.toFixed(3)} kWh</strong>.
          </p>
          <p className="bill-method">
            Elapsed use is modelled at the current daily average:{" "}
            <strong>{forecast.elapsedKwh.toFixed(3)} kWh</strong> across {forecast.daysElapsed}{" "}
            completed days. The remaining allowance applies to {forecast.daysRemaining} days,
            including today. This is not a meter-to-date bill.
          </p>
        </section>
        <section>
          <p className="bill-eyebrow">SAME TARIFF · CHANGES FROM TODAY</p>
          <div className="bill-scenarios">
            {[
              ["Current routine", forecast.projectedBill, "Current daily average continues."],
              [
                "Follow this plan",
                forecast.plannedBill,
                "Flexible use reduced; essential use retained.",
              ],
              ["20% more use", scenario(1.2), "Higher demand on the remaining days."],
              ["20% less use", scenario(0.8), "Illustration only; may reduce essential use."],
              ["Planning floor", forecast.minimumBill, "Maximum suggested flexible reductions."],
            ].map(([name, amount, note]) => (
              <div key={String(name)}>
                <span>
                  <strong>{name}</strong>
                  <small>{note}</small>
                </span>
                <b>{moneyExact(Number(amount))}</b>
              </div>
            ))}
          </div>
        </section>
      </div>
      <div className="bill-assumptions">
        {settings.tariffNote && (
          <p>
            <strong>Tariff source.</strong> {settings.tariffNote}
          </p>
        )}
        <p>
          <strong>{source === "demo" ? "Seeded demonstration." : "Usage-based estimate."}</strong>{" "}
          Costs cover only the listed loads. This is a flat effective tariff model, not a utility
          invoice; slabs, time-of-use pricing, fuel adjustments, subsidies and arrears are excluded.
          Compare rates and tax rules with your bill.
        </p>
        <p>
          <strong>How reductions work.</strong> Essential loads and refrigerators retain 100% of
          baseline use. Flexible reductions are shared proportionally, capped at 45% for AC, 40% for
          heating, 32% for washing, 25% for lighting/pumps, 20% for fans, 12% for mixed circuits and
          18% for other loads. These are planning assumptions, not measured efficiency gains.
          Runtime assumes average power stays constant.
        </p>
        <p>
          <strong>Budget limits.</strong> A target below fixed charges cannot be reached by reducing
          energy. A target below the planning floor needs a revised budget or different assumptions.
          A completed cycle receives no retrospective savings. Zero or missing history needs more
          readings before it supports a forecast.
        </p>
      </div>
    </details>
  );
}

function TrajectoryChart({
  days,
  target,
  projected,
  planned,
  elapsedDays,
  fixed,
}: {
  days: number;
  target: number;
  projected: number;
  planned: number;
  elapsedDays: number;
  fixed: number;
}) {
  const width = 900;
  const height = 270;
  const padX = 34;
  const padY = 22;
  const maximum = Math.max(target, projected, planned, 1) * 1.12;
  const y = (value: number) => height - padY - (value / maximum) * (height - padY * 2);
  const elapsedFraction = elapsedDays / days;
  const elapsedCost = fixed + (projected - fixed) * elapsedFraction;
  const points = (end: number) =>
    [0, elapsedFraction, 1]
      .map((fraction) => {
        const value =
          fraction <= elapsedFraction
            ? fixed + (projected - fixed) * fraction
            : elapsedCost +
              ((end - elapsedCost) * (fraction - elapsedFraction)) / (1 - elapsedFraction);
        return `${padX + fraction * (width - padX * 2)},${y(value)}`;
      })
      .join(" ");
  return (
    <div className="bill-chart-scroll">
      <svg
        className="bill-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Projected and planned monthly bill trajectory"
      >
        <defs>
          <linearGradient id="billArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c7ef37" stopOpacity=".24" />
            <stop offset="100%" stopColor="#c7ef37" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75, 1].map((fraction) => (
          <line
            key={fraction}
            x1={padX}
            x2={width - padX}
            y1={y(maximum * fraction)}
            y2={y(maximum * fraction)}
            className="bill-grid-line"
          />
        ))}
        <line
          x1={padX}
          x2={width - padX}
          y1={y(target)}
          y2={y(target)}
          className="bill-target-line"
        />
        <polyline points={points(projected)} className="bill-current-line" />
        <polygon
          points={`${padX},${height - padY} ${points(planned)} ${width - padX},${height - padY}`}
          fill="url(#billArea)"
        />
        <polyline points={points(planned)} className="bill-plan-line" />
        <circle cx={width - padX} cy={y(planned)} r="6" className="bill-end-dot" />
        <text x={padX} y={height - 2} className="bill-axis-text">
          DAY 1
        </text>
        <text x={width / 2} y={height - 2} textAnchor="middle" className="bill-axis-text">
          DAY {Math.ceil(days / 2)}
        </text>
        <text x={width - padX} y={height - 2} textAnchor="end" className="bill-axis-text">
          DAY {days}
        </text>
        <text
          x={width - padX - 8}
          y={Math.max(14, y(target) - 8)}
          textAnchor="end"
          className="bill-target-text"
        >
          {money(target)} TARGET
        </text>
      </svg>
    </div>
  );
}

function categoryIcon(category: ApplianceCategory) {
  switch (category) {
    case "air_conditioner":
      return <AirVent />;
    case "washing_machine":
      return <WashingMachine />;
    case "refrigerator":
      return <Refrigerator />;
    case "fan":
      return <Fan />;
    case "lighting":
      return <Lightbulb />;
    default:
      return <Zap />;
  }
}

function LoadRow({
  load,
  settings,
  source,
  expanded,
  onToggle,
  onRemove,
}: {
  load: LoadPlan;
  settings: BillPlanSettings;
  source: UsageSource;
  expanded: boolean;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  const energy = Math.max(0, load.monthlyKwh - load.reductionKwh);
  const awaiting = load.monitored && load.dailyKwh === 0 && load.coverageDays === 0;
  return (
    <article className={cn("bill-appliance-card", expanded && "expanded")}>
      <div className="bill-appliance-top">
        <ApplianceVisual name={load.name} category={load.category} className="bill-appliance-art" />
        <div>
          <h3>{load.name}</h3>
          <p>
            {source === "demo" && load.monitored
              ? "Simulated appliance"
              : load.monitored
                ? "Sensor history"
                : "Manual estimate"}
            {load.essential && " · Essential"}
          </p>
        </div>
        <span className="bill-appliance-price">
          <strong>{awaiting ? "—" : moneyExact(energy * settings.tariffRate)}</strong>
          <small>energy this period</small>
        </span>
      </div>
      <dl className="bill-appliance-facts">
        <div>
          <dt>Typical use</dt>
          <dd>{awaiting ? "—" : `${load.hoursPerDay.toFixed(1)} h / day`}</dd>
        </div>
        <div>
          <dt>Daily energy</dt>
          <dd>{awaiting ? "—" : `${load.dailyKwh.toFixed(2)} units`}</dd>
        </div>
        <div>
          <dt>Planned this period</dt>
          <dd>{awaiting ? "—" : `${energy.toFixed(2)} units`}</dd>
        </div>
      </dl>
      <div className="bill-appliance-action">
        <p>
          {awaiting
            ? "Waiting for enough usage history."
            : load.essential
              ? "Keep this appliance powered. Essential use is preserved."
              : load.reductionKwh > 0.01
                ? `Aim for ${load.recommendedHoursPerDay.toFixed(1)} h/day from today to reduce the bill.`
                : "Your current routine fits this plan."}
        </p>
        <button type="button" onClick={onToggle} aria-expanded={expanded}>
          Details <ChevronRight size={15} />
        </button>
      </div>
      {expanded && (
        <div className="bill-appliance-detail">
          <p>
            <strong>Cost calculation</strong> {energy.toFixed(3)} units × ₹
            {settings.tariffRate.toFixed(2)} = {moneyExact(energy * settings.tariffRate)}. Fixed
            charges and tax are shown once in the bill summary.
          </p>
          <p>
            <strong>Usage evidence</strong>{" "}
            {source === "demo"
              ? "Simulated history for illustration."
              : load.confidence === "measured"
                ? `${load.coverageDays} days of recorded history.`
                : "Estimated from available usage; not a verified meter total."}{" "}
            Runtime is active operating time; cycling appliances may stay powered longer.
          </p>
          <p>
            <strong>Daily plan</strong> {load.instruction}
          </p>
          {load.reductionKwh > 0.01 && (
            <p>
              Estimated saving from today: {moneyExact(load.reductionKwh * settings.tariffRate)} in
              energy charges. Completed days remain unchanged.
            </p>
          )}
          {onRemove && (
            <button type="button" className="bill-remove" onClick={onRemove}>
              <Trash2 /> Remove appliance
            </button>
          )}
        </div>
      )}
    </article>
  );
}
