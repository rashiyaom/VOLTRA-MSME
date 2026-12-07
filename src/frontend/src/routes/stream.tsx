import "@/stream-workspace.css";
import { ApplianceVisual } from "@/components/ApplianceVisual";
import { circuitWatts } from "@/lib/usagePatterns";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef, useMemo, type CSSProperties } from "react";
import { useVoltricsStore } from "@/stores/useVoltricsStore";
import type { TelemetrySnapshot } from "@/services/esp32Api";
import { ModeStatusBanner } from "@/components/ModeStatusBanner";
import { AdaptiveAnomalyPanel } from "@/components/AdaptiveAnomalyPanel";
import { toast } from "sonner";
import {
  LineChart,
  Line,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Play,
  Pause,
  Maximize2,
  Minimize2,
  ChevronDown,
  SlidersHorizontal,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/stream")({
  head: () => ({
    meta: [
      { title: "VOLTRA — Live ESP32 AC Waveform & Multi-Channel Telemetry Stream" },
      {
        name: "description",
        content:
          "Real-time sensor telemetry streaming from ESP32 with dual CT loads, AC RMS voltage, live mathematical formula calculations, and Rupee (₹) cost tracking.",
      },
    ],
  }),
  component: LiveStreamPage,
});

export type SignalChannel =
  | "voltage"
  | "load1"
  | "load2"
  | "load3"
  | "load4"
  | "load5"
  | "totalCurrent"
  | "totalPower"
  | "burnRate";

export interface ChannelConfig {
  key: SignalChannel;
  label: string;
  shortLabel: string;
  unit: string;
  color: string;
  gradientId: string;
  axisSide: "left" | "right";
}

export const SIGNAL_CHANNELS: ChannelConfig[] = [
  {
    key: "voltage",
    label: "Voltage (V)",
    shortLabel: "Voltage",
    unit: "V",
    color: "#7aaec2", // Soft blue
    gradientId: "streamVoltageGrad",
    axisSide: "left",
  },
  {
    key: "load1",
    label: "Load 1 (CT 1) (A)",
    shortLabel: "Load 1",
    unit: "A",
    color: "#86b69b", // Sage
    gradientId: "streamLoad1Grad",
    axisSide: "right",
  },
  {
    key: "load2",
    label: "Load 2 (CT 2) (A)",
    shortLabel: "Load 2",
    unit: "A",
    color: "#b397c6", // Lavender
    gradientId: "streamLoad2Grad",
    axisSide: "right",
  },
  {
    key: "load3",
    label: "Breaker 3 (Mains/Induction) (A)",
    shortLabel: "Breaker 3",
    unit: "A",
    color: "#d1a27f", // Soft apricot
    gradientId: "streamLoad3Grad",
    axisSide: "right",
  },
  {
    key: "load4",
    label: "Breaker 4 (Server Hub) (A)",
    shortLabel: "Breaker 4",
    unit: "A",
    color: "#8ea6c4", // Slate blue
    gradientId: "streamLoad4Grad",
    axisSide: "right",
  },
  {
    key: "load5",
    label: "Breaker 5 (Heat Pump) (A)",
    shortLabel: "Breaker 5",
    unit: "A",
    color: "#b8b37e", // Muted olive
    gradientId: "streamLoad5Grad",
    axisSide: "right",
  },
  {
    key: "totalCurrent",
    label: "Total Current (A)",
    shortLabel: "Current",
    unit: "A",
    color: "#75aaa4", // Sea glass
    gradientId: "streamTotalCurrentGrad",
    axisSide: "right",
  },
  {
    key: "totalPower",
    label: "Total Power (W)",
    shortLabel: "Power",
    unit: "W",
    color: "#77b6ad", // Soft teal
    gradientId: "streamPowerTotalGrad",
    axisSide: "right",
  },
  {
    key: "burnRate",
    label: "Burn Rate (₹/hr)",
    shortLabel: "₹/hr",
    unit: "₹/hr",
    color: "#cb91a0", // Dusty rose
    gradientId: "streamBurnRateGrad",
    axisSide: "right",
  },
];

export interface TelemetryHistoryTick {
  time: string;
  voltage: number;
  load1: number;
  load2: number;
  load3: number;
  load4: number;
  load5: number;
  totalCurrent: number;
  totalPower: number;
  burnRate: number;
}

const DEFAULT_ESP32_DATASET = `Time\tVoltage (V)\tLoad 1 (A)\tLoad 2 (A)
20:19:27.881\t197.35\t0.029\t0.252
20:19:29.677\t197.20\t0.031\t0.256
20:19:31.395\t197.01\t0.029\t0.251
20:19:33.069\t197.22\t0.028\t0.260
20:19:34.816\t197.39\t0.030\t0.272
20:19:36.505\t196.99\t0.031\t0.269
20:19:38.174\t196.65\t0.030\t0.257
20:19:39.918\t196.63\t0.030\t0.256
20:19:41.601\t197.43\t0.030\t0.245
20:19:43.293\t196.98\t0.030\t0.249
20:19:45.003\t1.41\t0.005\t0.005
20:19:46.666\t1.35\t0.005\t0.005
20:19:48.426\t1.35\t0.005\t0.005
20:19:50.119\t1.37\t0.005\t0.005
20:19:51.794\t1.39\t0.004\t0.030
20:19:53.535\t0.91\t0.005\t0.005
20:19:55.198\t0.98\t0.005\t0.005
20:19:56.915\t1.02\t0.005\t0.005
20:19:58.640\t0.92\t0.005\t0.005
20:20:00.304\t0.86\t0.005\t0.005
20:20:02.007\t0.97\t0.005\t0.005`;

/**
 * Converts any live telemetry snapshot from the store into a real-time graph tick,
 * strictly factoring in the actual circuit breaker states (0.000A when OPEN or TRIPPED).
 */
export function snapshotToTick(snap: TelemetrySnapshot, tariffRate = 7.5, timeOverride?: string): TelemetryHistoryTick {
  const d = snap.timestamp ? new Date(snap.timestamp * 1000) : new Date();
  const fallbackTime = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}.${String(d.getMilliseconds()).padStart(3, "0")}`;

  const timeStr = timeOverride || (snap.rawTime && snap.rawTime.includes(":") ? snap.rawTime : fallbackTime);

  const circuits = snap.circuits || [];
  const c1 = circuits.find((c) => c.id === "c1") || circuits[0];
  const c2 = circuits.find((c) => c.id === "c2") || circuits[1];
  const c3 = circuits.find((c) => c.id === "c3") || circuits[2];
  const c4 = circuits.find((c) => c.id === "c4") || circuits[3];
  const c5 = circuits.find((c) => c.id === "c5") || circuits[4];

  // Breaker amperage is strictly 0.000A when OPEN or TRIPPED
  const l1 = Number(((c1 && c1.state === "CLOSED") ? (c1.current ?? snap.load1 ?? 0) : 0).toFixed(3));
  const l2 = Number(((c2 && c2.state === "CLOSED") ? (c2.current ?? snap.load2 ?? 0) : 0).toFixed(3));
  const l3 = Number(((c3 && c3.state === "CLOSED") ? (c3.current ?? 0) : 0).toFixed(3));
  const l4 = Number(((c4 && c4.state === "CLOSED") ? (c4.current ?? 0) : 0).toFixed(3));
  const l5 = Number(((c5 && c5.state === "CLOSED") ? (c5.current ?? 0) : 0).toFixed(3));

  const voltage = Number((snap.voltage_rms ?? 0).toFixed(2));

  // Calculated total current from active branch breakers or CTs
  const totalCurrent = snap.current_rms > 0
    ? Number(snap.current_rms.toFixed(3))
    : Number((l1 + l2).toFixed(3));

  // Calculated active power P = V * I
  const totalPower = snap.active_power > 0
    ? Number(snap.active_power.toFixed(2))
    : Number((voltage * totalCurrent).toFixed(2));

  const powerKw = Number((totalPower / 1000).toFixed(4));
  const burnRate = Number((powerKw * tariffRate).toFixed(3));

  return {
    time: timeStr,
    voltage,
    load1: l1,
    load2: l2,
    load3: l3,
    load4: l4,
    load5: l5,
    totalCurrent,
    totalPower,
    burnRate,
  };
}

/**
 * Initializes the history buffer from real-time store history or live snapshot
 */
function createInitialBuffer(
  recentHistory: TelemetrySnapshot[],
  liveReading: TelemetrySnapshot,
  tariff: number
): TelemetryHistoryTick[] {
  if (recentHistory && recentHistory.length >= 5) {
    return recentHistory.slice(-30).map((s) => snapshotToTick(s, tariff));
  }

  return [snapshotToTick(liveReading, tariff)];
}

function LiveStreamPage() {
  const {
    operatingMode,
    connectionState,
    liveReading,
    recentHistory,
    overloadState,
    toggleCircuit,
    actuatingCircuitIds,
    triggerTestSpike,
    clearTestSpike,
    setSimulationSpeed,
    tariffRate,
    ingestRawEsp32Line,
  } = useVoltricsStore();

  const isConnected = connectionState.startsWith('CONNECTED');
  const rateInr = tariffRate || 7.5;
  const [selectedSignals, setSelectedSignals] = useState<Set<SignalChannel>>(
    () => new Set(["load1", "load2", "load3"]),
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [streamRateMs, setStreamRateMs] = useState<number>(500); // 2Hz default
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const chartWrapperRef = useRef<HTMLDivElement>(null);

  // Initialize buffer dynamically from live store state without hardcoded static data
  const [historyBuffer, setHistoryBuffer] = useState<TelemetryHistoryTick[]>(() =>
    createInitialBuffer(recentHistory, liveReading, rateInr)
  );

  // Log text for ingestion
  const [customLogText, setCustomLogText] = useState<string>(DEFAULT_ESP32_DATASET);
  const [isReplaying, setIsReplaying] = useState<boolean>(false);
  const replayIntervalRef = useRef<any>(null);

  // Fullscreen sync
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    return () => document.removeEventListener("fullscreenchange", handleFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (chartWrapperRef.current?.requestFullscreen) {
          await chartWrapperRef.current.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch {
      toast.error("Could not toggle fullscreen mode");
    }
  };

  // ── LIVE FORMULA DERIVATIONS STRICTLY TIED TO CIRCUIT BREAKERS ──
  const circuits = liveReading.circuits || [];
  const signalChannels = useMemo(() => SIGNAL_CHANNELS.flatMap(channel => {
    const match = channel.key.match(/^load(\d)$/);
    if (!match) return [channel];
    const circuit = liveReading.circuits.find(c => c.id === `c${match[1]}`);
    return circuit ? [{ ...channel, label: `${circuit.name} (A)`, shortLabel: circuit.name }] : [];
  }), [liveReading.circuits]);

  const visibleSignals = signalChannels.filter(signal => selectedSignals.has(signal.key));

  const handleSignalToggle = (key: SignalChannel) => {
    setSelectedSignals(previous => {
      const next = new Set(previous);
      if (next.has(key)) {
        if (next.size === 1) {
          toast.info("Keep at least one signal selected");
          return previous;
        }
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const c1 = circuits.find((c) => c.id === "c1") || circuits[0];
  const c2 = circuits.find((c) => c.id === "c2") || circuits[1];

  const curVoltage = Number((liveReading.voltage_rms ?? 0).toFixed(2));
  const curFrequency = Number((liveReading.frequency ?? 50.0).toFixed(2));

  // Breaker amperage is strictly 0.000A when OPEN or TRIPPED
  const curLoad1 = Number(((c1 && c1.state === "CLOSED") ? (c1.current ?? liveReading.load1 ?? 0) : 0).toFixed(3));
  const curLoad2 = Number(((c2 && c2.state === "CLOSED") ? (c2.current ?? liveReading.load2 ?? 0) : 0).toFixed(3));

  // Active dual current from CT sensors
  const curDualCurrent = Number((curLoad1 + curLoad2).toFixed(3));

  // Real-time calculated total current from active branch breakers
  const curTotalCurrent = liveReading.current_rms > 0
    ? Number(liveReading.current_rms.toFixed(3))
    : curDualCurrent;

  const curTotalPower = liveReading.active_power > 0
    ? Number(liveReading.active_power.toFixed(2))
    : Number((curVoltage * curTotalCurrent).toFixed(2));

  const curPowerKw = Number((curTotalPower / 1000).toFixed(4));
  const curBurnRate = Number((curPowerKw * rateInr).toFixed(3));
  const totalPowerValue = curTotalPower >= 1000
    ? { amount: (curTotalPower / 1000).toFixed(2), unit: "kW" }
    : { amount: curTotalPower.toFixed(1), unit: "W" };

  // ── REACTIVE REAL-TIME GRAPH INGESTION (FIRES ON EACH TELEMETRY FRAME) ──
  useEffect(() => {
    if (!isPlaying) return;

    const now = new Date();
    const freshTimeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}.${String(now.getMilliseconds()).padStart(3, "0")}`;

    const tick = snapshotToTick(liveReading, rateInr, freshTimeStr);

    setHistoryBuffer((prev) => {
      const next = [...prev, tick];
      if (next.length > 40) return next.slice(next.length - 40);
      return next;
    });

  }, [liveReading, isPlaying, rateInr, streamRateMs]);

  // Adjust the demo refresh interval; hardware timing stays in control of the device.
  const handleChangeSpeed = (ms: number) => {
    setStreamRateMs(ms);
    setSimulationSpeed(ms);
    toast.info(`Streaming frequency set to ${ms === 100 ? "10Hz (100ms)" : ms === 500 ? "2Hz (500ms)" : "1Hz (1s)"}`);
  };

  // Replay pasted ESP32 logs
  const handleStartReplay = () => {
    const rawLines = customLogText
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith("Time"));

    if (rawLines.length === 0) {
      toast.error("No valid telemetry lines found");
      return;
    }

    if (isReplaying) {
      clearInterval(replayIntervalRef.current);
      setIsReplaying(false);
      toast.info("Replay paused");
      return;
    }

    setIsReplaying(true);
    toast.success(`Replaying ${rawLines.length} hardware frames at 1Hz`);

    let idx = 0;
    replayIntervalRef.current = setInterval(() => {
      if (idx >= rawLines.length) {
        clearInterval(replayIntervalRef.current);
        setIsReplaying(false);
        toast.success("Stream replay complete");
        return;
      }
      ingestRawEsp32Line(rawLines[idx]);
      idx++;
    }, 1000);
  };

  const handleToggleBreaker = async (
    id: string,
    name: string,
    currentState: "OPEN" | "CLOSED" | "TRIPPED"
  ) => {
    const targetState = currentState === "CLOSED" ? "OPEN" : "CLOSED";
    try {
      await toggleCircuit(id, targetState);
      if (targetState === "OPEN") {
        toast.warning(`Circuit Breaker "${name}" Tripped / Isolated`, {
          description: "Amperage instantly dropped to 0.000A in waveform stream.",
        });
      } else {
        toast.success(`Circuit Breaker "${name}" Closed / Energized`, {
          description: "Current draw resumed within rated capacity.",
        });
      }
    } catch {
      toast.error(`Relay communication failed for ${name}`);
    }
  };

  const canControl = operatingMode === "SIMULATED" || isConnected;
  return (
    <div className="stream-workspace">
      <div className="stream-wrap">
        <header className="stream-heading">
          <div><p className="stream-eyebrow">VOLTRA / LIVE ENERGY</p><h1>Your home, in real time.</h1><p>Watch your electricity use and manage connected appliances.</p></div>
        </header>
        <ModeStatusBanner />
        <dl className="stream-summary">
          <div><dt>Total power</dt><dd>{totalPowerValue.amount} <small>{totalPowerValue.unit}</small></dd></div>
          <div><dt>Supply voltage</dt><dd>{curVoltage.toFixed(1)} <small>V</small></dd></div>
          <div><dt>Estimated energy cost</dt><dd>₹{curBurnRate.toFixed(2)} <small>/ hour</small></dd></div>
        </dl>
        <section ref={chartWrapperRef} className={cn("stream-chart-panel", isFullscreen && "is-fullscreen")}>
          <div className="stream-chart-head">
            <div><h2>Energy activity</h2><p>{isPlaying ? "Updating" : "Chart paused"} · {operatingMode === "SIMULATED" ? "Simulated readings" : isConnected ? "Connected device" : "Device offline"} · recent session</p></div>
            <div className="stream-chart-actions">
              <details className="stream-signal-picker">
                <summary><SlidersHorizontal size={15}/> Choose signals <span>{visibleSignals.length} selected</span><ChevronDown size={14}/></summary>
                <fieldset>
                  <legend className="sr-only">Signals shown on the graph</legend>
                  {signalChannels.map(signal=><label key={signal.key}>
                    <input type="checkbox" checked={selectedSignals.has(signal.key)} onChange={()=>handleSignalToggle(signal.key)}/>
                    <i style={{"--signal-color":signal.color} as CSSProperties}/>
                    <span>{signal.shortLabel}<small>{signal.unit}</small></span>
                  </label>)}
                </fieldset>
              </details>
              <button className="stream-icon-button" type="button" onClick={()=>setIsPlaying(!isPlaying)} aria-label={isPlaying ? "Pause chart" : "Resume chart"} title={isPlaying ? "Pause chart" : "Resume chart"}>{isPlaying ? <Pause size={17}/> : <Play size={17}/>}</button>
              <button className="stream-icon-button" type="button" onClick={toggleFullscreen} aria-label={isFullscreen ? "Exit fullscreen" : "Expand chart"}>{isFullscreen ? <Minimize2 size={17}/> : <Maximize2 size={17}/>}</button>
            </div>
          </div>
          <div className="stream-plot">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historyBuffer} margin={{top:16,right:18,bottom:0,left:0}}>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 5" vertical={false}/>
                <XAxis dataKey="time" axisLine={false} tickLine={false} minTickGap={60} tickFormatter={value=>String(value).slice(0,8)} tick={{fill:"var(--muted-foreground)",fontSize:10}}/>
                {visibleSignals.map(signal=><YAxis key={signal.key} yAxisId={signal.key} width={0} hide domain={["auto","auto"]}/>) }
                <Tooltip contentStyle={{background:"var(--card)",border:"1px solid var(--border)",borderRadius:8,fontSize:12}}/>
                {visibleSignals.map(signal=><Line key={signal.key} type="monotone" dataKey={signal.key} name={`${signal.shortLabel} (${signal.unit})`} yAxisId={signal.key} stroke={signal.color} strokeWidth={2.2} dot={false} activeDot={{r:3,strokeWidth:0}} isAnimationActive={false} connectNulls={false}/>) }
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="stream-chart-legend" aria-label="Visible graph signals">
            {visibleSignals.map(signal=><span key={signal.key}><i style={{"--signal-color":signal.color} as CSSProperties}/>{signal.shortLabel} <small>({signal.unit})</small></span>)}
          </div>
          <p className="stream-chart-caption">Each signal has its own scale; hover over a line for its exact reading and unit. Pausing the chart does not stop recording or switch appliances.</p>
        </section>
        <section className="stream-appliances">
          <div className="stream-section-heading"><div><h2>Your appliances</h2><p>{circuits.length} appliances · {operatingMode === "SIMULATED" ? "controls affect the demo" : isConnected ? "controls operate connected relays" : "connect a device to manage relays"}</p></div><Link to="/bill-plan">View appliance costs <ChevronDown size={15}/></Link></div>
          <div className="stream-appliance-list">
            {circuits.map(circuit=>{
              const enabled = circuit.state === "CLOSED";
              const pending = Boolean(actuatingCircuitIds[circuit.id]);
              const power = circuitWatts(liveReading,circuit.id);
              const applianceStatus = circuit.state === "TRIPPED"
                ? "Tripped"
                : !enabled
                  ? "Switched off"
                  : power && power.watts > 0 && power.watts <= 10
                    ? "Standby draw"
                    : circuit.current > 0.01
                      ? "Drawing power"
                      : "Enabled · idle";
              const supported = connectionState !== "CONNECTED_BLYNK" || ['c1','c2'].includes(circuit.id);
              return <article className="stream-appliance-row" key={circuit.id}>
                <ApplianceVisual name={circuit.name}/>
                <div className="stream-appliance-name"><h3>{circuit.name}</h3><p><i className={enabled ? "enabled" : ""}/>{applianceStatus}</p></div>
                <div className="stream-appliance-value"><strong>{power ? power.watts.toFixed(1) : "—"}<small> W</small></strong><span>{circuit.current.toFixed(3)} A</span></div>
                <button className="stream-switch" type="button" role="switch" aria-checked={enabled} aria-label={`${enabled ? "Turn off" : "Turn on"} ${circuit.name}`} disabled={!canControl || !supported || pending} onClick={()=>handleToggleBreaker(circuit.id,circuit.name,circuit.state)}>{pending ? <Loader2 size={16} className="animate-spin"/> : <span/>}</button>
              </article>;
            })}
          </div>
        </section>
        <details className="stream-diagnostics"><summary><span>Diagnostics & tools<small>Signal details, learning status and demo tools</small></span><ChevronDown size={16}/></summary>
          <div className="stream-diagnostics-body">
            <dl className="stream-technical"><div><dt>Frequency</dt><dd>{curFrequency.toFixed(1)} Hz</dd></div><div><dt>Current</dt><dd>{curTotalCurrent.toFixed(3)} A</dd></div><div><dt>Energy rate</dt><dd>₹{rateInr.toFixed(2)} / kWh</dd></div></dl>
            <p className="stream-chart-caption">Cost per hour = power in kW × energy rate. Fixed charges and tax are excluded. Power derived from current sensors is estimated unless the device reports measured active power.</p>
            {operatingMode === "SIMULATED" && circuits.some(circuit => /refrigerator|fridge/i.test(circuit.name)) && <p className="stream-chart-caption">The seeded refrigerator stays powered between compressor cycles; its small modeled standby draw is excluded from monthly bill history.</p>}
            <AdaptiveAnomalyPanel compact source={operatingMode === "SIMULATED" ? "demo" : "hardware"} activeCircuitIds={circuits.map(c=>c.id)} labels={Object.fromEntries(circuits.map(c=>[c.id,c.name]))}/>
            {operatingMode === "SIMULATED" && <div className="stream-demo-tools">
              <label>Demo refresh <select value={streamRateMs} onChange={e=>handleChangeSpeed(Number(e.target.value))}><option value={1000}>Every second</option><option value={500}>Twice a second</option><option value={100}>10 times a second</option></select></label>
              <button type="button" className="stream-button" onClick={()=>{if(overloadState.isOverloaded) clearTestSpike(); else triggerTestSpike();}}>{overloadState.isOverloaded ? "Clear overload test" : "Test demo overload"}</button>
              <details><summary>Replay sample readings</summary><p className="stream-chart-caption">Format: time, voltage, current for each sensor.</p><textarea aria-label="Sample ESP32 readings" value={customLogText} onChange={e=>setCustomLogText(e.target.value)} rows={4}/><button className="stream-button" type="button" onClick={handleStartReplay}>{isReplaying ? "Pause replay" : "Start replay"}</button></details>
            </div>}
          </div>
        </details>
      </div>
    </div>
  );
}
