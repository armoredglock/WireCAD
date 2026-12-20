<div align="center">
  <img src="build/icon.png" alt="WireCAD Logo" width="84" height="84" />
  <h1>WireCAD</h1>
  <p>
    <strong>Schematic Capture · Multi-MCU Simulation · Drone &amp; Robotics · Dual-Layer PCB Studio</strong><br/>
    100% free, ultra-lightweight (~1.8 MB installer, zero bundled Chromium) offline desktop EDA &amp; circuit simulator powered by a native <strong>Rust (Tauri v2)</strong> backend + hardware-accelerated Canvas engine — built by <a href="https://github.com/armoredglock">Sagnik Datta</a>.
  </p>
  <p>
    <a href="https://github.com/armoredglock/WireCAD/releases/latest"><img src="https://img.shields.io/github/v/release/armoredglock/WireCAD?label=Release&color=007acc" alt="Latest Release" /></a>
    <img src="https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-23262c" alt="Platforms" />
    <img src="https://img.shields.io/badge/Shell-Rust%20(Tauri%20v2)%20~1.8MB-c2410c" alt="Rust Tauri v2" />
    <img src="https://img.shields.io/badge/Cost-100%25%20Free%20%26%20Offline-16a34a" alt="Free & Offline" />
  </p>
</div>

<p align="center">
  <img src="docs/wirecad-workspace.png" alt="WireCAD — Schematic & Simulation Workspace (Dark Mode)" width="100%" />
</p>

<details>
  <summary><strong>Preview: Start Screen &amp; Board Configurator (Dark Mode)</strong></summary>
  <br/>
  <img src="docs/wirecad-ui.png" alt="WireCAD — Home & Board Configurator (Dark Mode)" width="100%" />
</details>

---

## What Makes WireCAD Different

Most hardware workflows split you across three tools — a browser simulator for Arduino code, a schematic editor, and a PCB layout tool — or gate features behind subscriptions. **WireCAD** runs the entire workbench natively and offline:

### Schematic & Drafting
- **Drop-In Tinkercad Compatibility** — Paste `setup()` / `loop()` sketches using `LED_BUILTIN`, `digitalWrite()`, `analogWrite()`, `tone()`, `INPUT_PULLUP`, `#define`, and `A0`–`A5` across Arduino, ESP32, Pico, STM32, and ATtiny85 without rewriting pin mappings.
- **Realistic Hardware Rendering** — Shaded 3D-cylindrical resistors, metallic leads, gold annular mounting holes, female header socket arrays, Pin-1 IC notches, and authentic silkscreens across 30+ MCU/flight boards and 115+ parts.
- **IEEE Schematic Sheet & Realistic View** — Toggle between realistic board artwork and a classic IEEE title-block schematic sheet.
- **Named Net Labels (Wireless Bus Tags)** — Drop matching `Net Label` tags (`SDA`, `SCL`, `TX1`, `5V_BUS`) anywhere on the canvas to connect distant pins electrically without crossing wires.
- **Breadboard Auto-Layout** — Automatically place passives, LEDs, switches, and timers cleanly on top of `830`, `400`, or `170`-point breadboards.
- **Precision Controls** — `15°` rotation (`R`), horizontal mirror (`M`), one-click **Auto-Color Wires**, and **Code ↔ Schematic Pin Sync** (placing the cursor on a pin in code highlights that pin on the board).

### Simulation, Debugging & Safety
- **Multi-MCU & Multi-Language** — Wire multiple boards together (e.g. dual ESP32s or Uno + Nano) with separate `.ino`, `.py` (MicroPython), `.c`, or `.cpp` files per board, powered by Modified Nodal Analysis + `avr8js`.
- **Step Debugger, Live Serial Plotter & CSV Export** — Pause and step through `loop()` one instruction at a time, switch the Serial Monitor between **Log** and **Plotter** for live multi-channel `Serial.println()` curves, and export telemetry directly to `.csv`.
- **Instruments, Netlist Inspector & Protocol Decoder** — **Bench Multimeter** (`V` / `mA` / `Ω`), **Circuit Netlist Inspector** (live net voltages + `RefDes.Pin` connectivity), floating non-overlapping node voltage callouts, **Current & Power Heatmap**, **Logic Analyzer** with **UART / I2C / SPI** frame decoding, and **WebSerial USB Bridge** for physical hardware.
- **Circuit Safety Doctor & Overload Physics** — Flags **5V ↔ 3.3V logic mismatches**, **power-to-GND shorts**, **missing LED resistors**, **unconnected grounds**, and **MCU GPIO over-current** (`>20 mA` AVR / `>12 mA` 3.3V), plus `0.25W` resistor & bulb blast animations.

### Drone & Flight Kit
- Build and simulate complete quadcopter power & propulsion stacks with the **F405 Drone Flight Controller**, **4-in-1 PDB (`5V`/`12V` BEC)**, **3S LiPo (`11.1V`)**, **30A BLDC ESC**, **2300KV Brushless Motor** (animated propeller + RPM), **ELRS/SBUS RC Receiver**, and **5.8GHz FPV VTX**, complete with a live **Drone Flight Telemetry HUD** (motor RPM bars, pack draw, estimated flight time, throttle).

### PCB, 3D View & Pro Exports
- **Project Hub & Workspace Studio** — Configure target board, firmware language (`.ino` / `.py` / `.c`), PCB dimensions, copper stackup (`1-Layer` / `2-Layer`), and schematic grid (`2.54 mm` / `1.27 mm`) from the Start Screen, then work in a clean docked CAD workspace with dark & light themes.
- **Live-Mirrored Dual-Layer PCB & 3D View** — Schematic placements mirror directly into `.pcb` (`F.Cu` / `B.Cu`) with ratsnest, auto-routing, DRC, and an interactive **3D Isometric PCB View** with animated current flow.
- **Exports** — **Gerber RS-274X + Excellon**, strict **Black & White Engineering PDF** (Realistic Schematic, **IEEE/ANSI Standard Schematic**, PCB Layout, and Firmware Source Listings), **Vector SVG (`.svg`)**, **SPICE (`.cir`)**, **KiCad (`.kicad_sch`)**, and **BOM (`.csv`)**.

---

## Supported Boards (36+)

- **Arduino:** Uno R3, Uno R4 Minima & WiFi (Global & Made in India), GIGA R1 WiFi (`STM32H747`), Nano, Nano Every, Nano ESP32, Mega 2560, Leonardo, Pro Mini, Due, MKR WiFi 1010
- **Espressif & Wireless:** ESP32 DevKit v1, ESP32-S3, ESP32-C3, ESP32-C6 (`Wi-Fi 6 / Zigbee`), ESP32-CAM, ESP8266 NodeMCU, Seeed XIAO ESP32-C3, Nordic nRF52840 (`BLE 5.3`)
- **Raspberry Pi, ARM & Flight:** Raspberry Pi Pico / Pico W / 4 / 5 / Zero 2 W, Teensy 4.1, STM32 Blue Pill / Black Pill / Nucleo-64 / `STM32H743` Core (`480 MHz`), `F405` &amp; `H743` Drone Flight Controllers, BBC micro:bit, ATtiny85

---

## Install

Download the installer for your OS from **[GitHub Releases](https://github.com/armoredglock/WireCAD/releases/latest)** — no Node.js or terminal setup required.

| Platform | Package | Notes |
| --- | --- | --- |
| **Windows (x64)** | `WireCAD-<version>-win-x64-Setup.exe` | Run the installer (or extract `WireCAD-<version>-win-x64-Setup.zip` for portable use). |
| **macOS (Intel / Apple Silicon)** | `WireCAD-<version>-mac-x64.dmg` / `WireCAD-<version>-mac-arm64.dmg` | Drag **WireCAD** into **Applications**. On first launch, right-click → **Open** if Gatekeeper prompts for an unsigned build. |
| **Linux (x64)** | `WireCAD-<version>-linux-x64.AppImage` / `.deb` | `chmod +x *.AppImage && ./WireCAD-*.AppImage`, or `sudo dpkg -i WireCAD-*.deb`. |

WireCAD checks `armoredglock/WireCAD` on startup (and via **Settings → GitHub Updates**) and installs updates in-place automatically.

---

## Keyboard Shortcuts

| Action | Shortcut |
| --- | --- |
| Command Palette | `Ctrl+Shift+P` |
| Start / Pause Simulation | `F5` |
| Select / Exit Wire Mode | `V` / `Esc` |
| Wire / Route Tool | `W` |
| Lasso Select | `L` |
| Voltage Probe | `P` |
| Rotate 15° / Mirror Horizontal | `R` / `M` |
| Switch Open Tabs | `Ctrl+Tab` / `Ctrl+Shift+Tab` |
| Duplicate / Delete | `Ctrl+D` / `Del` |
| Undo / Redo | `Ctrl+Z` / `Ctrl+Y` |
| Save Project | `Ctrl+S` |

---

## Build from Source

```bash
npm install
npm test
npm run tauri dev      # Run lightweight Rust/Tauri app in development
npm run package:tauri  # Build native Rust binary (~4 MB)
```
