<div align="center">

<img src="assets/voltra-logo.png" alt="VOLTRA Logo" width="160" />

# VOLTRA MSME
### Next-Gen IoT Smart Home Energy Telemetry, Sub-Panel Circuit Control & Autonomous Overload Protection

[![Vercel Deployment](https://img.shields.io/badge/Live_Deployment-voltra--msme.vercel.app-000000.svg?logo=vercel&logoColor=white)](https://voltra-msme.vercel.app)
[![ESP32-S3](https://img.shields.io/badge/Microcontroller-ESP32--S3_Dual--Core_240MHz-red.svg?logo=espressif)](docs/ESP32-LAN-GATEWAY.md)
[![Trip Latency](https://img.shields.io/badge/Trip_Latency-%3C8ms_Solid--State-brightgreen.svg)](#autonomous-protection--overload-guardian)
[![Sampling](https://img.shields.io/badge/AC_Sampling-50Hz_True--RMS-blue.svg)](#hardware-architecture--pinout)
[![Frontend](https://img.shields.io/badge/Frontend-React_19_+_TanStack_Router_+_Tailwind_v4-61DAFB.svg?logo=react)](src/frontend)
[![Backend](https://img.shields.io/badge/Backend-FastAPI_Python_3.11+-009688.svg?logo=fastapi)](src/backend)
[![AI Engine](https://img.shields.io/badge/AI_Copilot-Groq_GPT--OSS_120B-orange.svg)](#multi-layer-intelligence--ai-architecture)
[![Mobile](https://img.shields.io/badge/Mobile-Capacitor_Android_APK-blueviolet.svg?logo=android)](src/frontend)
[![Intellectual Property](https://img.shields.io/badge/IP_Status-Patent_Pending-critical.svg)](#hardware-prototype--patent-notice)

<br />

**VOLTRA MSME** replaces slow, passive mechanical bi-metal breakers with sub-8ms solid-state relays, continuous 50 Hz True-RMS waveform sampling, online adaptive machine learning, explainable Indian Rupee (₹) monthly bill planning, and context-grounded AI copilot assistance.

<br />

> 🌐 **Live Web Application Deployed on Vercel:**  
> ### **[https://voltra-msme.vercel.app](https://voltra-msme.vercel.app)**

<br />

[🌐 Live Deployment](https://voltra-msme.vercel.app) • [🎬 Live Animations](#-live-animated-demonstrations) • [📸 Hardware Prototype](#-physical-hardware-prototype--patent-notice) • [⚡ Hardware Pinout](#-hardware-architecture--pinout) • [🧠 AI & ML](#-multi-layer-intelligence--ai-architecture) • [🚀 Quick Start](#-quick-start) • [📄 Master PDF Showcase](VOLTRA_Live_Platform_Showcase.pdf)

</div>

---

## 🎬 Live Animated Demonstrations

Witness VOLTRA's real-time telemetry pipeline, instantaneous AC sinusoidal wave tracking, breaker tripping, tariff modeling, and online adaptive learning running on live simulated dummy telemetry:

### 1. High-Speed Multi-Channel Oscilloscope Stream
Real-time 50 Hz AC waveform tracking with dynamic voltage and branch current harmonics, live formula calculations ($P = V \times (I_1 + I_2)$), and instant Rupee burn-rate tracking (₹/hr):

<div align="center">
  <img src="assets/live_waveform_stream.gif" alt="VOLTRA Live Oscilloscope Waveform Stream" width="95%" style="border-radius: 12px; border: 1px solid #333; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
  <p><em>Figure 1: Live Oscilloscope — Real-time AC waveform rendering, instantaneous power factor calculation, and dynamic ₹/hr cost tracking.</em></p>
</div>

<br />

### 2. Energy Command Center & Load Trajectory
The primary homeowner cockpit displaying live line voltage, aggregate amperage, active power in kW, power factor, Breaker Guardian ARMED status, and live 24-hour power trajectory curve:

<div align="center">
  <img src="assets/live_dashboard_telemetry.gif" alt="VOLTRA Live Dashboard Telemetry" width="95%" style="border-radius: 12px; border: 1px solid #333; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
  <p><em>Figure 2: Energy Command Center — Live AC voltage RMS, power factor, sub-8ms Guardian state, and real-time load trajectory.</em></p>
</div>

<br />

### 3. Smart Breakers & Relay Matrix Actuation
Dedicated sub-panel controls for Living Room HVAC, Kitchen Refrigeration, Master Lighting, EV Charger, and Utility with instantaneous breaker open/close switching and overload cut-offs:

<div align="center">
  <img src="assets/smart_breakers_live.gif" alt="VOLTRA Smart Breakers Matrix" width="95%" style="border-radius: 12px; border: 1px solid #333; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
  <p><em>Figure 3: Smart Breaker Matrix — 5 physical branch relays with real-time amperage gauges, rated capacity bars, and master emergency cut-off.</em></p>
</div>

<br />

### 4. Indian Rupee Tariff & Diurnal Load Analytics
24-hour diurnal profile modeling, Time-of-Use (ToU) GERC tariff slab comparisons (Peak, Normal, Off-Peak), solar generation offset scenarios, and dynamic load-shifting cost projections:

<div align="center">
  <img src="assets/analytics_tariff_simulator.gif" alt="VOLTRA Tariff Simulator & Diurnal Analytics" width="95%" style="border-radius: 12px; border: 1px solid #333; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
  <p><em>Figure 4: Tariff & Energy Simulator — Interactive diurnal load curve, dynamic ₹/kWh utility rate slider, and cost optimization scenarios.</em></p>
</div>

<br />

### 5. Monthly Bill Planning Engine & Quota Allocation
Converts a target Rupee budget (e.g. ₹4,000/month) into maximum daily kilowatt-hour allowances, balances monitored CT circuits with manual appliances, and preserves essential loads:

<div align="center">
  <img src="assets/monthly_bill_planner_live.gif" alt="VOLTRA Monthly Bill Planner" width="95%" style="border-radius: 12px; border: 1px solid #333; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
  <p><em>Figure 5: Monthly Bill Planner — Target rupee budget allocator, essential load preservation quotas, and operational daily appliance schedules.</em></p>
</div>

<br />

### 6. Usage Patterns & Online Adaptive Anomaly Detection
5-minute IndexedDB bucket history, recurring habit windows, and online unsupervised adaptive anomaly detection with separate active vs. standby distributions:

<div align="center">
  <img src="assets/usage_patterns_adaptive.gif" alt="VOLTRA Usage Patterns & Adaptive ML" width="95%" style="border-radius: 12px; border: 1px solid #333; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
  <p><em>Figure 6: Usage Patterns — 7-day circuit activity habits, out-of-schedule alerts, and online adaptive statistical anomaly tracking.</em></p>
</div>

---

## 📸 Physical Hardware Prototype & Patent Notice

> **⚠️ PROPRIETARY & CONFIDENTIAL — PATENT PENDING**  
> *The physical IoT sub-panel prototype, sensory acquisition circuitry (ZMPT101B voltage transformer & ACS712 CT current sensors), zero-crossing solid-state relay drivers, and autonomous overcurrent protection mechanics shown below are protected under intellectual property and patent pending provisions. Internal technical schematics, firmware source, and component arrangements are withheld as proprietary trade secrets.*

<div align="center">
  <img src="assets/00_hardware_prototype_patent_disclaimer.png" alt="VOLTRA Physical Hardware Prototype" width="85%" style="border-radius: 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.4);" />
  <p><em>Figure 7: VOLTRA physical sub-panel prototype bench featuring branch load sockets, manual bypass switches, optical indicators, and internal sensor integration.</em></p>
</div>

### Why VOLTRA is Unprecedented in the Global Market
* **Massive Cost Disruption:** Commercial smart panels (such as SPAN or Schneider solutions) cost upwards of **₹50,000 to ₹2,00,000 ($2,500+)**. VOLTRA delivers full multi-channel telemetry and sub-8ms automated circuit control for up to **20 circuits/devices at an accessible hardware bill of materials under ₹5,000**.
* **Worldwide Local + Cloud Smart Control:** Operates completely offline over Web Serial and Web Bluetooth GATT, over local networks via its embedded HTTP LAN Gateway (`http://voltra.local`), or globally via Blynk Cloud.
* **Proprietary Adaptive Behavioral Model:** No other consumer device runs a local, online, time-decayed statistical model that continuously learns unique active/standby baselines per circuit without requiring expensive cloud GPUs or third-party cloud lock-in.

---

## 🖼️ High-Resolution Screen Gallery

Download the complete high-resolution document: 📄 **[VOLTRA_Live_Platform_Showcase.pdf](VOLTRA_Live_Platform_Showcase.pdf)**

<table width="100%">
<tr>
<td width="50%" valign="top">
  <h4>1. Home Energy Command Center</h4>
  <img src="assets/02_dashboard_overview.png" alt="Dashboard Overview" width="100%" />
  <p><em>Real-time single-phase 230V AC metrics, aggregate amperage, Breaker Guardian ARMED status, and quick-toggle branch switches.</em></p>
</td>
<td width="50%" valign="top">
  <h4>2. High-Speed Oscilloscope & Formulas</h4>
  <img src="assets/04_live_oscilloscope_stream.png" alt="Waveform Stream" width="100%" />
  <p><em>Multi-channel oscilloscope with real-time mathematical derivations ($P = V \cdot I \cdot PF$, $S = V \cdot I$, $Q = \sqrt{S^2 - P^2}$).</em></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <h4>3. Smart Breakers & Relay Matrix</h4>
  <img src="assets/05_smart_breakers_matrix.png" alt="Smart Breakers" width="100%" />
  <p><em>Dedicated sub-panel controls for Living Room HVAC, Kitchen, Lighting, EV Charger, and Utility with rated capacity limits.</em></p>
</td>
<td width="50%" valign="top">
  <h4>4. Indian Rupee Tariff & Diurnal Analytics</h4>
  <img src="assets/06_tariff_energy_analytics.png" alt="Tariff Analytics" width="100%" />
  <p><em>24-hour diurnal profile modeling, Time-of-Use (ToU) GERC tariff slab comparisons, and solar generation offset scenarios.</em></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <h4>5. Usage Patterns & Adaptive ML</h4>
  <img src="assets/07_usage_patterns.png" alt="Usage Patterns" width="100%" />
  <p><em>5-minute IndexedDB bucket analysis, recurring habit windows, and online unsupervised adaptive anomaly detection.</em></p>
</td>
<td width="50%" valign="top">
  <h4>6. Monthly Bill Planner & AI Schedule</h4>
  <img src="assets/08_monthly_bill_plan.png" alt="Monthly Bill Plan" width="100%" />
  <p><em>Rupee target budget converter, essential load retention rules, and Groq-powered daily operational appliance schedule.</em></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <h4>7. Power Draw Trajectory & Safety Suite</h4>
  <img src="assets/03_dashboard_charts.png" alt="Power Draw Trajectory" width="100%" />
  <p><em>Live historical power trajectory graph with test spike injection and safety trip audit logging.</em></p>
</td>
<td width="50%" valign="top">
  <h4>8. Hardware Calibration Field Guide</h4>
  <img src="assets/09_field_guide.png" alt="Field Guide" width="100%" />
  <p><em>Searchable walkthrough covering sensor noise calibration, mains safety boundaries, and AI setup.</em></p>
</td>
</tr>
<tr>
<td width="50%" valign="top">
  <h4>9. Device Connectivity & Groq AI Settings</h4>
  <img src="assets/10_device_settings.png" alt="Device Settings" width="100%" />
  <p><em>Task-based settings for USB, Local Wi-Fi, Web Bluetooth, Blynk Cloud, and masked Groq key verification.</em></p>
</td>
<td width="50%" valign="top">
  <h4>10. 11-Page Master Presentation PDF</h4>
  <a href="VOLTRA_Live_Platform_Showcase.pdf">
    <img src="assets/00_hardware_prototype_patent_disclaimer.png" alt="PDF Cover" width="100%" />
  </a>
  <p><em>Download the complete high-resolution 11-page exhibition document: <a href="VOLTRA_Live_Platform_Showcase.pdf">VOLTRA_Live_Platform_Showcase.pdf</a></em></p>
</td>
</tr>
</table>

---

## 🧠 Multi-Layer Intelligence & AI Architecture

VOLTRA enforces strict separation between deterministic safety logic and probabilistic AI:

```mermaid
flowchart TD
    subgraph L1 ["Tier 1: Deterministic Physical Safety"]
        Sensors["ZMPT101B (V) + ACS712 (I)"] --> RMS["50Hz True-RMS & Power Factor Integration"]
        RMS --> Guardian["Autonomous Overload Guardian (<8ms Relay Cut-Off)"]
    end

    subgraph L2 ["Tier 2: Online Adaptive Anomaly Detector"]
        RMS --> History["5-Minute IndexedDB Usage Buckets"]
        RMS --> Welford["Welford Time-Decayed Baseline (Mean & Variance)"]
        Welford --> States["Active vs. Standby Distributions per Circuit"]
        States --> Persistence["Persistence Gate (3 samples >= 5s)"]
    end

    subgraph L3 ["Tier 3: Heuristic Bill Planner & Habits"]
        History --> Habits["Recurring Start Windows (Spread <= 2h across >=5 days)"]
        History --> Budget["Rupee Target kWh Allocation (Essential Load Protection)"]
    end

    subgraph L4 ["Tier 4: Context-Grounded Generative AI"]
        States --> Prompt["Context Assembly (Zero-Hallucination Grounding)"]
        Habits --> Prompt
        Budget --> Prompt
        Prompt --> Groq["Groq Cloud (openai/gpt-oss-120b)"]
        Groq --> Assistant["Natural Language Energy Copilot & Actionable Schedule"]
    end

    Guardian -.->|"Physical Authority Only"| Relays["Solid-State Relays"]
```

### 1. Online Unsupervised Adaptive Anomaly Detector (`adaptiveAnomaly.ts`)
* **Online & Unsupervised:** Updates dynamically with incoming telemetry; requires zero pre-labeled training datasets.
* **Dual-State Baseline:** Maintains separate probability distributions for **Active-state power** ($\ge 25\text{ W}$) and **Standby-state power** to prevent low idle power from skewing active thresholds.
* **Welford Learning Rate with Time Decay:**
  $$\alpha = \begin{cases} 1/n, & n \le 40 \\ 0.025, & n > 40 \end{cases}$$
  *Adapts smoothly to seasonal routine changes without letting a single transient rewrite the baseline.*
* **Noise Floor & Persistence Gate:** Requires a deviation $d > \max(50\text{ W}, 0.30\mu, 4\sigma_{eff})$ sustained across **3 consecutive samples over $\ge 5$ seconds**, eliminating motor startup inrush false alarms.

### 2. Explainable Monthly Bill Planner (`billPlan.ts`)
Converts a target Rupee budget $B$ into an exact daily kWh ceiling:
$$E_{budget} = \max\left(0, \frac{B / (1 + t/100) - F}{r}\right), \quad E_{allowance/day} = \frac{E_{budget}}{D}$$
*(where $t = \text{tax } \%, F = \text{fixed charges}, r = \text{effective ₹/kWh tariff}, D = \text{billing cycle days})$*

* **Protects Essential Loads:** Retains minimum fractions for critical appliances (Refrigerator 95%, Lighting 75%, Fans 80%, AC 55%, Water Heater 60%) and proportionally scales discretionary loads.

### 3. Context-Grounded Groq AI Copilot (`usage_router.py`)
* Powered by **`openai/gpt-oss-120b`** (120B parameter MoE, ~5.1B active parameters, 131k token context) via Groq Cloud.
* **Zero Hallucination Guarantee:** Prompts inject real, structured telemetry JSON, verified circuit labels, and historical coverage.
* **Strict Safety Boundaries:** The model is strictly advisory; it has **no actuation permissions** and cannot trip or reset breakers.

---

## ⚡ Hardware Architecture & Pinout

Built on the dual-core **ESP32-WROOM-32 / ESP32-S3** microcontroller running FreeRTOS:

| Function | Hardware Sensor / Actuator | ESP32 GPIO | Operating Principle |
|---|---|:---:|---|
| **AC Mains Voltage** | ZMPT101B Transformer Module | **GPIO 35** (ADC1) | Calibrated True-RMS sinusoidal integration |
| **Branch Load 1 Current** | ACS712 Hall-Effect CT (20A/30A) | **GPIO 34** (ADC1) | No-load noise variance subtraction + RMS integration |
| **Branch Load 2 Current** | ACS712 Hall-Effect CT (20A/30A) | **GPIO 32** (ADC1) | Dynamic DC offset removal per 20ms AC cycle |
| **Relay 1 Control** | Zero-Crossing Solid-State Relay | **GPIO 26** (Output) | Active-Low sub-8ms trip actuation |
| **Relay 2 Control** | Zero-Crossing Solid-State Relay | **GPIO 27** (Output) | Active-Low sub-8ms trip actuation |
| **Status Display SDA** | 16x2 I2C Character LCD | **GPIO 21** | I2C Data bus for local offline metrics |
| **Status Display SCL** | 16x2 I2C Character LCD | **GPIO 22** | I2C Clock bus |

---

## 🌐 Connectivity & Protocol Matrix

VOLTRA is engineered for resilience, supporting **four interchangeable transport mechanisms**:

```
┌─────────────────┬──────────────────┬─────────────────┬─────────────────┐
│   Web Serial    │  Web Bluetooth   │ Local LAN HTTP  │   Blynk Cloud   │
│   (Desk/Lab)    │    (BLE GATT)    │  (mDNS/Router)  │   (Worldwide)   │
├─────────────────┼──────────────────┼─────────────────┼─────────────────┤
│ 115200 Baud     │ Direct pairing   │ /api/readings   │ V0: Load 1 (CT) │
│ Raw packet log  │ Wi-Fi config     │ voltra.local    │ V1: AC Voltage  │
│ Calibration     │ No internet req. │ Zero cloud req. │ V3/V4: Relays   │
└─────────────────┴──────────────────┴─────────────────┴─────────────────┘
```

---

## 🌐 Live Production Deployment

The entire VOLTRA MSME web dashboard and simulation environment is deployed and publicly accessible on Vercel:

<div align="center">
  <a href="https://voltra-msme.vercel.app" target="_blank">
    <img src="https://img.shields.io/badge/Open_Live_App-voltra--msme.vercel.app-000?style=for-the-badge&logo=vercel&logoColor=white" alt="Open Live App" />
  </a>
</div>

### Direct Live Navigation Links:
- ⚡ **Interactive Landing Page:** [https://voltra-msme.vercel.app/](https://voltra-msme.vercel.app/)
- 🎛️ **Home Energy Dashboard:** [https://voltra-msme.vercel.app/dashboard](https://voltra-msme.vercel.app/dashboard)
- 📈 **Live Waveform Stream (Oscilloscope):** [https://voltra-msme.vercel.app/stream](https://voltra-msme.vercel.app/stream)
- 🔌 **Smart Breakers & Relays:** [https://voltra-msme.vercel.app/breakers](https://voltra-msme.vercel.app/breakers)
- 💰 **Indian Rupee Tariff & Analytics:** [https://voltra-msme.vercel.app/analytics](https://voltra-msme.vercel.app/analytics)
- 🧠 **Usage Patterns & Adaptive Anomaly Model:** [https://voltra-msme.vercel.app/patterns](https://voltra-msme.vercel.app/patterns)
- 📅 **Monthly Bill Planner:** [https://voltra-msme.vercel.app/bill-plan](https://voltra-msme.vercel.app/bill-plan)
- 📖 **Field Guide & Calibration Manual:** [https://voltra-msme.vercel.app/guide](https://voltra-msme.vercel.app/guide)
- ⚙️ **Device & AI Settings:** [https://voltra-msme.vercel.app/settings](https://voltra-msme.vercel.app/settings)

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 22+** and **npm**
- **Python 3.11+**
- (Optional) **Java 17+** and Android SDK 34 for Android APK builds

### 1. Clone & Set Up Environment
```bash
git clone https://github.com/rashiyaom/VOLTRA-MSME.git
cd VOLTRA-MSME

# Python virtual environment
python3 -m venv .venv
source .venv/bin/activate
pip install -r src/requirements.txt

# Install frontend dependencies
npm --prefix src/frontend ci

# Configure backend environment
cp .env.example src/backend/.env
```

### Local account and seeded household

Set `AUTH_STORAGE=sqlite` in `src/backend/.env` to keep accounts on this computer without MongoDB. The database is `src/backend/.local/accounts.sqlite3` (ignored by Git); passwords are bcrypt hashes. `npm run dev` uses `.venv` automatically when available.

The local `rashiyaom@gmail.com` account has three example devices: refrigerator, bedroom AC, and LED lighting. The seed covers November 1–December 6, 2026, with five-minute simulated intervals, a December billing cycle and the user-provided Gujarat rate of ₹9/kWh. At 8.76 kWh/day, November's 30-day energy charge is ₹2,365.20 and December's 31-day estimate is ₹2,444.04. Fixed charges, duties and taxes are excluded until entered in **Bill plan → Edit plan**.

The account's seed definition lives in SQLite; browser usage history and plan edits are scoped to the signed-in account and retained locally. Example history stays separate from hardware data. The default ESP32/Blynk firmware exposes two CT channels (V0/V2), voltage V1 and relays V3/V4; lighting is a manual estimate in hardware mode. Existing browser Blynk credentials remain intact; **Settings → Devices → Blynk Cloud** supports saving replacement tokens and regional servers.

To seed another local installation, set `VOLTRA_SEED_PASSWORD` in the process environment and run `.venv/bin/python src/backend/seed_user.py`. The command preserves an existing account's password and seed. `VOLTRA_SEED_DATE=2026-12-07` reproduces these dates. Local data is not uploaded to the public deployment.

### 2. Start Full-Stack Development Servers
```bash
# Starts FastAPI (:8000) and Vite React (:3000) simultaneously
npm run dev
```

* **Web Application:** `http://localhost:3000`
* **Local LAN Network:** `http://<YOUR_LAN_IP>:3000`
* **FastAPI Backend:** `http://localhost:8000`
* **Interactive Swagger Docs:** `http://localhost:8000/docs`

---

## 🧪 Testing & Verification

```bash
# Run Vitest frontend test suite (34 unit tests across 6 suites)
npm --prefix src/frontend run test

# Run Python backend test suite (Groq endpoints & router validation)
.venv/bin/python3 -m unittest discover -s src/backend/tests -p 'test_*.py' -v

# Run production build
npm --prefix src/frontend run build
```

---

## 📱 Android Native App (Capacitor)

VOLTRA can be packaged into an Android APK with offline telemetry support:

```bash
cd src/frontend
npm run build
npx cap sync android

# Build debug APK
npm run android:apk

# Output APK location:
# src/frontend/android/app/build/outputs/apk/debug/app-debug.apk
```

---

## 👥 Research & Development Team

**Institution:**  
U & P U. Patel Department of Computer Engineering,  
CSPIT, CHARUSAT Campus, Charotar University of Science and Technology (CHARUSAT)  
*Institution's Innovation Council (Ministry of Education Initiative)*

* **Faculty Mentor:** Dr. Mihir Mehta
* **Project Lead:** Om Rashiya (`24CS084`)
* **Hardware & Firmware Engineering:** Dharmik Shingala (`25EC122`)
* **Software & Systems Architecture:** Mann Gadhiya (`25CS013`)
* **Sensory Telemetry & Calibration:** Kunjan Pansheriya (`25EC065`)

---

## 📜 License & Intellectual Property

```text
Copyright (c) 2026 VOLTRA Smart Energy Systems. All Rights Reserved.
Hardware architecture, sensor integration topologies, and solid-state protection
mechanics are proprietary and subject to Patent Pending protections.
Software components are provided under the MIT License.
```
