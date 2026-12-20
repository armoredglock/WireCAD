import React, { useEffect, useState } from 'react';
import {
  FolderOpen,
  Info,
  Moon,
  PlusCircle,
  Settings,
  Sun,
  Cpu,
  Layers,
  Sparkles,
  Keyboard,
  LayoutGrid,
  CheckCircle2,
  X,
} from 'lucide-react';
import { createStarterForBoard } from '../library/templates';
import { COMPONENT_LIBRARY } from '../library/components';
import { ComponentPreview } from './ComponentPreview';
import { ThemedSelect } from './ThemedSelect';
import type { CircuitProject, ComponentKind } from '../types/eda';
import {
  getDefaultProjectsDir,
  getRecentProjects,
  openProjectFolder,
  pickDirectory,
  removeRecentProject,
  type RecentProjectEntry,
} from '../services/projectStorage';

export type BoardTemplateKey =
  | 'arduino_uno'
  | 'arduino_uno_r4_minima'
  | 'arduino_uno_r4_wifi'
  | 'arduino_uno_r4_minima_in'
  | 'arduino_uno_r4_wifi_in'
  | 'arduino_nano'
  | 'arduino_nano_every'
  | 'arduino_mega'
  | 'arduino_leonardo'
  | 'arduino_pro_mini'
  | 'arduino_due'
  | 'arduino_nano_esp32'
  | 'arduino_mkr_wifi1010'
  | 'esp32_devkit'
  | 'esp32_s3'
  | 'esp32_c3'
  | 'seeed_xiao_esp32c3'
  | 'esp32_cam'
  | 'esp8266_nodemcu'
  | 'rpi_pico'
  | 'rpi_pico_w'
  | 'rpi_4'
  | 'rpi_5'
  | 'rpi_zero_2w'
  | 'teensy_41'
  | 'stm32_bluepill'
  | 'stm32_blackpill'
  | 'stm32_nucleo'
  | 'flight_controller_f4'
  | 'bbc_microbit'
  | 'attiny85'
  | 'blank';

interface BoardOption {
  key: BoardTemplateKey;
  name: string;
  mcu: string;
  voltage: string;
  defaultProjectName: string;
}

const BOARD_OPTIONS: BoardOption[] = [
  { key: 'arduino_uno', name: 'Arduino Uno R3', mcu: 'ATmega328P · 16 MHz', voltage: '5V', defaultProjectName: 'Arduino_Uno_v1' },
  { key: 'arduino_uno_r4_minima', name: 'Arduino UNO R4 Minima (Global)', mcu: 'RA4M1 Cortex-M4 · 48 MHz · USB-C', voltage: '5V', defaultProjectName: 'UNO_R4_Minima_v1' },
  { key: 'arduino_uno_r4_wifi', name: 'Arduino UNO R4 WiFi (Global)', mcu: 'RA4M1 + ESP32-S3 + 12x8 Matrix', voltage: '5V', defaultProjectName: 'UNO_R4_WiFi_v1' },
  { key: 'arduino_uno_r4_minima_in', name: 'Arduino UNO R4 Minima (Made in India)', mcu: 'RA4M1 Cortex-M4 · Made in India', voltage: '5V', defaultProjectName: 'UNO_R4_Minima_IN_v1' },
  { key: 'arduino_uno_r4_wifi_in', name: 'Arduino UNO R4 WiFi (Made in India)', mcu: 'RA4M1 + ESP32-S3 · Made in India', voltage: '5V', defaultProjectName: 'UNO_R4_WiFi_IN_v1' },
  { key: 'arduino_nano', name: 'Arduino Nano', mcu: 'ATmega328P · DIP-30', voltage: '5V', defaultProjectName: 'Arduino_Nano_v1' },
  { key: 'arduino_nano_every', name: 'Arduino Nano Every', mcu: 'ATmega4809 · 20 MHz', voltage: '5V', defaultProjectName: 'Nano_Every_v1' },
  { key: 'arduino_mega', name: 'Arduino Mega 2560', mcu: 'ATmega2560 · 16 MHz', voltage: '5V', defaultProjectName: 'Arduino_Mega_v1' },
  { key: 'arduino_leonardo', name: 'Arduino Leonardo', mcu: 'ATmega32U4 · USB', voltage: '5V', defaultProjectName: 'Leonardo_v1' },
  { key: 'arduino_pro_mini', name: 'Arduino Pro Mini', mcu: 'ATmega328P · Compact', voltage: '5V', defaultProjectName: 'Pro_Mini_v1' },
  { key: 'arduino_due', name: 'Arduino Due', mcu: 'AT91SAM3X8E Cortex-M3 · 84 MHz', voltage: '3.3V', defaultProjectName: 'Arduino_Due_v1' },
  { key: 'arduino_nano_esp32', name: 'Arduino Nano ESP32', mcu: 'ESP32-S3 · USB-C · WiFi/BLE', voltage: '3.3V', defaultProjectName: 'Nano_ESP32_v1' },
  { key: 'arduino_mkr_wifi1010', name: 'Arduino MKR WiFi 1010', mcu: 'SAMD21 + u-blox NINA · LiPo', voltage: '3.3V', defaultProjectName: 'MKR_WiFi_v1' },
  { key: 'esp32_devkit', name: 'ESP32 DevKit v1', mcu: 'ESP32-WROOM · 240 MHz', voltage: '3.3V', defaultProjectName: 'ESP32_Node_v1' },
  { key: 'esp32_s3', name: 'ESP32-S3 DevKitC', mcu: 'Dual-Core · Dual USB-C', voltage: '3.3V', defaultProjectName: 'ESP32_S3_v1' },
  { key: 'esp32_c3', name: 'ESP32-C3 SuperMini', mcu: 'RISC-V · 160 MHz', voltage: '3.3V', defaultProjectName: 'ESP32_C3_v1' },
  { key: 'seeed_xiao_esp32c3', name: 'Seeed XIAO ESP32-C3', mcu: 'Thumb-Sized RISC-V · WiFi/BLE', voltage: '3.3V', defaultProjectName: 'XIAO_C3_v1' },
  { key: 'esp32_cam', name: 'ESP32-CAM (OV2640)', mcu: 'ESP32 + Camera + SD', voltage: '3.3V', defaultProjectName: 'ESP32_CAM_v1' },
  { key: 'esp8266_nodemcu', name: 'ESP8266 NodeMCU', mcu: 'ESP-12E · 80 MHz', voltage: '3.3V', defaultProjectName: 'ESP8266_WiFi_v1' },
  { key: 'rpi_pico', name: 'Raspberry Pi Pico', mcu: 'RP2040 · 133 MHz', voltage: '3.3V', defaultProjectName: 'Pico_RP2040_v1' },
  { key: 'rpi_pico_w', name: 'Raspberry Pi Pico W', mcu: 'RP2040 + CYW43439 WiFi', voltage: '3.3V', defaultProjectName: 'Pico_W_v1' },
  { key: 'rpi_4', name: 'Raspberry Pi 4 Model B', mcu: 'BCM2711 Quad-Core · 40-Pin', voltage: '3.3V', defaultProjectName: 'RPi4_Project_v1' },
  { key: 'rpi_5', name: 'Raspberry Pi 5', mcu: 'BCM2712 + RP1 · PCIe', voltage: '3.3V', defaultProjectName: 'RPi5_Project_v1' },
  { key: 'rpi_zero_2w', name: 'Raspberry Pi Zero 2 W', mcu: 'RP3A0 Quad-Core · WiFi/BLE', voltage: '3.3V', defaultProjectName: 'RPi_Zero2W_v1' },
  { key: 'teensy_41', name: 'Teensy 4.1', mcu: 'Cortex-M7 · 600 MHz', voltage: '3.3V', defaultProjectName: 'Teensy41_v1' },
  { key: 'stm32_bluepill', name: 'STM32F103 Blue Pill', mcu: 'Cortex-M3 · 72 MHz', voltage: '3.3V', defaultProjectName: 'STM32_BluePill_v1' },
  { key: 'stm32_blackpill', name: 'STM32F411 Black Pill', mcu: 'Cortex-M4 · USB-C', voltage: '3.3V', defaultProjectName: 'STM32_BlackPill_v1' },
  { key: 'stm32_nucleo', name: 'STM32 Nucleo-64', mcu: 'STM32F4xx + ST-LINK · Arduino Headers', voltage: '3.3V', defaultProjectName: 'STM32_Nucleo64_v1' },
  { key: 'flight_controller_f4', name: 'F405 Drone Flight Controller', mcu: 'STM32F405 · 168 MHz · 30.5×30.5', voltage: '3.3V', defaultProjectName: 'Drone_FC_v1' },
  { key: 'bbc_microbit', name: 'BBC micro:bit v2', mcu: 'nRF52833 · 5x5 LED Matrix', voltage: '3.3V', defaultProjectName: 'MicroBit_v1' },
  { key: 'attiny85', name: 'ATtiny85', mcu: '8-Pin AVR · 8 MHz', voltage: '5V', defaultProjectName: 'ATtiny85_Mini_v1' },
  { key: 'blank', name: 'No Board (Blank Workspace)', mcu: 'Add boards later via +', voltage: 'Custom', defaultProjectName: 'Custom_Board_v1' },
];

interface StartPageProps {
  onOpenProject: (proj: CircuitProject, folderPath: string, boardLabel: string) => void;
  theme?: 'light' | 'dark';
  onToggleTheme?: () => void;
  onOpenSettings?: () => void;
  onOpenAbout?: () => void;
  availableUpdateVersion?: string;
  updateProgress?: { percent: number; status: string } | null;
  onRestartToUpdate?: () => void;
}

export const StartPage: React.FC<StartPageProps> = ({
  onOpenProject,
  theme = 'light',
  onToggleTheme,
  onOpenSettings,
  onOpenAbout,
  availableUpdateVersion,
  updateProgress,
  onRestartToUpdate,
}) => {
  const [selectedBoard, setSelectedBoard] = useState<BoardTemplateKey>('arduino_uno');
  const [projectName, setProjectName] = useState('Arduino_Uno_v1');
  const [baseDir, setBaseDir] = useState('D:\\circuitCAD\\Projects');
  const [recent, setRecent] = useState<RecentProjectEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [homeTab, setHomeTab] = useState<'home' | 'boards' | 'templates' | 'shortcuts'>('home');
  const [boardFilter, setBoardFilter] = useState<string>('');
  const [firmwareLang, setFirmwareLang] = useState<'ino' | 'py' | 'c'>('ino');
  const [pcbPreset, setPcbPreset] = useState<'100x85' | '150x120' | '200x150'>('100x85');

  useEffect(() => {
    getDefaultProjectsDir().then(setBaseDir).catch(() => {});
    getRecentProjects().then(setRecent).catch(() => {});
  }, []);

  const handleBrowseDir = async () => {
    const dir = await pickDirectory();
    if (dir) setBaseDir(dir);
  };

  const handleCreate = () => {
    const trimmed = projectName.trim();
    if (!trimmed) {
      setError('Enter a project name.');
      return;
    }
    setError(null);
    const proj = createStarterForBoard(selectedBoard, trimmed);
    const [wMm, hMm] = pcbPreset === '200x150' ? [200, 150] : pcbPreset === '150x120' ? [150, 120] : [100, 85];
    proj.pcb.board = { widthMm: wMm, heightMm: hMm };
    if (firmwareLang === 'py' && proj.firmwareFiles && proj.firmwareFiles.length > 0) {
      proj.firmwareFiles = proj.firmwareFiles.map((f, i) =>
        i === 0
          ? {
              ...f,
              name: 'main.py',
              language: 'python',
              code:
                'from machine import Pin\nimport time\n\nled = Pin(25, Pin.OUT)\nwhile True:\n    led.toggle()\n    time.sleep(0.5)\n',
            }
          : f
      );
    } else if (firmwareLang === 'c' && proj.firmwareFiles && proj.firmwareFiles.length > 0) {
      proj.firmwareFiles = proj.firmwareFiles.map((f, i) =>
        i === 0 ? { ...f, name: 'main.c', language: 'c' } : f
      );
    }
    const boardOpt = BOARD_OPTIONS.find((b) => b.key === selectedBoard)!;
    onOpenProject(proj, '', boardOpt.name);
  };

  const handleOpenFolderDialog = async () => {
    setError(null);
    try {
      const opened = await openProjectFolder();
      if (opened) {
        onOpenProject(opened.project, opened.folderPath, opened.boardLabel);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open project folder.');
    }
  };

  const handleOpenRecent = async (entry: RecentProjectEntry) => {
    setError(null);
    try {
      const opened = await openProjectFolder(entry.folderPath);
      if (opened) {
        onOpenProject(opened.project, opened.folderPath, opened.boardLabel);
      } else {
        setError(`Project not found at ${entry.folderPath}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open recent project.');
    }
  };

  const handleRemoveRecent = async (e: React.MouseEvent, folderPath: string) => {
    e.stopPropagation();
    const next = await removeRecentProject(folderPath);
    setRecent(next);
  };

  const selectedOpt = BOARD_OPTIONS.find((opt) => opt.key === selectedBoard);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        background: 'var(--bg-dock)',
        color: 'var(--text)',
        overflow: 'hidden',
      }}
    >
      {/* Top Studio Header Bar */}
      <header
        style={{
          height: 40,
          background: 'var(--bg-header)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          padding: '0 14px',
          gap: 16,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <img
            src="./icon.png"
            alt="VolCAD"
            style={{ width: 22, height: 22, borderRadius: 'var(--ui-radius, 2px)' }}
          />
          <span style={{ fontSize: 'calc(13.5px * var(--ui-font-scale, 1))', fontWeight: 700, color: 'var(--text-bright)', letterSpacing: '-0.01em' }}>
            VolCAD
          </span>
          <span style={{ fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
            v2.0.2
          </span>
        </div>

        <nav style={{ display: 'flex', alignItems: 'stretch', height: '100%', gap: 2, marginLeft: 8 }}>
          {(
            [
              { id: 'home', label: 'Workspace', icon: <Cpu size={13} /> },
              { id: 'boards', label: `Boards (${BOARD_OPTIONS.length})`, icon: <LayoutGrid size={13} /> },
              { id: 'templates', label: 'Templates', icon: <Sparkles size={13} /> },
              { id: 'shortcuts', label: 'Shortcuts', icon: <Keyboard size={13} /> },
            ] as const
          ).map((item) => {
            const active = homeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setHomeTab(item.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '0 11px',
                  background: 'transparent',
                  border: 'none',
                  borderBottom: active ? '2px solid var(--accent)' : '2px solid transparent',
                  color: active ? 'var(--text-bright)' : 'var(--text-dim)',
                  fontWeight: active ? 600 : 500,
                  fontSize: 'calc(12px * var(--ui-font-scale, 1))',
                  cursor: 'pointer',
                  fontFamily: 'var(--sans)',
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
          {availableUpdateVersion && onRestartToUpdate && (
            <button
              className="cad-btn-primary"
              onClick={onRestartToUpdate}
              disabled={Boolean(updateProgress)}
              style={{ height: 24, padding: '0 10px', fontSize: 'calc(11.5px * var(--ui-font-scale, 1))' }}
            >
              {updateProgress ? `Updating ${updateProgress.percent}%` : `Update v${availableUpdateVersion}`}
            </button>
          )}
          <button
            className="cad-btn-secondary"
            style={{ height: 24, padding: '0 9px', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            onClick={handleOpenFolderDialog}
          >
            <FolderOpen size={12} /> Open Folder...
          </button>
          {onOpenSettings && (
            <button className="cad-tbtn" onClick={onOpenSettings} title="Preferences & Settings">
              <Settings size={13} /> Settings
            </button>
          )}
          {onToggleTheme && (
            <button className="cad-tbtn" onClick={onToggleTheme} title="Toggle Theme">
              {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
            </button>
          )}
          {onOpenAbout && (
            <button className="cad-tbtn" onClick={onOpenAbout} title="About VolCAD">
              <Info size={13} /> About
            </button>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      {homeTab === 'boards' ? (
        <main style={{ flex: 1, padding: '18px 24px', overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 'calc(15px * var(--ui-font-scale, 1))', color: 'var(--text-bright)' }}>Supported Board Catalog</h2>
              <div style={{ fontSize: 'calc(11.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', marginTop: 2 }}>
                Select any target board to configure a new project.
              </div>
            </div>
            <input
              className="cad-input"
              style={{ width: 240 }}
              placeholder="Filter boards (e.g. R4, ESP32, F405)..."
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value)}
            />
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
              gap: 10,
            }}
          >
            {BOARD_OPTIONS.filter(
              (b) =>
                !boardFilter.trim() ||
                b.name.toLowerCase().includes(boardFilter.toLowerCase()) ||
                b.mcu.toLowerCase().includes(boardFilter.toLowerCase())
            ).map((opt) => {
              const isSel = selectedBoard === opt.key;
              return (
                <button
                  key={opt.key}
                  onClick={() => {
                    setSelectedBoard(opt.key);
                    setProjectName(opt.defaultProjectName);
                    setHomeTab('home');
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 'var(--ui-radius, 2px)',
                    background: isSel ? 'var(--bg-active)' : 'var(--bg-header)',
                    border: isSel ? '1px solid var(--accent)' : '1px solid var(--border)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                    color: 'var(--text)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span style={{ fontWeight: 600, fontSize: 'calc(12px * var(--ui-font-scale, 1))', color: 'var(--text-bright)' }}>{opt.name}</span>
                    <span style={{ fontSize: 'calc(10px * var(--ui-font-scale, 1))', fontFamily: 'var(--mono)', color: 'var(--accent)', fontWeight: 600 }}>
                      {opt.voltage}
                    </span>
                  </div>
                  <div style={{ fontSize: 'calc(11px * var(--ui-font-scale, 1))', color: 'var(--text-dim)' }}>{opt.mcu}</div>
                  {isSel && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--accent)', fontWeight: 600 }}>
                      <CheckCircle2 size={11} /> Active Target
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </main>
      ) : homeTab === 'templates' ? (
        <main style={{ flex: 1, padding: '18px 24px', overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 'calc(15px * var(--ui-font-scale, 1))', color: 'var(--text-bright)' }}>Starter Templates</h2>
            <div style={{ fontSize: 'calc(11.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', marginTop: 2 }}>
              Pre-wired circuits with matching firmware ready to simulate.
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
            {[
              { key: 'arduino_uno' as BoardTemplateKey, title: 'Arduino Uno R3 · Blink & Button', desc: 'ATmega328P with LED, 220Ω resistor, tactile push button, and sketch.ino.' },
              { key: 'arduino_uno_r4_wifi' as BoardTemplateKey, title: 'Arduino UNO R4 WiFi · 12×8 Matrix', desc: 'Renesas RA4M1 + ESP32-S3 WiFi board with USB-C and Qwiic connector.' },
              { key: 'esp32_devkit' as BoardTemplateKey, title: 'ESP32 DevKit v1 · 3.3V IoT Node', desc: 'Dual-core 240 MHz WiFi/BLE module ready for sensors and actuators.' },
              { key: 'rpi_pico_w' as BoardTemplateKey, title: 'Raspberry Pi Pico W · MicroPython', desc: 'RP2040 + CYW43439 wireless board with MicroPython firmware support.' },
              { key: 'stm32_bluepill' as BoardTemplateKey, title: 'STM32F103 Blue Pill · ARM Cortex-M3', desc: '72 MHz STM32 starter layout for high-speed GPIO and PWM.' },
              { key: 'blank' as BoardTemplateKey, title: 'Blank Schematic & PCB', desc: 'Empty 100×85 mm sheet for custom analog/digital circuits or drone wiring.' },
            ].map((tpl) => {
              const opt = BOARD_OPTIONS.find((b) => b.key === tpl.key);
              return (
                <div
                  key={tpl.key}
                  className="adobe-home-section"
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 'calc(12.5px * var(--ui-font-scale, 1))', color: 'var(--text-bright)', marginBottom: 4 }}>
                      {tpl.title}
                    </div>
                    <div style={{ fontSize: 'calc(11.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', lineHeight: 1.45 }}>{tpl.desc}</div>
                  </div>
                  <button
                    className="cad-btn-primary"
                    style={{ alignSelf: 'flex-start' }}
                    onClick={() => {
                      setSelectedBoard(tpl.key);
                      if (opt) setProjectName(opt.defaultProjectName);
                      setHomeTab('home');
                    }}
                  >
                    Use Template
                  </button>
                </div>
              );
            })}
          </div>
        </main>
      ) : homeTab === 'shortcuts' ? (
        <main style={{ flex: 1, padding: '18px 24px', overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 'calc(15px * var(--ui-font-scale, 1))', color: 'var(--text-bright)' }}>Keyboard Shortcuts</h2>
            <div style={{ fontSize: 'calc(11.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', marginTop: 2 }}>
              Essential controls for schematic capture, wiring, and PCB layout.
            </div>
          </div>
          <div className="adobe-home-section" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 8 }}>
            {[
              ['Ctrl + Shift + P', 'Open Command Palette'],
              ['F5', 'Start / Pause Simulation'],
              ['R', 'Rotate selected component 15° CW'],
              ['M', 'Mirror component horizontally'],
              ['W', 'Wire tool (Schematic) / Route (PCB)'],
              ['L', 'Lasso multi-select'],
              ['P', 'Voltage & logic probe tool'],
              ['V / Esc', 'Select mode & exit wire tool'],
              ['Ctrl + Z / Y', 'Undo / Redo'],
              ['Ctrl + D / Del', 'Duplicate / Delete selection'],
              ['Ctrl + Tab', 'Cycle open design tabs'],
              ['Ctrl + S', 'Save project'],
            ].map(([key, desc]) => (
              <div
                key={key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  padding: '6px 9px',
                  borderRadius: 'var(--ui-radius, 2px)',
                  background: 'var(--bg-dock)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 'calc(11.5px * var(--ui-font-scale, 1))',
                }}
              >
                <span style={{ color: 'var(--text)' }}>{desc}</span>
                <kbd
                  style={{
                    padding: '1px 6px',
                    borderRadius: 'var(--ui-radius, 2px)',
                    background: 'var(--bg-header)',
                    border: '1px solid var(--border)',
                    fontFamily: 'var(--mono)',
                    fontSize: 'calc(10.5px * var(--ui-font-scale, 1))',
                    color: 'var(--text-bright)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </main>
      ) : (
        <main
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '430px 1fr',
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          {/* Left Flush Configurator */}
          <aside
            style={{
              background: 'var(--bg-header)',
              borderRight: '1px solid var(--border)',
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 'calc(11px * var(--ui-font-scale, 1))', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-dim)' }}>
                New Project Configuration
              </span>
              {selectedOpt && (
                <span style={{ fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', fontFamily: 'var(--mono)', color: 'var(--accent)', fontWeight: 600 }}>
                  {selectedOpt.voltage}
                </span>
              )}
            </div>

            {error && <div className="start-error">{error}</div>}

            <div
              style={{
                height: 184,
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--ui-radius, 2px)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 8,
                overflow: 'hidden',
              }}
            >
              {selectedBoard !== 'blank' && COMPONENT_LIBRARY[selectedBoard as ComponentKind] ? (
                <>
                  <ComponentPreview
                    kind={selectedBoard as ComponentKind}
                    width={370}
                    height={144}
                    showPins
                  />
                  <div style={{ fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
                    {COMPONENT_LIBRARY[selectedBoard as ComponentKind].pins.length} Pins ·{' '}
                    {COMPONENT_LIBRARY[selectedBoard as ComponentKind].footprint.widthMm}×
                    {COMPONENT_LIBRARY[selectedBoard as ComponentKind].footprint.heightMm} mm
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-dim)', fontSize: 'calc(12px * var(--ui-font-scale, 1))' }}>
                  <Layers size={24} style={{ opacity: 0.45, marginBottom: 4 }} />
                  <div>Blank Schematic &amp; PCB Canvas</div>
                </div>
              )}
            </div>

            <div className="adobe-field">
              <label>Target Board</label>
              <ThemedSelect
                value={selectedBoard}
                style={{ width: '100%', height: 28 }}
                onChange={(val) => {
                  const k = val as BoardTemplateKey;
                  setSelectedBoard(k);
                  const found = BOARD_OPTIONS.find((b) => b.key === k);
                  if (found) setProjectName(found.defaultProjectName);
                }}
                options={BOARD_OPTIONS.map((opt) => ({
                  value: opt.key,
                  label: opt.name,
                  hint: opt.voltage,
                }))}
              />
            </div>

            <div className="adobe-field">
              <label>Project Name</label>
              <input
                type="text"
                className="cad-input"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
              />
            </div>

            <div className="adobe-field">
              <label>Location</label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="cad-input"
                  style={{ flex: 1 }}
                  value={baseDir}
                  onChange={(e) => setBaseDir(e.target.value)}
                />
                <button className="cad-btn-secondary" onClick={handleBrowseDir}>
                  Browse...
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div className="adobe-field">
                <label>Firmware Language</label>
                <ThemedSelect
                  value={firmwareLang}
                  style={{ width: '100%', height: 28 }}
                  onChange={(val) => setFirmwareLang(val as 'ino' | 'py' | 'c')}
                  options={[
                    { value: 'ino', label: 'Arduino (.ino)' },
                    { value: 'py', label: 'MicroPython (.py)' },
                    { value: 'c', label: 'Bare-Metal C (.c)' },
                  ]}
                />
              </div>
              <div className="adobe-field">
                <label>PCB Dimensions</label>
                <ThemedSelect
                  value={pcbPreset}
                  style={{ width: '100%', height: 28 }}
                  onChange={(val) => setPcbPreset(val as '100x85' | '150x120' | '200x150')}
                  options={[
                    { value: '100x85', label: '100 × 85 mm' },
                    { value: '150x120', label: '150 × 120 mm' },
                    { value: '200x150', label: '200 × 150 mm' },
                  ]}
                />
              </div>
            </div>

            {selectedOpt && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: 6,
                  fontSize: 'calc(10.5px * var(--ui-font-scale, 1))',
                  color: 'var(--text-dim)',
                  background: 'var(--bg-dock)',
                  padding: '8px 10px',
                  borderRadius: 'var(--ui-radius, 2px)',
                  border: '1px solid var(--border-subtle)',
                  fontFamily: 'var(--mono)',
                }}
              >
                <div><span style={{ color: 'var(--text-dim)' }}>MCU:</span> <strong style={{ color: 'var(--text-bright)' }}>{selectedOpt.mcu.split('·')[0].trim()}</strong></div>
                <div><span style={{ color: 'var(--text-dim)' }}>Logic:</span> <strong style={{ color: 'var(--accent)' }}>{selectedOpt.voltage}</strong></div>
                <div><span style={{ color: 'var(--text-dim)' }}>Board:</span> {selectedOpt.name.split('(')[0].trim()}</div>
                <div><span style={{ color: 'var(--text-dim)' }}>PCB:</span> {pcbPreset.replace('x', '×')} mm</div>
              </div>
            )}

            <div style={{ marginTop: 'auto', display: 'flex', gap: 8, paddingTop: 6 }}>
              <button
                className="cad-btn-primary"
                style={{ flex: 1, height: 30, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                onClick={handleCreate}
              >
                <PlusCircle size={13} /> Create Project
              </button>
              <button
                className="cad-btn-secondary"
                style={{ height: 30, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                onClick={() => {
                  setSelectedBoard('blank');
                  setProjectName('Custom_Board_v1');
                }}
              >
                <Layers size={13} /> Blank
              </button>
            </div>
          </aside>

          {/* Right Project Hub */}
          <section
            style={{
              padding: '14px 18px',
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              minHeight: 0,
            }}
          >
            {/* Top Row: Recent Projects + Live Board Pinout Inspector */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'stretch' }}>
              <div className="adobe-home-section" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div className="adobe-section-header">
                    <span style={{ fontSize: 'calc(11px * var(--ui-font-scale, 1))', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-dim)' }}>
                      Recent Projects
                    </span>
                    <span style={{ fontSize: 'calc(11px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)', fontWeight: 400 }}>
                      {recent.length} {recent.length === 1 ? 'project' : 'projects'}
                    </span>
                  </div>

                  {recent.length === 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 4 }}>
                      <div style={{ fontSize: 'calc(11.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', lineHeight: 1.45 }}>
                        No saved `.volcad` projects in your recent list yet. Create one from the configurator or open an existing folder.
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="cad-btn-secondary"
                          style={{ height: 26, fontSize: 'calc(11px * var(--ui-font-scale, 1))', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                          onClick={handleOpenFolderDialog}
                        >
                          <FolderOpen size={12} /> Open Folder...
                        </button>
                        <button
                          type="button"
                          className="cad-btn-secondary"
                          style={{ height: 26, fontSize: 'calc(11px * var(--ui-font-scale, 1))', display: 'inline-flex', alignItems: 'center', gap: 5 }}
                          onClick={() => onOpenProject(createStarterForBoard('blank', 'Blank_Schematic_v1'), '', 'Custom')}
                        >
                          <Layers size={12} /> Blank Canvas
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="start-recent-list" style={{ maxHeight: 155 }}>
                      {recent.map((entry) => (
                        <div
                          key={entry.folderPath}
                          className="start-recent-item"
                          onClick={() => handleOpenRecent(entry)}
                        >
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div className="start-recent-name">{entry.name}</div>
                            <div className="start-recent-path">{entry.folderPath}</div>
                          </div>
                          <div className="start-recent-meta">
                            <span>{entry.boardLabel}</span>
                            <span>{new Date(entry.updatedAt).toLocaleDateString()}</span>
                          </div>
                          <button
                            className="start-recent-remove"
                            title="Remove from Recent"
                            onClick={(e) => handleRemoveRecent(e, entry.folderPath)}
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  style={{
                    marginTop: 8,
                    paddingTop: 7,
                    borderTop: '1px solid var(--border-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontSize: 'calc(10.5px * var(--ui-font-scale, 1))',
                    fontFamily: 'var(--mono)',
                    color: 'var(--text-dim)',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '75%' }} title={baseDir}>
                    Dir: {baseDir}
                  </span>
                  <span>v2.0.2</span>
                </div>
              </div>

              {/* Live Pinout Inspector for Selected Target Board */}
              <div className="adobe-home-section" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div className="adobe-section-header" style={{ marginBottom: 0 }}>
                  <span style={{ fontSize: 'calc(11px * var(--ui-font-scale, 1))', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-dim)' }}>
                    Target Pinout Map
                  </span>
                  <span style={{ fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--accent)', fontFamily: 'var(--mono)', fontWeight: 600 }}>
                    {selectedBoard !== 'blank' && COMPONENT_LIBRARY[selectedBoard as ComponentKind]
                      ? `${COMPONENT_LIBRARY[selectedBoard as ComponentKind].pins.length} Pins`
                      : 'Custom'}
                  </span>
                </div>

                {selectedBoard !== 'blank' && COMPONENT_LIBRARY[selectedBoard as ComponentKind] ? (
                  (() => {
                    const def = COMPONENT_LIBRARY[selectedBoard as ComponentKind];
                    const powerPins = def.pins.filter((p) => /^(5V|3V3|3\.3V|VIN|VCC|VBAT|RAW|VUSB|\+)$/i.test(p.name));
                    const gndPins = def.pins.filter((p) => /^(GND|-|AGND|DGND)$/i.test(p.name));
                    const ioPins = def.pins.filter((p) => !powerPins.includes(p) && !gndPins.includes(p));
                    const shownIo = ioPins.slice(0, 12);
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                          {powerPins.slice(0, 4).map((p) => (
                            <span
                              key={p.id}
                              style={{
                                padding: '1px 6px',
                                fontSize: 'calc(10px * var(--ui-font-scale, 1))',
                                fontFamily: 'var(--mono)',
                                borderRadius: 'var(--ui-radius, 2px)',
                                background: 'rgba(239, 68, 68, 0.14)',
                                border: '1px solid rgba(239, 68, 68, 0.35)',
                                color: '#f87171',
                              }}
                            >
                              {p.name}
                            </span>
                          ))}
                          {gndPins.slice(0, 3).map((p) => (
                            <span
                              key={p.id}
                              style={{
                                padding: '1px 6px',
                                fontSize: 'calc(10px * var(--ui-font-scale, 1))',
                                fontFamily: 'var(--mono)',
                                borderRadius: 'var(--ui-radius, 2px)',
                                background: 'var(--bg-dock)',
                                border: '1px solid var(--border)',
                                color: 'var(--text-dim)',
                              }}
                            >
                              {p.name}
                            </span>
                          ))}
                          {shownIo.map((p) => (
                            <span
                              key={p.id}
                              style={{
                                padding: '1px 6px',
                                fontSize: 'calc(10px * var(--ui-font-scale, 1))',
                                fontFamily: 'var(--mono)',
                                borderRadius: 'var(--ui-radius, 2px)',
                                background: 'var(--bg-dock)',
                                border: '1px solid var(--border-subtle)',
                                color: 'var(--text-bright)',
                              }}
                            >
                              {p.name}
                            </span>
                          ))}
                          {ioPins.length > shownIo.length && (
                            <span
                              style={{
                                padding: '1px 6px',
                                fontSize: 'calc(10px * var(--ui-font-scale, 1))',
                                fontFamily: 'var(--mono)',
                                color: 'var(--text-dim)',
                              }}
                            >
                              +{ioPins.length - shownIo.length} more
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
                          Footprint: {def.footprint.widthMm}×{def.footprint.heightMm} mm · Package: {def.footprint.name}
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div style={{ fontSize: 'calc(11.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', lineHeight: 1.45 }}>
                    Empty multi-sheet schematic and 2-layer copper PCB canvas ({pcbPreset.replace('x', '×')} mm). Add any MCU, drone ESC, sensor, or passive from the workspace library.
                  </div>
                )}
              </div>
            </div>

            {/* Middle Row: Quick Start Circuits with Live Board Thumbnails */}
            <div className="adobe-home-section">
              <div className="adobe-section-header">
                <span style={{ fontSize: 'calc(11px * var(--ui-font-scale, 1))', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-dim)' }}>
                  Quick Start Circuits
                </span>
                <span style={{ fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)', fontWeight: 400 }}>
                  1-Click Pre-Wired Launch
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
                {[
                  { key: 'arduino_uno' as BoardTemplateKey, title: 'Arduino Uno R3', sub: 'ATmega328P · Blink' },
                  { key: 'arduino_uno_r4_wifi' as BoardTemplateKey, title: 'UNO R4 WiFi', sub: 'RA4M1 + ESP32-S3' },
                  { key: 'esp32_devkit' as BoardTemplateKey, title: 'ESP32 DevKit v1', sub: 'Wi-Fi · GPIO2' },
                  { key: 'rpi_pico' as BoardTemplateKey, title: 'Raspberry Pi Pico', sub: 'RP2040 · GP25' },
                  { key: 'flight_controller_f4' as BoardTemplateKey, title: 'F405 Flight Stack', sub: 'STM32F405 · Drone' },
                  { key: 'stm32_nucleo' as BoardTemplateKey, title: 'STM32 Nucleo-64', sub: 'STM32F4 · ST-LINK' },
                ].map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    className="adobe-preset-card"
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px' }}
                    onClick={() => {
                      const name = BOARD_OPTIONS.find((b) => b.key === tpl.key)?.defaultProjectName ?? 'Project_v1';
                      const proj = createStarterForBoard(tpl.key, name);
                      const label = BOARD_OPTIONS.find((b) => b.key === tpl.key)?.name ?? 'Custom';
                      onOpenProject(proj, '', label);
                    }}
                  >
                    <div
                      style={{
                        width: 56,
                        height: 40,
                        flexShrink: 0,
                        borderRadius: 'var(--ui-radius, 2px)',
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      <ComponentPreview kind={tpl.key as ComponentKind} width={50} height={34} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 'calc(12px * var(--ui-font-scale, 1))', color: 'var(--text-bright)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {tpl.title}
                      </div>
                      <div style={{ fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {tpl.sub}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom Row: Component & Drone Kit Spotlight */}
            <div className="adobe-home-section">
              <div className="adobe-section-header">
                <span style={{ fontSize: 'calc(11px * var(--ui-font-scale, 1))', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-dim)' }}>
                  Component &amp; Drone Kit Spotlight
                </span>
                <button
                  type="button"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--accent)',
                    fontSize: 'calc(10.5px * var(--ui-font-scale, 1))',
                    fontFamily: 'var(--mono)',
                    cursor: 'pointer',
                    padding: 0,
                  }}
                  onClick={() => setHomeTab('boards')}
                >
                  Browse All {BOARD_OPTIONS.length - 1} Boards →
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
                {(
                  [
                    { kind: 'esc_bldc', label: '30A BLDC ESC', tag: 'Drone' },
                    { kind: 'bldc_motor', label: 'Brushless Motor', tag: '2300KV' },
                    { kind: 'lipo_3s', label: '3S LiPo 11.1V', tag: 'Power' },
                    { kind: 'pdb_drone', label: 'Matek PDB XT60', tag: '5V/12V' },
                    { kind: 'oled_128x64', label: 'SSD1306 OLED', tag: 'I2C' },
                    { kind: 'ultrasonic', label: 'HC-SR04 Sonar', tag: 'Sensor' },
                    { kind: 'servo', label: 'SG90 Servo', tag: 'PWM' },
                    { kind: 'net_label', label: 'Net Port Label', tag: 'Wire' },
                  ] as Array<{ kind: ComponentKind; label: string; tag: string }>
                ).map((part) => (
                  <button
                    key={part.kind}
                    type="button"
                    className="adobe-preset-card"
                    style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 9px' }}
                    onClick={() => {
                      const proj = createStarterForBoard('blank', `${part.kind}_lab_v1`);
                      onOpenProject(proj, '', 'Custom');
                    }}
                    title="Open Blank Workspace with VolCAD Parts Library"
                  >
                    <div
                      style={{
                        width: 44,
                        height: 32,
                        flexShrink: 0,
                        borderRadius: 'var(--ui-radius, 2px)',
                        background: 'var(--bg-canvas)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                      }}
                    >
                      <ComponentPreview kind={part.kind} width={38} height={28} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 'calc(11.5px * var(--ui-font-scale, 1))', color: 'var(--text-bright)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {part.label}
                      </div>
                      <div style={{ fontSize: 'calc(10px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
                        {part.tag} · {COMPONENT_LIBRARY[part.kind]?.pins.length ?? 0}p
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Footer Capabilities & Shortcut Strip */}
            <div
              style={{
                marginTop: 'auto',
                padding: '9px 12px',
                borderRadius: 'var(--ui-radius, 2px)',
                background: 'var(--bg-header)',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
                <span><strong style={{ color: 'var(--text-bright)' }}>F5</strong> Simulate</span>
                <span><strong style={{ color: 'var(--text-bright)' }}>W</strong> Wire</span>
                <span><strong style={{ color: 'var(--text-bright)' }}>R</strong> Rotate 15°</span>
                <span><strong style={{ color: 'var(--text-bright)' }}>M</strong> Mirror</span>
                <span><strong style={{ color: 'var(--text-bright)' }}>P</strong> Probe</span>
                <span><strong style={{ color: 'var(--text-bright)' }}>Ctrl+Shift+P</strong> Palette</span>
              </div>
              <div style={{ fontSize: 'calc(10.5px * var(--ui-font-scale, 1))', color: 'var(--text-dim)', fontFamily: 'var(--mono)' }}>
                MNA + avr8js · Gerber / PDF / SPICE / KiCad · Rust WebView2
              </div>
            </div>
          </section>
        </main>
      )}
    </div>
  );
};
