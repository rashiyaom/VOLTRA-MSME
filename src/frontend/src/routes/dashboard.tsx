import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  ChevronDown,
  CircleDollarSign,
  Loader2,
  Power,
  ShieldAlert,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ModeStatusBanner } from "@/components/ModeStatusBanner";
import { useVoltricsStore } from "@/stores/useVoltricsStore";
import type { CircuitTelemetry } from "@/services/esp32Api";
import { toast } from "sonner";
import "@/dashboard.css";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Your home at a glance · VOLTRA" },
      {
        name: "description",
        content:
          "A clear overview of your home’s energy use, connected circuits and estimated energy cost.",
      },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const {
    operatingMode,
    connectionState,
    liveReading,
    recentHistory,
    overloadState,
    toggleCircuit,
    actuatingCircuitIds,
    triggerTestSpike,
    tariffRate,
    tariffCurrency,
  } = useVoltricsStore();
  const [mounted, setMounted] = useState(false);
  const [openingAll, setOpeningAll] = useState(false);
  useEffect(() => setMounted(true), []);
  const simulated = operatingMode === "SIMULATED";
  const isConnected = connectionState.startsWith("CONNECTED");
  const hasReading = (simulated || isConnected) && liveReading.valid !== false;
  const controlsAvailable = hasReading && !openingAll;
  const activeCircuits = liveReading.circuits.filter(
    (circuit) => circuit.state === "CLOSED",
  ).length;
  const powerKw = liveReading.active_power / 1000;
  const currency = tariffCurrency === "INR" ? "₹" : "$";
  const costPerHour = powerKw * tariffRate;
  const lastUpdate = new Date(liveReading.timestamp * 1000).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const history = useMemo(
    () =>
      recentHistory
        .filter((reading) => reading.valid !== false)
        .map((reading) => ({
          time: new Date(reading.timestamp * 1000).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          power: Number((reading.active_power / 1000).toFixed(3)),
        })),
    [recentHistory],
  );

  async function handleToggle(circuit: CircuitTelemetry) {
    if (!controlsAvailable) return;
    const target = circuit.state === "CLOSED" ? "OPEN" : "CLOSED";
    try {
      await toggleCircuit(circuit.id, target);
      toast.success(
        `${circuit.name}: ${target === "OPEN" ? "switched off" : "switched on"}${simulated ? " in simulation" : ""}`,
      );
    } catch {
      toast.error(`Could not update ${circuit.name}. Check the connection.`);
    }
  }
  async function handleOpenAll() {
    if (!controlsAvailable) return;
    setOpeningAll(true);
    try {
      for (const circuit of liveReading.circuits.filter((item) => item.state === "CLOSED"))
        await toggleCircuit(circuit.id, "OPEN");
      toast.success(simulated ? "All demo circuits switched off" : "All circuits switched off");
    } catch {
      toast.error("Some circuits may still be on. Check each circuit’s status.");
    } finally {
      setOpeningAll(false);
    }
  }
  if (!mounted) return null;

  return (
    <main className="home-dashboard">
      <div className="home-dashboard-wrap">
        <header className="home-dashboard-heading">
          <div>
            <p className="home-dashboard-eyebrow">VOLTRA / YOUR ENERGY, SIMPLIFIED</p>
            <h1>Your home at a glance.</h1>
            <p>See what’s running. Stay in control of your energy.</p>
          </div>
          <Link className="home-dashboard-button primary" to="/bill-plan">
            View bill plan <ArrowUpRight size={16} />
          </Link>
        </header>
        <ModeStatusBanner compact className="home-dashboard-source" />
        {overloadState.isOverloaded && (
          <div className="home-dashboard-alert" role="alert">
            <ShieldAlert size={20} />
            <div>
              <strong>{simulated ? "Demo overload detected" : "Overload detected"}</strong>
              <p>{overloadState.alertMessage || "Review circuit status before restoring power."}</p>
            </div>
            <Link to="/breakers">
              Review circuits <ArrowUpRight size={15} />
            </Link>
          </div>
        )}
        <section className="home-dashboard-metrics" aria-label="Energy overview">
          <article className="home-dashboard-metric featured">
            <div>
              <span>Power now</span>
              <Zap size={18} />
            </div>
            <p>
              {hasReading ? powerKw.toFixed(2) : "—"}
              <small>kW</small>
            </p>
            <span>
              {hasReading
                ? `${liveReading.current_rms.toFixed(2)} A total current`
                : "Connect your ESP32 to see readings"}
            </span>
          </article>
          <article className="home-dashboard-metric">
            <div>
              <span>Estimated energy cost</span>
              <CircleDollarSign size={18} />
            </div>
            <p>
              {hasReading ? `${currency}${costPerHour.toFixed(2)}` : "—"}
              <small>/ hour</small>
            </p>
            <span>
              At this load · {currency}
              {tariffRate.toFixed(2)} / kWh
            </span>
          </article>
          <article className="home-dashboard-metric">
            <div>
              <span>Circuits enabled</span>
              <SlidersHorizontal size={18} />
            </div>
            <p>
              {hasReading ? activeCircuits : "—"}
              <small>/ {liveReading.circuits.length}</small>
            </p>
            <span>
              {hasReading
                ? simulated
                  ? "Simulated circuits"
                  : "Connected device channels"
                : "Hardware status unavailable"}
            </span>
          </article>
        </section>
        <div className="home-dashboard-grid">
          <section className="home-dashboard-panel home-dashboard-trend">
            <div className="home-dashboard-section-head">
              <div>
                <p className="home-dashboard-eyebrow">ENERGY ACTIVITY</p>
                <h2>Recent power use</h2>
              </div>
              <Link to="/analytics" aria-label="Open energy analytics">
                <ArrowUpRight size={18} />
              </Link>
            </div>
            <p className="home-dashboard-caption">
              {hasReading
                ? `${simulated ? "Simulation" : "Device readings"} · updated ${lastUpdate}`
                : "Waiting for a device connection"}
            </p>
            <div
              className="home-dashboard-chart"
              role="img"
              aria-label="Recent power readings in kilowatts; a rolling session buffer, not a full day of usage"
            >
              {hasReading && history.length > 1 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history} margin={{ top: 12, right: 8, left: -15, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashboard-power-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                        <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
                    <XAxis
                      dataKey="time"
                      minTickGap={60}
                      tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                      axisLine={false}
                      tickLine={false}
                      unit=" kW"
                    />
                    <Tooltip
                      formatter={(value: number) => [`${value.toFixed(3)} kW`, "Power"]}
                      contentStyle={{
                        border: "1px solid var(--border)",
                        borderRadius: 10,
                        background: "var(--card)",
                        color: "var(--foreground)",
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="linear"
                      dataKey="power"
                      stroke="var(--primary)"
                      strokeWidth={2}
                      fill="url(#dashboard-power-fill)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="home-dashboard-empty">
                  <Activity size={28} />
                  <strong>
                    {hasReading ? "Collecting readings" : "Your energy activity will appear here"}
                  </strong>
                  <span>
                    {hasReading
                      ? "The chart starts after two readings arrive."
                      : "Connect a device in Settings to begin."}
                  </span>
                </div>
              )}
            </div>
            <p className="home-dashboard-footnote">
              Recent session only. Hourly cost uses the configured energy rate and excludes fixed
              charges and taxes.
            </p>
          </section>
          <section className="home-dashboard-panel home-dashboard-circuits">
            <div className="home-dashboard-section-head">
              <div>
                <p className="home-dashboard-eyebrow">QUICK CONTROLS</p>
                <h2>Your circuits</h2>
              </div>
              <Link to="/breakers" aria-label="Open all circuit controls">
                <ArrowUpRight size={18} />
              </Link>
            </div>
            <div className="home-dashboard-circuit-list">
              {liveReading.circuits.map((circuit) => {
                const busy = actuatingCircuitIds[circuit.id];
                const on = circuit.state === "CLOSED";
                const tripped = circuit.state === "TRIPPED";
                return (
                  <div className="home-dashboard-circuit" key={circuit.id}>
                    <div
                      className={`home-dashboard-circuit-icon ${hasReading && on ? "on" : ""} ${tripped && hasReading ? "tripped" : ""}`}
                    >
                      <Power size={17} />
                    </div>
                    <div className="home-dashboard-circuit-label">
                      <strong>{circuit.name}</strong>
                      <span>
                        {hasReading
                          ? `${tripped ? "Tripped" : on ? "On" : "Off"} · ${circuit.current.toFixed(2)} A`
                          : "Offline"}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="home-dashboard-circuit-toggle"
                      disabled={!controlsAvailable || busy}
                      aria-label={`${on ? "Switch off" : "Switch on"} ${circuit.name}`}
                      aria-pressed={hasReading && on}
                      onClick={() => handleToggle(circuit)}
                    >
                      {busy ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : tripped ? (
                        "Reset"
                      ) : on ? (
                        "Turn off"
                      ) : (
                        "Turn on"
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="home-dashboard-circuit-footer">
              <span>
                {simulated
                  ? "Controls affect demo data."
                  : "Controls send commands to your device."}
              </span>
              <button
                type="button"
                disabled={!controlsAvailable || activeCircuits === 0}
                onClick={handleOpenAll}
              >
                {openingAll ? "Switching off…" : "Turn all off"}
              </button>
            </div>
          </section>
        </div>
        <details className="home-dashboard-diagnostics">
          <summary>
            <Activity size={16} />
            <span>Electrical details & diagnostics</span>
            <ChevronDown size={16} />
          </summary>
          <div className="home-dashboard-diagnostics-content">
            <dl>
              <div>
                <dt>Voltage</dt>
                <dd>{hasReading ? `${liveReading.voltage_rms.toFixed(1)} V` : "Unavailable"}</dd>
              </div>
              <div>
                <dt>Frequency</dt>
                <dd>{hasReading ? `${liveReading.frequency.toFixed(1)} Hz` : "Unavailable"}</dd>
              </div>
              <div>
                <dt>Power factor</dt>
                <dd>{hasReading ? liveReading.power_factor.toFixed(2) : "Unavailable"}</dd>
              </div>
            </dl>
            <div className="home-dashboard-diagnostic-actions">
              <Link className="home-dashboard-button" to="/stream">
                Waveform stream <ArrowUpRight size={15} />
              </Link>
              <Link className="home-dashboard-button" to="/settings">
                Device settings <ArrowUpRight size={15} />
              </Link>
              {simulated && (
                <button
                  className="home-dashboard-button"
                  type="button"
                  onClick={() => {
                    triggerTestSpike();
                    toast.info("Demo load surge started. Watch circuit status for the result.");
                  }}
                >
                  Test demo overload <Zap size={15} />
                </button>
              )}
            </div>
            <p className="home-dashboard-footnote">
              Values reflect the current source. Sensor calibration and firmware determine
              measurement accuracy.
            </p>
          </div>
        </details>
      </div>
    </main>
  );
}
