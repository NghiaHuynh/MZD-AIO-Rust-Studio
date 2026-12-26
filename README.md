<div align="center">

# MZD-AIO Rust Studio

**A web-based Mazda Connect (CMU) tweak configurator, 5-step connected build pipeline, 800×480 previewer, and Rust + Tauri v2 source code & USB ZIP generator.**

[English](README.md) · [Tiếng Việt](README.vi.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Español](README.es.md)

</div>

---

## About

**MZD-AIO Rust Studio** is a modern re-imagining of the classic [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO) (Mazda All-in-One Tweaks) desktop app—moving away from a heavy Electron + AngularJS stack toward a lightweight, strongly typed **Rust + Tauri v2** architecture.

Because browsers cannot compile native Rust binaries or write directly to a physical USB drive, this studio serves as an interactive configuration, validation, and packaging workspace. It lets you walk through a **connected 5-step pipeline (`01 → 05`)**, inspect every generated line of Rust and POSIX shell code, verify authentic user-supplied **ARMv7 ELF32 `headunit`** binaries for Android Auto, preview an `800×480` Mazda Connect screen, and export two real client-side `.zip` archives (`*_USB.zip` and `*-tauri-v2.zip`) with real `SHA-256` checksums.

- **Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, JSZip, Web Crypto API (SHA-256)
- **Generated Target:** Rust + Tauri v2 (`serde`, `sha2`, `hex`, `zip`, `thiserror`) + BusyBox POSIX `sh`
- **Privacy:** 100% client-side packaging—wallpapers, presets, and attached binaries never leave your browser

---

## Table of Contents

1. [Key Features](#key-features)
2. [Connected 5-Step Pipeline](#connected-5-step-pipeline)
3. [Electron vs. Rust Tauri v2](#electron-vs-rust-tauri-v2)
4. [Mazda Connect Firmware Matrix](#mazda-connect-firmware-matrix)
5. [Android Auto (`headunit` ARMv7) & ELF32 Check](#android-auto-headunit-armv7--elf32-check)
6. [Exported `.zip` Package Structure](#exported-zip-package-structure)
7. [Run Locally & Build Tauri v2](#run-locally--build-tauri-v2)
8. [USB FAT32 Safety & Recovery](#usb-fat32-safety--recovery)
9. [Technical Boundaries & Disclaimer](#technical-boundaries--disclaimer)
10. [References](#references)

---

## Key Features

- **Connected 5-Step Workflow (`01 → 05`):** Continuous visual pipeline rail showing at every step what you selected, which files are packed right now, what gets handed off to the next step, and the final cumulative `.zip` deliverables.
- **Firmware Safety & Matrix (`55.00.753A` – `70.00.367A`):** Flags firmware builds where Mazda patched direct USB `autorun.sh` execution (`59.00.502+`), and supports **Install**, **Backup-only**, and **Uninstall** execution modes.
- **Core Tweaks (`T01` – `T12`):** *No More Disclaimer*, *Touchscreen While Moving*, *Disable Backup Camera Safety Text*, *Speedometer* & *Speedometer Lite*, *No Blank Album Art*, *List Loop*, *Pause On Mute*, *SSH Bringback*, *Audio Source Order*, *Hide Unused Radio Sources*, and *Android Auto (Headunit ARMv7)* with live conflict detection.
- **CMU `800×480` Live Preview:** Interactive preview across **Home**, **Speedometer**, and **Backup Camera** views with color scheme presets, custom HEX accent picker, transparent status bar, blank album art toggle, and local wallpaper upload cropped to `800×480` PNG.
- **Safety Policies & Local Presets:** `/jci` backup toggle, `uninstall.sh` generator, free-space guard, `DRY_RUN=1` simulation mode, USB log file, `SHA-256` manifest, `ID7 Recovery` check, and `localStorage` preset save/load + JSON import/export.
- **Real Client-Side Code Inspector & ZIP Packager:** Browse and copy every generated file, download individual scripts, or export full USB and Rust Tauri v2 `.zip` archives with Web Crypto `SHA-256` digests.

---

## Connected 5-Step Pipeline

| Step | Stage | Packed Artifacts Added | Handoff Effect |
| --- | --- | --- | --- |
| `01` | Firmware & Mode | `firmware_db.rs`, `autorun.sh` header, `README_USB.txt` | Locks compatibility rules & USB warning flags |
| `02` | Core Tweaks & AA | `tweaks.sh`, `tweak_registry.rs`, optional `content/headunit/headunit` | Validates conflicts & compiles typed tweak parameters |
| `03` | CMU Appearance | `config/theme.css`, `content/background.png` (`800×480`) | Mirrors theme contrast & crops uploaded wallpaper |
| `04` | Backup & Safety | `safety.rs`, `uninstall.sh`, `checksums.sha256`, space/dry-run guards | Protects `/jci` before patching & enables rollback |
| `05` | Review & Export | `*_USB.zip` and `*-tauri-v2.zip` | Bundles both standalone deliverables locally |

---

## Electron vs. Rust Tauri v2

| Criterion | Original MZD-AIO (Electron / AngularJS) | Rewritten Rust + Tauri v2 Target |
| --- | --- | --- |
| Estimated desktop installer | ~110 – 180 MB (bundled Chromium) | ~8 – 18 MB (system WebView) |
| Conflict checking | Loose JS conditionals | Strongly typed Rust enums & structs |
| Packaging & integrity | Direct Node `fs` copies | `zip` crate + `sha2` (`checksums.sha256`) |
| Android Auto binary check | Not integrated | `ELF32 ARM (e_machine 0x28)` header check |
| IPC security model | Broad renderer Node access | Explicit Tauri v2 `capabilities/default.json` |

---

## Mazda Connect Firmware Matrix

Check on your car via **Settings → System → About → Version Information**.

| Firmware | Region / Year | USB Autorun | Notes |
| --- | --- | --- | --- |
| `55.00.753A` | GLOBAL · 2015 | Supported | Back up `/jci` before patching. |
| `56.00.513B` | EU · 2016 | Supported | Popular stable build; supports `ID7 Recovery`. |
| `58.00.250A` | NA · 2016 | Supported | Verify ≥ 64 MB free on `/jci`. |
| `59.00.443C` | GLOBAL · 2017 | Caution (Keep ID7) | Final build allowing direct USB `autorun.sh`. |
| `59.00.502A` | GLOBAL · 2017 | **Locked** | Requires pre-installed `ID7 Recovery` or Serial root. |
| `59.00.545A` | EU · 2018 | **Locked** | Same restriction as `59.00.502A`. |
| `70.00.100A` | GLOBAL · 2018 | **Locked** | Official CarPlay/AA supported with upgraded hub. |
| `70.00.367A` | NA · 2019 | **Locked** | Use Backup-only / Dry-Run first to review scripts. |

---

## Android Auto (`headunit` ARMv7) & ELF32 Check

This web app **does not** automatically fetch or bundle third-party executable binaries. To include Android Auto in **T12 — Android Auto (Headunit ARMv7)**:

1. Obtain a legitimate ARMv7 Linux `headunit` binary from the community repositories (`Trevelopment/MZD-AIO` or `gartnera/headunit`).
2. Open **Core Tweaks → T12 → Parameters → Choose headunit file**.
3. The studio inspects the binary right in your browser:
   - ELF magic bytes (`0x7F 0x45 0x4C 0x46`)
   - `EI_CLASS = 1` (32-bit) and `e_machine = 0x28` (ARM / ARMv7 Cortex-A9)
   - Real `SHA-256` checksum
4. Exporting the USB ZIP embeds the authentic file at `content/headunit/headunit` with Unix permission `755` and adds the deployment hook in `tweaks.sh`.

> Do not install unofficial Android Auto tweaks on top of **`70.00.100+`** firmwares that ship official CarPlay / Android Auto.

---

## Exported `.zip` Package Structure

### 1. USB Installer Bundle (`<USB_LABEL>_<FIRMWARE>_USB.zip`)

```text
autorun.sh
tweaks.sh
uninstall.sh                  # optional rollback script
checksums.sha256              # real SHA-256 manifest
README_USB.txt
config/
  mzd-aio-config.json
  theme.css
content/
  background.png              # normalized 800×480 PNG
  headunit/headunit           # included only if attached in T12
```

### 2. Rust Tauri v2 Project (`<project-name>-tauri-v2.zip`)

```text
<project-name>/
  README.md
  src/tauriBridge.ts          # @tauri-apps/api/core invoke() wrapper
  src-tauri/
    Cargo.toml
    tauri.conf.json
    capabilities/default.json
    src/
      main.rs
      lib.rs                  # #[tauri::command] handlers
      firmware_db.rs
      tweak_registry.rs
      safety.rs               # validate_profile, verify_elf32_armv7, sha256_hex
      script_builder.rs
      zip_packager.rs
  templates/usb/
```

---

## Run Locally & Build Tauri v2

### Run this web studio

```bash
npm install
npm run dev
```

Verify types and build:

```bash
npm run lint
npm run build
```

### Compile the exported Rust Tauri v2 desktop app

Requirements: Rust (`cargo >= 1.77`), Node.js (`>= 20`), Tauri CLI v2, and platform webview libraries.

```bash
cd <project-name>
npm install
npx tauri dev
npx tauri build
```

---

## USB FAT32 Safety & Recovery

1. Format a `2 GB – 32 GB` USB flash drive as **FAT32** matching your configured volume label (default `MZD_AIO_RS`).
2. Extract the contents of `*_USB.zip` into the **root** directory of the USB drive.
3. Verify integrity before use: `sha256sum -c checksums.sha256`.
4. Test with **`DRY_RUN=1`** first when customizing scripts.
5. Unplug all other USB devices, insert the drive, turn ignition to **ACC**, and wait for completion—never pull the drive mid-run.
6. Keep the `backups/` directory to roll back with `uninstall.sh`. If the CMU hangs on boot, hold **`Mute + Nav + Back`** for 10 seconds for a hard reboot.

---

## Technical Boundaries & Disclaimer

- This web tool handles configuration, conflict validation, ELF32 inspection of user-supplied `headunit` binaries, Rust Tauri v2 source generation, and `.zip` packaging. Compiling native binaries and flashing hardware must be performed locally.
- Generated shell scripts are transparent POSIX `sh` templates; carefully inspect all JCI payloads before running on a real vehicle.
- Modifying vehicle infotainment firmware carries inherent risks (warranty loss, bootloop, or brick). Use entirely at your own risk.

---

## References

- [Trevelopment/MZD-AIO](https://github.com/Trevelopment/MZD-AIO) — Original Mazda Connect All-in-One Tweaks
- [gartnera/headunit](https://github.com/gartnera/headunit) — Community Android Auto Headunit source for ARMv7 Linux
- [Tauri v2 Documentation](https://v2.tauri.app/) — Architecture, IPC commands, and Capabilities
