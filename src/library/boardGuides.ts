import type { ComponentKind, PinDef } from '../types/eda';

export interface BoardGuideInfo {
  architecture: string;
  clock: string;
  memory: string;
  logicVoltage: string;
  interfaces: string;
  summary: string;
}

const BOARD_GUIDES: Partial<Record<ComponentKind, BoardGuideInfo>> = {
  arduino_uno: {
    architecture: '8-bit AVR (ATmega328P)',
    clock: '16 MHz',
    memory: '32 KB Flash · 2 KB SRAM · 1 KB EEPROM',
    logicVoltage: '5V (VIN 7–12V)',
    interfaces: '14 Digital (6 PWM), 6 Analog (10-bit), UART, I2C, SPI',
    summary: 'Standard 5V prototyping board with Tinkercad-compatible D0–D13 / A0–A5 pinout and onboard LED on D13.',
  },
  arduino_uno_r4_minima: {
    architecture: '32-bit ARM Cortex-M4 (Renesas RA4M1)',
    clock: '48 MHz',
    memory: '256 KB Flash · 32 KB SRAM',
    logicVoltage: '5V (VIN 6–24V)',
    interfaces: '14 Digital (6 PWM), 6 Analog (14-bit), 12-bit DAC (A0), CAN, USB-C',
    summary: 'Drop-in 5V upgrade to UNO R3 with 48 MHz Cortex-M4, 14-bit ADC, true DAC on A0, and hardware CAN bus.',
  },
  arduino_uno_r4_wifi: {
    architecture: 'RA4M1 Cortex-M4 + ESP32-S3 Coprocessor',
    clock: '48 MHz / 240 MHz',
    memory: '256 KB Flash · 32 KB SRAM',
    logicVoltage: '5V (VIN 6–24V)',
    interfaces: 'Wi-Fi, BLE 5, 12x8 LED Matrix, Qwiic I2C, CAN, DAC',
    summary: 'UNO R4 Minima enhanced with ESP32-S3 Wi-Fi/BLE, onboard 12x8 red LED matrix, and Qwiic 3.3V I2C connector.',
  },
  arduino_uno_r4_minima_in: {
    architecture: '32-bit ARM Cortex-M4 (Renesas RA4M1 — Made in India)',
    clock: '48 MHz',
    memory: '256 KB Flash · 32 KB SRAM',
    logicVoltage: '5V (VIN 6–24V)',
    interfaces: '14 Digital, 6 Analog (14-bit), DAC (A0), CAN, USB-C',
    summary: 'Made in India edition of Arduino UNO R4 Minima with identical RA4M1 pinout and 5V logic.',
  },
  arduino_uno_r4_wifi_in: {
    architecture: 'RA4M1 + ESP32-S3 (Made in India)',
    clock: '48 MHz / 240 MHz',
    memory: '256 KB Flash · 32 KB SRAM',
    logicVoltage: '5V (VIN 6–24V)',
    interfaces: 'Wi-Fi, BLE 5, 12x8 LED Matrix, Qwiic I2C, CAN',
    summary: 'Made in India edition of Arduino UNO R4 WiFi with full wireless stack and 5V UNO shield compatibility.',
  },
  arduino_nano: {
    architecture: '8-bit AVR (ATmega328P)',
    clock: '16 MHz',
    memory: '32 KB Flash · 2 KB SRAM',
    logicVoltage: '5V',
    interfaces: '14 Digital (6 PWM), 8 Analog, UART, I2C, SPI',
    summary: 'Breadboard-ready compact ATmega328P board with A6/A7 extra analog inputs.',
  },
  arduino_nano_every: {
    architecture: '8-bit megaAVR (ATmega4809)',
    clock: '20 MHz',
    memory: '48 KB Flash · 6 KB SRAM',
    logicVoltage: '5V',
    interfaces: '14 Digital (5 PWM), 8 Analog, UART, I2C, SPI',
    summary: 'Higher-RAM Nano drop-in with 48 KB Flash and 20 MHz ATmega4809.',
  },
  arduino_mega: {
    architecture: '8-bit AVR (ATmega2560)',
    clock: '16 MHz',
    memory: '256 KB Flash · 8 KB SRAM · 4 KB EEPROM',
    logicVoltage: '5V',
    interfaces: '54 Digital (15 PWM), 16 Analog, 4x Hardware UART, I2C, SPI',
    summary: 'High-pin-count 5V AVR board for 3D printers, robotics, and multi-serial projects.',
  },
  arduino_leonardo: {
    architecture: '8-bit AVR (ATmega32U4)',
    clock: '16 MHz',
    memory: '32 KB Flash · 2.5 KB SRAM',
    logicVoltage: '5V',
    interfaces: 'Native USB HID, 20 Digital (7 PWM), 12 Analog',
    summary: 'Native USB AVR board capable of emulating keyboard/mouse HID devices directly.',
  },
  arduino_due: {
    architecture: '32-bit ARM Cortex-M3 (ATSAM3X8E)',
    clock: '84 MHz',
    memory: '512 KB Flash · 96 KB SRAM',
    logicVoltage: '3.3V STRICT (Not 5V tolerant)',
    interfaces: '54 Digital (12 PWM), 12 Analog (12-bit), 2x DAC, 4x UART, CAN',
    summary: 'High-speed 84 MHz 3.3V ARM Mega-form-factor board with dual 12-bit DACs.',
  },
  arduino_pro_mini: {
    architecture: '8-bit AVR (ATmega328P)',
    clock: '16 MHz / 8 MHz',
    memory: '32 KB Flash · 2 KB SRAM',
    logicVoltage: '5V / 3.3V',
    interfaces: '14 Digital (6 PWM), 6 Analog, External FTDI UART',
    summary: 'Ultra-lightweight bare AVR module without onboard USB-UART for embedded builds.',
  },
  arduino_nano_esp32: {
    architecture: 'Dual-Core Xtensa LX7 (ESP32-S3)',
    clock: '240 MHz',
    memory: '16 MB Flash · 512 KB SRAM · 8 MB PSRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi, BLE 5, USB-C HID, I2C, SPI, UART, 12-bit ADC',
    summary: 'Nano form factor powered by ESP32-S3 with Arduino & MicroPython support.',
  },
  arduino_mkr_wifi1010: {
    architecture: '32-bit ARM Cortex-M0+ (SAMD21) + u-blox NINA-W102',
    clock: '48 MHz',
    memory: '256 KB Flash · 32 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi, BLE, LiPo Charger, DAC, I2S, SPI, I2C',
    summary: 'IoT-focused 3.3V SAMD21 board with integrated LiPo battery charging.',
  },
  arduino_giga_r1: {
    architecture: 'Dual-Core STM32H747XI (M7 480MHz + M4 240MHz)',
    clock: '480 MHz + 240 MHz',
    memory: '2 MB Flash · 1 MB RAM · 8 MB SDRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi, BLE, Dual DAC, 4x UART, 3x I2C, Camera & Display connectors',
    summary: 'Flagship dual-core STM32H7 Arduino for edge AI, audio DSP, and vision.',
  },
  esp32_devkit: {
    architecture: 'Dual-Core Xtensa LX6 (ESP-WROOM-32)',
    clock: '240 MHz',
    memory: '4 MB Flash · 520 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi 802.11b/g/n, Classic BT + BLE, 18x ADC, 2x DAC, Touch, PWM, I2C, SPI, 3x UART',
    summary: 'Popular 30-pin ESP32 DevKit v1 with onboard blue LED on GPIO2 (IO2). Note: GPIO34–39 are input-only.',
  },
  esp32_s3: {
    architecture: 'Dual-Core Xtensa LX7 (ESP32-S3)',
    clock: '240 MHz',
    memory: '8–16 MB Flash · 512 KB SRAM · Octal PSRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi, BLE 5, Native USB-OTG, AI SIMD, LCD/Camera, 20x ADC',
    summary: 'AIoT ESP32-S3 with dual USB-C (Native USB + UART) and vector acceleration.',
  },
  esp32_c3: {
    architecture: '32-bit RISC-V Single-Core (ESP32-C3)',
    clock: '160 MHz',
    memory: '4 MB Flash · 400 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi, BLE 5.0, USB-C, 12-bit ADC, I2C, SPI, UART',
    summary: 'Ultra-compact RISC-V SuperMini board ideal for low-power wireless nodes.',
  },
  esp32_c6: {
    architecture: '32-bit RISC-V (ESP32-C6)',
    clock: '160 MHz',
    memory: '4–8 MB Flash · 512 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi 6 (802.11ax), BLE 5.3, Zigbee 3.0 & Thread (802.15.4)',
    summary: 'Next-gen Matter/Thread/Zigbee + Wi-Fi 6 RISC-V development board.',
  },
  esp32_cam: {
    architecture: 'Dual-Core Xtensa LX6 (ESP32-S + OV2640)',
    clock: '240 MHz',
    memory: '4 MB Flash · 4 MB PSRAM',
    logicVoltage: '3.3V',
    interfaces: 'OV2640 2MP Camera, microSD Slot, Wi-Fi, Flash LED (GPIO4)',
    summary: 'Compact camera streaming board; requires external USB-UART programmer on U0TXD/U0RXD with IO0 grounded to flash.',
  },
  esp8266_nodemcu: {
    architecture: '32-bit Xtensa L106 (ESP8266EX)',
    clock: '80 / 160 MHz',
    memory: '4 MB Flash · 80 KB User RAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi 802.11b/g/n, 1x ADC (A0 0–1V/3.3V), PWM, I2C, SPI',
    summary: 'Classic low-cost Wi-Fi MCU with onboard LED on D4 (GPIO2, active LOW).',
  },
  rpi_pico: {
    architecture: 'Dual-Core ARM Cortex-M0+ (RP2040)',
    clock: '133 MHz',
    memory: '2 MB QSPI Flash · 264 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: '8x PIO State Machines, 26 GPIO, 16 PWM, 3x 12-bit ADC, 2x UART/I2C/SPI',
    summary: 'Deterministic PIO-capable 3.3V microcontroller with onboard LED on GP25.',
  },
  rpi_pico_w: {
    architecture: 'Dual-Core RP2040 + Infineon CYW43439',
    clock: '133 MHz',
    memory: '2 MB Flash · 264 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi 802.11n, BLE 5.2, 8x PIO, 26 GPIO, 3x ADC',
    summary: 'Raspberry Pi Pico with integrated 2.4 GHz Wi-Fi & Bluetooth.',
  },
  stm32_bluepill: {
    architecture: '32-bit ARM Cortex-M3 (STM32F103C8T6)',
    clock: '72 MHz',
    memory: '64 KB Flash · 20 KB SRAM',
    logicVoltage: '3.3V (5V-tolerant FT pins)',
    interfaces: 'CAN, USB 2.0 FS, 3x UART, 2x I2C, 2x SPI, 10x 12-bit ADC',
    summary: 'Cost-effective 72 MHz Cortex-M3 board with onboard LED on PC13.',
  },
  stm32_blackpill: {
    architecture: '32-bit ARM Cortex-M4F (STM32F411CEU6)',
    clock: '100 MHz',
    memory: '512 KB Flash · 128 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'USB-C DFU, FPU, 3x SPI, 3x I2C, 3x UART, 12-bit ADC',
    summary: 'Hardware-FPU Cortex-M4 board with USB-C DFU bootloader and PC13 LED.',
  },
  stm32_nucleo: {
    architecture: '32-bit ARM Cortex-M4F (STM32F401RE)',
    clock: '84 MHz',
    memory: '512 KB Flash · 96 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'Integrated ST-LINK/V2-1 Debugger, Arduino Uno V3 + Morpho Headers',
    summary: 'Industrial prototyping board with built-in ST-LINK debugger and dual header ecosystems.',
  },
  stm32_h743: {
    architecture: '32-bit ARM Cortex-M7 (STM32H743VIT6)',
    clock: '480 MHz',
    memory: '2 MB Flash · 1 MB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'FDCAN, Ethernet, SDMMC, 16-bit ADC, High-Speed USB, QSPI',
    summary: 'High-speed 480 MHz Cortex-M7 core module for DSP and real-time control.',
  },
  flight_controller_f4: {
    architecture: 'STM32F405RGT6 + MPU6000/ICM42688 IMU + OSD',
    clock: '168 MHz',
    memory: '1 MB Flash · 192 KB SRAM',
    logicVoltage: '3.3V Logic · 5V/9V BEC · VBAT 3S–6S',
    interfaces: '4x DShot/PWM ESC Outputs (M1–M4), 6x UART, I2C, Baro, Blackbox',
    summary: '30.5x30.5mm Betaflight/ArduPilot quadcopter flight controller stack.',
  },
  flight_controller_h7: {
    architecture: 'STM32H743 + Dual Redundant IMU + Barometer',
    clock: '480 MHz',
    memory: '2 MB Flash · 1 MB SRAM',
    logicVoltage: '3.3V Logic · Dual BEC · VBAT 3S–8S',
    interfaces: '8x DShot/PWM Motors, Dual CAN, 7x UART, I2C, MicroSD Blackbox',
    summary: 'Autonomous UAV H743 flight controller for ArduPilot/PX4 multirotors and VTOLs.',
  },
  teensy_41: {
    architecture: '32-bit ARM Cortex-M7 (NXP i.MX RT1062)',
    clock: '600 MHz',
    memory: '8 MB Flash · 1024 KB RAM',
    logicVoltage: '3.3V STRICT',
    interfaces: 'Ethernet PHY, SDIO microSD, 8x UART, 3x CAN, 3x I2C, 3x SPI, I2S Audio',
    summary: 'Ultra-fast 600 MHz Cortex-M7 microcontroller for audio synthesis, robotics, and high-rate telemetry.',
  },
  attiny85: {
    architecture: '8-bit AVR (ATtiny85)',
    clock: '8 / 16 MHz Internal',
    memory: '8 KB Flash · 512 B SRAM · 512 B EEPROM',
    logicVoltage: '2.7V–5.5V',
    interfaces: '6 I/O (PB0–PB5), 2x PWM, 4x 10-bit ADC, USI (I2C/SPI)',
    summary: 'Minimalist 8-pin DIP AVR chip for compact, low-power embedded tasks.',
  },
  seeed_xiao_esp32c3: {
    architecture: '32-bit RISC-V (ESP32-C3)',
    clock: '160 MHz',
    memory: '4 MB Flash · 400 KB SRAM',
    logicVoltage: '3.3V',
    interfaces: 'Wi-Fi, BLE 5.0, USB-C, LiPo Battery Charger, I2C, SPI, UART',
    summary: 'Thumb-sized 21x17.5mm wearable/IoT module with external U.FL antenna support.',
  },
  nrf52840_dk: {
    architecture: '32-bit ARM Cortex-M4F (Nordic nRF52840)',
    clock: '64 MHz',
    memory: '1 MB Flash · 256 KB RAM',
    logicVoltage: '3.3V',
    interfaces: 'BLE 5.3, Thread, Zigbee, NFC-A, USB, QSPI, 12-bit ADC',
    summary: 'Low-energy multi-protocol wireless SoC board for Bluetooth Mesh and Matter.',
  },
  bbc_microbit: {
    architecture: '32-bit ARM Cortex-M4F (Nordic nRF52833)',
    clock: '64 MHz',
    memory: '512 KB Flash · 128 KB RAM',
    logicVoltage: '3.3V',
    interfaces: '5x5 LED Matrix, Accelerometer/Compass, Speaker, Mic, BLE 5.1, Edge Connector',
    summary: 'Classroom-friendly BLE board with integrated sensors and alligator-clip edge pins.',
  },
  rpi_zero_2w: {
    architecture: 'Quad-Core ARM Cortex-A53 (RP3A0 SoC)',
    clock: '1.0 GHz',
    memory: '512 MB LPDDR2 RAM',
    logicVoltage: '3.3V GPIO',
    interfaces: '40-Pin GPIO, Wi-Fi, BLE 4.2, Mini-HDMI, CSI Camera, USB OTG',
    summary: 'Compact Linux single-board computer for computer vision and headless edge services.',
  },
  rpi_4: {
    architecture: 'Quad-Core ARM Cortex-A72 (BCM2711)',
    clock: '1.5 / 1.8 GHz',
    memory: '2–8 GB LPDDR4 RAM',
    logicVoltage: '3.3V GPIO',
    interfaces: '40-Pin GPIO, Gigabit Ethernet, Wi-Fi/BT, Dual 4K Micro-HDMI, USB 3.0',
    summary: 'Desktop-class Linux SBC with 40-pin BCM GPIO header (3.3V logic).',
  },
  rpi_5: {
    architecture: 'Quad-Core ARM Cortex-A76 (BCM2712 + RP1 I/O)',
    clock: '2.4 GHz',
    memory: '4–8 GB LPDDR4X RAM',
    logicVoltage: '3.3V GPIO',
    interfaces: '40-Pin GPIO (RP1), PCIe 2.0, Dual 4K HDMI, Gigabit Ethernet, USB 3.0',
    summary: 'High-performance Raspberry Pi 5 SBC with dedicated RP1 southbridge I/O controller.',
  },
};

export function describeBoardOverview(kind: ComponentKind): BoardGuideInfo {
  return (
    BOARD_GUIDES[kind] ?? {
      architecture: 'Embedded Module / Component',
      clock: '-',
      memory: '-',
      logicVoltage: '3.3V / 5V',
      interfaces: 'Standard Schematic / PCB Pins',
      summary: 'Schematic and PCB component. Wire its pins cleanly to matching power, ground, and signal nets.',
    }
  );
}

export function describeBoardPin(kind: ComponentKind, pin: PinDef): { role: string; guide: string } {
  const n = pin.name.toUpperCase();
  const id = pin.id.toUpperCase();

  if (pin.direction === 'ground' || n.startsWith('GND') || id.startsWith('GND')) {
    return { role: 'GROUND', guide: '0V system ground reference. Connect to circuit common GND.' };
  }
  if (n === '5V' || id === '5V' || n === 'VBUS') {
    return { role: 'POWER 5V', guide: 'Regulated 5V rail (from USB or 5V BEC). Powers 5V sensors and servos.' };
  }
  if (n === '3V3' || n === '3.3V' || id === '3V3') {
    return { role: 'POWER 3.3V', guide: '3.3V regulated supply output (max ~300–600 mA). Do not feed 5V here.' };
  }
  if (n === 'VIN' || n === 'VSYS' || n === 'VBAT') {
    return { role: 'POWER IN', guide: 'Unregulated external DC / battery input into the onboard voltage regulator.' };
  }
  if (n === 'EN' || n === 'RST' || n === 'RESET') {
    return { role: 'RESET / EN', guide: 'Chip enable / reset line. Pull LOW briefly to reset MCU; keep HIGH during operation.' };
  }
  if (n === 'BOOT' || id === 'IO0' || n === 'G0') {
    return { role: 'BOOT / GPIO', guide: 'Bootloader strap pin (pull LOW at reset for ROM flash mode) and general GPIO.' };
  }
  if (n.includes('TX') || id.includes('TX')) {
    return { role: 'UART TX', guide: 'Hardware Serial Transmit output. Connect to target RX pin.' };
  }
  if (n.includes('RX') || id.includes('RX')) {
    return { role: 'UART RX', guide: 'Hardware Serial Receive input. Connect to target TX pin.' };
  }
  if (n === 'A4' || n === 'SDA' || id === 'IO21' || id === 'G21' || id === 'PB7' || id === 'GP4') {
    return { role: 'I2C SDA', guide: 'I2C bidirectional data line (use 4.7kΩ pull-up if external bus lacks one).' };
  }
  if (n === 'A5' || n === 'SCL' || id === 'IO22' || id === 'G22' || id === 'PB6' || id === 'GP5') {
    return { role: 'I2C SCL', guide: 'I2C clock line for OLED displays, IMUs, and I2C sensors.' };
  }
  if (n.includes('MOSI') || id === 'IO23' || id === 'D11' || n === '11~') {
    return { role: 'SPI MOSI / PWM', guide: 'SPI Master-Out Slave-In data line (also supports hardware PWM / GPIO).' };
  }
  if (n.includes('MISO') || id === 'IO19' || id === 'D12' || n === '12') {
    return { role: 'SPI MISO / GPIO', guide: 'SPI Master-In Slave-Out data line and general-purpose digital I/O.' };
  }
  if (n.includes('SCK') || id === 'IO18' || id === 'D13' || n === '13') {
    if (id === 'D13' || n === '13' || n === 'D13') {
      return { role: 'LED + SPI SCK', guide: 'Onboard LED_BUILTIN + SPI Clock + Digital GPIO (5V on Uno/Nano/Mega).' };
    }
    return { role: 'SPI SCK / GPIO', guide: 'SPI Serial Clock line and general-purpose digital I/O.' };
  }
  if (id === 'IO2' || n === 'G2' || n === 'D2/IO2') {
    return { role: 'ONBOARD LED + PWM', guide: 'ESP32 onboard blue LED (GPIO2) + PWM/ADC2/Touch capable GPIO.' };
  }
  if (n === 'GP25' || id === 'GP25' || id === 'PC13' || n === 'PC13') {
    return { role: 'ONBOARD LED', guide: 'Controls the onboard status LED and acts as a digital GPIO.' };
  }
  if (n === 'VP' || n === 'VN' || id === 'IO34' || id === 'IO35' || id === 'IO36' || id === 'IO39') {
    return { role: 'ADC INPUT-ONLY', guide: '12-bit Analog ADC input only (no internal pull-up/pull-down or digital output).' };
  }
  if (n.startsWith('A') || n.startsWith('ADC') || id.startsWith('A')) {
    return { role: 'ANALOG ADC / GPIO', guide: 'Analog-to-Digital Converter input (also usable as digital GPIO).' };
  }
  if (n.startsWith('M') && (kind === 'flight_controller_f4' || kind === 'flight_controller_h7')) {
    return { role: 'MOTOR DSHOT/PWM', guide: 'High-speed DShot/OneShot/PWM signal output to brushless ESC.' };
  }
  if (n.includes('~') || n.includes('PWM')) {
    return { role: 'PWM + GPIO', guide: 'Hardware PWM output (supports analogWrite / LED dimming / servo) + digital I/O.' };
  }

  const portNote = pin.avrPort ? ` (Port ${pin.avrPort})` : '';
  return {
    role: pin.direction === 'output' ? 'OUTPUT' : pin.direction === 'input' ? 'INPUT' : 'DIGITAL GPIO',
    guide: `General-purpose digital I/O pin${portNote}. Supports digitalRead / digitalWrite and interrupts.`,
  };
}
