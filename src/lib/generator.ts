import { COLOR_SCHEMES, TWEAK_CATALOG, WALLPAPER_PRESETS } from '../data/catalog';
import { AioState, GeneratedFile } from '../types/mzd';
import { analyzeConfiguration, getActiveFirmware, getEnabledTweaks } from './validation';

function sanitizeCrateName(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'mzd-aio-rust';
}

function escapeSh(val: string | number | boolean): string {
  return String(val).replace(/'/g, "'\\''");
}

function buildThemeCss(state: AioState): string {
  const scheme =
    COLOR_SCHEMES.find((c) => c.id === state.theme.schemeId) ?? COLOR_SCHEMES[0];
  const accent = state.theme.customAccentHex || scheme.accentHex;
  return `/* MZD-AIO Rust Studio — CMU 800x480 Theme Override */
/* Color Scheme: ${scheme.name} (${scheme.cmuFolder}) */

:root {
  --mzd-primary: ${scheme.primaryHex};
  --mzd-accent: ${accent};
  --mzd-surface: ${scheme.surfaceHex};
  --mzd-text: ${scheme.textHex};
}

${
  state.theme.transparentStatusbar
    ? `.StatusBarCtrl {
  background: rgba(10, 14, 20, 0.55) !important;
  backdrop-filter: none;
}`
    : ''
}

${
  state.theme.hideBlankAlbumArt
    ? `.NowPlaying4Ctrl .albumArtContainer.blank,
.NowPlaying4Ctrl .albumArtFrame {
  background: transparent !important;
  box-shadow: none !important;
  border: none !important;
}`
    : ''
}

.MainMenuCtrl .selectedItem,
.List2Ctrl .selectedItem {
  border-color: var(--mzd-accent) !important;
  color: var(--mzd-text) !important;
}
`;
}

function buildAutorunSh(state: AioState): string {
  const firmware = getActiveFirmware(state);
  const issues = analyzeConfiguration(state);
  const dryRunFlag = state.safety.includeDryRunMode ? '1' : '0';
  const lines: string[] = [
    '#!/bin/sh',
    '# MZD-AIO Rust Studio — USB Entry Script (autorun.sh)',
    `# Target Firmware: ${firmware.version} (${firmware.region})`,
    `# Execution Mode: ${state.executionMode}`,
    '# BusyBox ash compatible (POSIX sh)',
    '',
    'set -u',
    '',
    'MYDIR="$(dirname "$(readlink -f "$0")")"',
    'LOG_FILE="${MYDIR}/aio-install.log"',
    `DRY_RUN=${dryRunFlag}`,
    `MIN_FREE_MB=${state.safety.verifyFreeSpaceMb}`,
    '',
    'log_msg() {',
    '  MSG="[$(date "+%Y-%m-%d %H:%M:%S")] $1"',
    '  echo "$MSG"',
  ];

  if (state.safety.enableLoggingToUsb) {
    lines.push('  echo "$MSG" >> "$LOG_FILE"');
  }
  lines.push('}', '');

  if (firmware.requiresSerial) {
    lines.push(
      '# CANH BAO QUAN TRONG: Firmware >= 59.00.502 da chan USB autorun mac dinh.',
      '# Chi chay script nay thong qua ID7 Recovery da cai san hoac ket noi Serial root.',
      'log_msg "WARN: FW ' + firmware.version + ' yeu cau ID7 Recovery hoac Serial root."'
    );
  }

  if (issues.some((i) => i.severity === 'error' && i.id.startsWith('conflict-'))) {
    lines.push('log_msg "ERROR: Phat hien xung dot tweak trong cau hinh. Dung lai!"', 'exit 2');
  }

  lines.push(
    'log_msg "Khoi dong MZD-AIO Rust Studio (' + state.executionMode + ')"',
    'log_msg "Thu muc USB: ${MYDIR}"',
    ''
  );

  if (state.safety.requireChecksumVerification) {
    lines.push(
      'if [ -f "${MYDIR}/checksums.sha256" ] && command -v sha256sum >/dev/null 2>&1; then',
      '  log_msg "Dang kiem tra SHA-256 cac tep script..."',
      '  (cd "${MYDIR}" && sha256sum -c checksums.sha256) || {',
      '    log_msg "ERROR: Checksum khong khop. Huy qua trinh cai dat."',
      '    exit 3',
      '  }',
      '  log_msg "SHA-256 hop le."',
      'else',
      '  log_msg "Bo qua buoc SHA-256 (khong tim thay sha256sum hoac manifest)."',
      'fi',
      ''
    );
  }

  lines.push(
    '# Kiem tra dung luong trong tren /jci',
    'FREE_KB=$(df -k /jci 2>/dev/null | awk \'NR==2 {print $4}\')',
    'if [ -n "${FREE_KB:-}" ]; then',
    '  FREE_MB=$((FREE_KB / 1024))',
    '  log_msg "Dung luong trong /jci: ${FREE_MB} MB (yeu cau >= ${MIN_FREE_MB} MB)"',
    '  if [ "$FREE_MB" -lt "$MIN_FREE_MB" ]; then',
    '    log_msg "ERROR: Khong du dung luong trong tren phan vung /jci."',
    '    exit 4',
    '  fi',
    'fi',
    ''
  );

  lines.push(
    'if [ "$DRY_RUN" = "1" ]; then',
    '  log_msg "DRY_RUN=1: Khong mount / rw va khong ghi de tep he thong."',
    'else',
    '  mount -o rw,remount / 2>/dev/null || log_msg "WARN: Khong the remount / rw (co the dang chay thu nghiem)."',
    'fi',
    ''
  );

  if (state.executionMode === 'uninstall') {
    lines.push('sh "${MYDIR}/uninstall.sh"');
  } else if (state.executionMode === 'backup-only') {
    lines.push(
      'BACKUP_DIR="${MYDIR}/jci_backup_$(date "+%Y%m%d_%H%M%S")"',
      'mkdir -p "${BACKUP_DIR}"',
      'log_msg "Dang sao luu /jci vao ${BACKUP_DIR}..."',
      'if [ "$DRY_RUN" = "0" ] && [ -d /jci ]; then',
      '  cp -a /jci/gui/apps/system "${BACKUP_DIR}/" 2>/dev/null || true',
      '  cp -a /jci/gui/common/js/Common.js "${BACKUP_DIR}/" 2>/dev/null || true',
      'fi',
      'log_msg "Hoan tat sao luu."'
    );
  } else {
    lines.push('sh "${MYDIR}/tweaks.sh"');
  }

  lines.push(
    '',
    'sync',
    'if [ "$DRY_RUN" = "0" ]; then',
    '  mount -o ro,remount / 2>/dev/null || true',
    'fi',
    'log_msg "Hoan tat. Hay rut USB va khoi dong lai CMU neu duoc yeu cau."',
    'exit 0',
    ''
  );

  return lines.join('\n');
}

function buildTweaksSh(state: AioState): string {
  const firmware = getActiveFirmware(state);
  const enabledTweaks = getEnabledTweaks(state);
  const scheme =
    COLOR_SCHEMES.find((c) => c.id === state.theme.schemeId) ?? COLOR_SCHEMES[0];

  const lines: string[] = [
    '#!/bin/sh',
    '# MZD-AIO Rust Studio — Main Patch Script (tweaks.sh)',
    `# Firmware profile: ${firmware.version} | Selected tweaks: ${enabledTweaks.length}`,
    '# Auto-generated from typed configuration — review before flashing!',
    '',
    'set -u',
    'MYDIR="$(dirname "$(readlink -f "$0")")"',
    'BACKUP_ROOT="${MYDIR}/backups/${HOSTNAME:-cmu}_$(date "+%Y%m%d_%H%M%S")"',
    `DRY_RUN=${state.safety.includeDryRunMode ? '1' : '0'}`,
    '',
    'backup_file() {',
    '  SRC="$1"',
    '  if [ -f "$SRC" ] && [ "${DRY_RUN}" = "0" ]; then',
    '    DEST="${BACKUP_ROOT}${SRC}"',
    '    mkdir -p "$(dirname "$DEST")"',
    '    cp -p "$SRC" "$DEST"',
    '  fi',
    '}',
    '',
    'show_dialog() {',
    '  MSG="$1"',
    '  echo "[AIO] $MSG"',
    '  if [ -x /jci/tools/jci-dialog ] && [ "${DRY_RUN}" = "0" ]; then',
    '    /jci/tools/jci-dialog --info --title="MZD-AIO Rust" --text="$MSG" --no-cancel &',
    '  fi',
    '}',
    '',
  ];

  if (state.safety.backupJciBeforePatch) {
    lines.push(
      'show_dialog "Dang chuan bi thu muc sao luu /jci..."',
      'mkdir -p "${BACKUP_ROOT}"'
    );
  }

  if (state.safety.preserveId7Recovery && firmware.supportsId7Recovery) {
    lines.push(
      '',
      '# Giu lai ID7 Recovery de bao ve quyen cai tweak qua USB',
      'if [ "${DRY_RUN}" = "0" ] && [ -f "${MYDIR}/tools/run_id7_check.sh" ]; then',
      '  sh "${MYDIR}/tools/run_id7_check.sh"',
      'fi'
    );
  }

  lines.push('');
  if (enabledTweaks.length === 0) {
    lines.push('echo "[AIO] Khong co tweak chuc nang nao duoc kich hoat."');
  } else {
    for (const tweak of enabledTweaks) {
      const sel = state.tweaks[tweak.id];
      lines.push(`# === [${tweak.code}] ${tweak.englishName} (${sel.mode}) ===`);
      lines.push(`show_dialog "${escapeSh(tweak.name)}..."`);
      for (const file of tweak.targetFiles) {
        if (state.safety.backupJciBeforePatch) {
          lines.push(`backup_file "${file}"`);
        }
      }
      const paramEntries = Object.entries(sel.params)
        .map(([k, v]) => `${k}=${escapeSh(v)}`)
        .join(' ');
      lines.push(`echo "[APPLY] ${tweak.rustFeatureKey} mode=${sel.mode} ${paramEntries}"`);
      if (tweak.id === 'speedometer') {
        const unit = String(sel.params.unit ?? 'kmh');
        const layout = String(sel.params.layout ?? 'bar');
        lines.push(
          `if [ "\${DRY_RUN}" = "0" ] && [ -d "\${MYDIR}/apps/_speedometer" ]; then`,
          `  cp -r "\${MYDIR}/apps/_speedometer" /jci/gui/apps/`,
          `  echo "SPEEDO_UNIT=${unit};SPEEDO_LAYOUT=${layout}" > /jci/gui/apps/_speedometer/js/config.env`,
          `fi`
        );
      } else if (tweak.id === 'no_more_disclaimer') {
        const delayMs = Number(sel.params.delayMs ?? 500);
        lines.push(
          `# Patch disclaimer timeout -> ${delayMs}ms`,
          `if [ "\${DRY_RUN}" = "0" ] && [ -f /jci/gui/apps/system/js/systemApp.js ]; then`,
          `  sed -i "s/disclaimerTime[[:space:]]*:[[:space:]]*[0-9]*/disclaimerTime : ${delayMs}/g" /jci/gui/apps/system/js/systemApp.js`,
          `fi`
        );
      } else if (tweak.id === 'touchscreen_while_moving') {
        lines.push(
          `# Apply speed restriction override (keepMedia=${String(sel.params.keepMediaControls ?? true)})`,
          `if [ "\${DRY_RUN}" = "0" ] && [ -f /jci/gui/common/js/Common.js ]; then`,
          `  sed -i 's/this._isSpeedRestricted = true;/this._isSpeedRestricted = false;/g' /jci/gui/common/js/Common.js`,
          `fi`
        );
      } else if (tweak.id === 'ssh_bringback') {
        const port = Number(sel.params.port ?? 22);
        const keyOnly = Boolean(sel.params.keyOnly ?? true);
        lines.push(
          `# SSH bringback on port ${port} (PasswordAuth=${keyOnly ? 'no' : 'yes'})`,
          `echo "Port ${port} / PasswordAuthentication ${keyOnly ? 'no' : 'yes'}" > /tmp/aio_ssh_intent.txt`
        );
      } else if (tweak.id === 'android_auto') {
        const mode = String(sel.params.connectionMode ?? 'usb');
        const gps = Boolean(sel.params.enableGps ?? true);
        const autoLaunch = Boolean(sel.params.autoLaunch ?? true);
        lines.push(
          `# Android Auto (Headunit ARMv7) payload deployment`,
          `if [ "\${DRY_RUN}" = "0" ]; then`,
          `  if [ -f "\${MYDIR}/content/headunit/headunit" ]; then`,
          `    mkdir -p /tmp/mnt/data_persist/dev/bin`,
          `    cp -f "\${MYDIR}/content/headunit/headunit" /tmp/mnt/data_persist/dev/bin/headunit`,
          `    chmod 755 /tmp/mnt/data_persist/dev/bin/headunit`,
          `    echo "AA_MODE=${mode};AA_GPS=${gps};AA_AUTOLAUNCH=${autoLaunch}" > /tmp/mnt/data_persist/dev/bin/headunit.env`,
          `    echo "[OK] Da cai dat binary headunit ARMv7 vao /tmp/mnt/data_persist/dev/bin/headunit"`,
          `  else`,
          `    echo "[WARN] Khong tim thay content/headunit/headunit tren USB. Bo qua buoc sao chep binary."`,
          `  fi`,
          `fi`
        );
      } else {
        lines.push(
          `# [Template hook] Dat payload JS/CSS da duoc kiem tra cho ${tweak.rustFeatureKey} vao day`
        );
      }
      lines.push('');
    }
  }

  if (state.theme.enabled) {
    lines.push(
      `# === Theme & Wallpaper (${scheme.name}) ===`,
      `show_dialog "Ap dung giao dien ${scheme.name}..."`,
      `if [ "\${DRY_RUN}" = "0" ]; then`,
      `  if [ -f "\${MYDIR}/config/theme.css" ]; then`,
      `    mkdir -p /jci/gui/common/css/custom`,
      `    cp "\${MYDIR}/config/theme.css" /jci/gui/common/css/custom/aio-theme.css`,
      `  fi`,
      `  if [ -f "\${MYDIR}/content/background.png" ]; then`,
      `    backup_file "/jci/gui/common/images/background.png"`,
      `    cp "\${MYDIR}/content/background.png" /jci/gui/common/images/background.png`,
      `  fi`,
      `fi`,
      ''
    );
  }

  lines.push('show_dialog "Hoan tat ap dung tweaks!"', 'exit 0', '');
  return lines.join('\n');
}

function buildUninstallSh(state: AioState): string {
  const enabledTweaks = getEnabledTweaks(state);
  const lines = [
    '#!/bin/sh',
    '# MZD-AIO Rust Studio — Rollback & Uninstall Script (uninstall.sh)',
    'set -u',
    'MYDIR="$(dirname "$(readlink -f "$0")")"',
    'LATEST_BACKUP="$(ls -1dt "${MYDIR}/backups"/* 2>/dev/null | head -n 1)"',
    '',
    'if [ -z "${LATEST_BACKUP}" ]; then',
    '  echo "[ROLLBACK] Khong tim thay thu muc sao luu tren USB."',
    '  exit 1',
    'fi',
    '',
    'echo "[ROLLBACK] Dang khoi phuc tu: ${LATEST_BACKUP}"',
  ];

  for (const tweak of enabledTweaks) {
    for (const file of tweak.targetFiles) {
      if (!file.endsWith('/')) {
        lines.push(
          `if [ -f "\${LATEST_BACKUP}${file}" ]; then cp -p "\${LATEST_BACKUP}${file}" "${file}"; fi`
        );
      }
    }
  }

  lines.push(
    'if [ -f "${LATEST_BACKUP}/jci/gui/common/images/background.png" ]; then',
    '  cp -p "${LATEST_BACKUP}/jci/gui/common/images/background.png" /jci/gui/common/images/background.png',
    'fi',
    'sync',
    'echo "[ROLLBACK] Da khoi phuc tep goc. Hay khoi dong lai CMU."',
    'exit 0',
    ''
  );
  return lines.join('\n');
}

function buildCargoToml(crateName: string): string {
  const libName = crateName.replace(/-/g, '_') + '_lib';
  return `[package]
name = "${crateName}"
version = "0.1.0"
edition = "2021"
description = "Mazda Connect All-in-One Tweaks rewritten in Rust + Tauri v2"

[lib]
name = "${libName}"
crate-type = ["lib", "cdylib", "staticlib"]

[build-dependencies]
tauri-build = { version = "2", features = [] }

[dependencies]
tauri = { version = "2", features = [] }
tauri-plugin-dialog = "2"
tauri-plugin-fs = "2"
serde = { version = "1.0", features = ["derive"] }
serde_json = "1.0"
sha2 = "0.10"
hex = "0.4"
zip = { version = "2.2", default-features = false, features = ["deflate"] }
thiserror = "1.0"
`;
}

function buildTauriConfJson(crateName: string): string {
  return JSON.stringify(
    {
      $schema: '../gen/schemas/desktop-schema.json',
      productName: 'MZD-AIO Rust',
      version: '0.1.0',
      identifier: `dev.mzd.${crateName.replace(/[^a-z0-9]/g, '') || 'aiorust'}`,
      build: {
        beforeDevCommand: 'npm run dev',
        beforeBuildCommand: 'npm run build',
        devUrl: 'http://localhost:5173',
        frontendDist: '../dist',
      },
      app: {
        windows: [
          {
            title: 'MZD-AIO Rust Studio',
            width: 1280,
            height: 820,
            minWidth: 960,
            minHeight: 640,
            resizable: true,
          },
        ],
        security: {
          csp: "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'",
          capabilities: ['capabilities/default.json'],
        },
      },
      bundle: {
        active: true,
        targets: 'all',
      },
    },
    null,
    2
  );
}

function buildCapabilitiesJson(): string {
  return JSON.stringify(
    {
      $schema: '../gen/schemas/desktop-schema.json',
      identifier: 'default',
      description: 'Default permissions for MZD-AIO Rust Studio commands',
      windows: ['main'],
      permissions: [
        'core:default',
        'dialog:allow-open',
        'dialog:allow-save',
        'app:allow-list_firmwares',
        'app:allow-validate_profile_cmd',
        'app:allow-preview_scripts',
        'app:allow-export_usb_bundle',
      ],
    },
    null,
    2
  );
}

function buildMainRs(crateName: string): string {
  const libName = crateName.replace(/-/g, '_') + '_lib';
  return `// Prevents additional console window on Windows in release builds
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    ${libName}::run();
}
`;
}

function buildFirmwareDbRs(state: AioState): string {
  return `use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FirmwareProfile {
    pub id: String,
    pub version: String,
    pub numeric_order: u32,
    pub requires_serial: bool,
    pub supports_id7_recovery: bool,
    pub summary: String,
}

pub fn default_target_firmware() -> &'static str {
    "${state.firmwareId}"
}

pub fn supported_firmwares() -> Vec<FirmwareProfile> {
    vec![
        FirmwareProfile {
            id: "55.00.753A".into(),
            version: "55.00.753A".into(),
            numeric_order: 5500753,
            requires_serial: false,
            supports_id7_recovery: false,
            summary: "USB autorun supported directly.".into(),
        },
        FirmwareProfile {
            id: "56.00.513B".into(),
            version: "56.00.513B".into(),
            numeric_order: 5600513,
            requires_serial: false,
            supports_id7_recovery: true,
            summary: "Most stable release for tweaks and ID7 Recovery.".into(),
        },
        FirmwareProfile {
            id: "59.00.443C".into(),
            version: "59.00.443C".into(),
            numeric_order: 5900443,
            requires_serial: false,
            supports_id7_recovery: true,
            summary: "Last build before USB autorun lockdown.".into(),
        },
        FirmwareProfile {
            id: "59.00.502A".into(),
            version: "59.00.502A".into(),
            numeric_order: 5900502,
            requires_serial: true,
            supports_id7_recovery: false,
            summary: "USB autorun blocked; requires prior ID7 or Serial root.".into(),
        },
        FirmwareProfile {
            id: "70.00.100A".into(),
            version: "70.00.100A".into(),
            numeric_order: 7000100,
            requires_serial: true,
            supports_id7_recovery: false,
            summary: "Factory CarPlay/AA build; Serial required.".into(),
        },
    ]
}

pub fn find_firmware(id: &str) -> Option<FirmwareProfile> {
    supported_firmwares().into_iter().find(|fw| fw.id == id)
}
`;
}

function buildTweakRegistryRs(state: AioState): string {
  const enabledTweaks = getEnabledTweaks(state);
  const scheme =
    COLOR_SCHEMES.find((c) => c.id === state.theme.schemeId) ?? COLOR_SCHEMES[0];
  const wallpaper =
    WALLPAPER_PRESETS.find((w) => w.id === state.theme.wallpaperPresetId) ??
    WALLPAPER_PRESETS[0];

  const enabledItems = enabledTweaks
    .map((t) => {
      const sel = state.tweaks[t.id];
      const variant = t.rustFeatureKey
        .split('_')
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join('');
      const paramsJson = JSON.stringify(sel.params).replace(/"/g, '\\"');
      return `        SelectedTweak {
            id: TweakId::${variant},
            mode: "${sel.mode}".into(),
            params_json: "${paramsJson}".into(),
        },`;
    })
    .join('\n');

  const enumVariants = TWEAK_CATALOG.map((t) => {
    const variant = t.rustFeatureKey
      .split('_')
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join('');
    return `    ${variant},`;
  }).join('\n');

  return `use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum TweakId {
${enumVariants}
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SelectedTweak {
    pub id: TweakId,
    pub mode: String,
    pub params_json: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ThemeOptions {
    pub enabled: bool,
    pub scheme_folder: String,
    pub accent_hex: String,
    pub wallpaper_name: String,
    pub hide_blank_album_art: bool,
    pub transparent_statusbar: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BuildProfile {
    pub firmware_id: String,
    pub execution_mode: String,
    pub backup_jci: bool,
    pub min_free_mb: u32,
    pub dry_run: bool,
    pub tweaks: Vec<SelectedTweak>,
    pub theme: ThemeOptions,
}

pub fn active_profile_snapshot() -> BuildProfile {
    BuildProfile {
        firmware_id: "${state.firmwareId}".into(),
        execution_mode: "${state.executionMode}".into(),
        backup_jci: ${state.safety.backupJciBeforePatch},
        min_free_mb: ${state.safety.verifyFreeSpaceMb},
        dry_run: ${state.safety.includeDryRunMode},
        tweaks: vec![
${enabledItems}
        ],
        theme: ThemeOptions {
            enabled: ${state.theme.enabled},
            scheme_folder: "${scheme.cmuFolder}".into(),
            accent_hex: "${state.theme.customAccentHex}".into(),
            wallpaper_name: "${state.theme.customWallpaperName ?? wallpaper.id}".into(),
            hide_blank_album_art: ${state.theme.hideBlankAlbumArt},
            transparent_statusbar: ${state.theme.transparentStatusbar},
        },
    }
}
`;
}

function buildSafetyRs(): string {
  return `use crate::firmware_db::find_firmware;
use crate::tweak_registry::{BuildProfile, TweakId};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SafetyReport {
    pub ok: bool,
    pub warnings: Vec<String>,
    pub errors: Vec<String>,
}

pub fn validate_profile(profile: &BuildProfile) -> SafetyReport {
    let mut warnings = Vec::new();
    let mut errors = Vec::new();

    match find_firmware(&profile.firmware_id) {
        Some(fw) if fw.requires_serial => {
            errors.push(format!(
                "Firmware {} blocks USB autorun.sh; ID7 Recovery or Serial root is required.",
                fw.version
            ));
        }
        Some(fw) if fw.numeric_order == 5900443 => {
            warnings.push(
                "59.00.443C is the final firmware allowing direct USB autorun. Keep ID7 Recovery enabled."
                    .into(),
            );
        }
        None => {
            warnings.push(format!("Unknown firmware profile: {}", profile.firmware_id));
        }
        _ => {}
    }

    let has_full_speedo = profile.tweaks.iter().any(|t| t.id == TweakId::Speedometer);
    let has_lite_speedo = profile.tweaks.iter().any(|t| t.id == TweakId::SpeedometerLite);
    if has_full_speedo && has_lite_speedo {
        errors.push("Conflict: Speedometer and Speedometer Lite cannot be installed together.".into());
    }

    let has_order = profile.tweaks.iter().any(|t| t.id == TweakId::OrderOfAudioSources);
    let has_hide_radio = profile.tweaks.iter().any(|t| t.id == TweakId::DisableAmFmTabs);
    if has_order && has_hide_radio {
        errors.push("Conflict: Audio Source Order conflicts with Hide Unused Radio Sources.".into());
    }

    let has_android_auto = profile.tweaks.iter().any(|t| t.id == TweakId::AndroidAuto);
    if has_android_auto && profile.firmware_id.starts_with("70.") {
        errors.push(
            "Conflict: Unofficial Android Auto headunit conflicts with factory v70 CarPlay/AA.".into(),
        );
    }

    if !profile.backup_jci && profile.execution_mode == "install" {
        warnings.push("Backup of /jci is disabled. Enable it for safe rollback.".into());
    }

    if profile.min_free_mb < 32 {
        warnings.push("Minimum free space threshold is below 32 MB.".into());
    }

    SafetyReport {
        ok: errors.is_empty(),
        warnings,
        errors,
    }
}

/// Verifies ELF32 little/big-endian ARM (e_machine == 0x28) header before bundling headunit.
pub fn verify_elf32_armv7(bytes: &[u8]) -> bool {
    if bytes.len() < 20 || &bytes[0..4] != b"\\x7fELF" {
        return false;
    }
    let ei_class = bytes[4];
    let little_endian = bytes[5] == 1;
    let e_machine = if little_endian {
        u16::from_le_bytes([bytes[18], bytes[19]])
    } else {
        u16::from_be_bytes([bytes[18], bytes[19]])
    };
    ei_class == 1 && e_machine == 0x28
}

pub fn sha256_hex(bytes: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(bytes);
    hex::encode(hasher.finalize())
}
`;
}

function buildScriptBuilderRs(): string {
  return `use crate::tweak_registry::BuildProfile;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GeneratedScripts {
    pub autorun_sh: String,
    pub tweaks_sh: String,
    pub config_json: String,
}

pub fn build_scripts(profile: &BuildProfile) -> GeneratedScripts {
    let dry_run = if profile.dry_run { "1" } else { "0" };

    let autorun_sh = format!(
        "#!/bin/sh\\nset -u\\nMYDIR=\\"$(dirname \\"$(readlink -f \\"$0\\")\\")\\"\\nDRY_RUN={}\\nMIN_FREE_MB={}\\nsh \\"$MYDIR/tweaks.sh\\"\\n",
        dry_run, profile.min_free_mb
    );

    let mut tweaks_body = String::from("#!/bin/sh\\nset -u\\n");
    for tweak in &profile.tweaks {
        tweaks_body.push_str(&format!(
            "echo \\"[APPLY] {:?} mode={} params={}\\"\\n",
            tweak.id, tweak.mode, tweak.params_json
        ));
    }

    let config_json = serde_json::to_string_pretty(profile).unwrap_or_else(|_| "{}".into());

    GeneratedScripts {
        autorun_sh,
        tweaks_sh: tweaks_body,
        config_json,
    }
}
`;
}

function buildZipPackagerRs(): string {
  return `use crate::safety::sha256_hex;
use crate::script_builder::build_scripts;
use crate::tweak_registry::BuildProfile;
use std::fs::File;
use std::io::Write;
use std::path::Path;
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipWriter};

pub fn write_usb_zip(profile: &BuildProfile, output_path: &Path) -> Result<String, String> {
    let scripts = build_scripts(profile);
    let file = File::create(output_path).map_err(|e| e.to_string())?;
    let mut zip = ZipWriter::new(file);
    let options = SimpleFileOptions::default().compression_method(CompressionMethod::Deflated);

    let entries = [
        ("autorun.sh", scripts.autorun_sh.as_bytes()),
        ("tweaks.sh", scripts.tweaks_sh.as_bytes()),
        ("config/mzd-aio-config.json", scripts.config_json.as_bytes()),
    ];

    let mut manifest = String::new();
    for (name, bytes) in entries {
        zip.start_file(name, options).map_err(|e| e.to_string())?;
        zip.write_all(bytes).map_err(|e| e.to_string())?;
        manifest.push_str(&format!("{}  {}\\n", sha256_hex(bytes), name));
    }

    zip.start_file("checksums.sha256", options)
        .map_err(|e| e.to_string())?;
    zip.write_all(manifest.as_bytes())
        .map_err(|e| e.to_string())?;

    zip.finish().map_err(|e| e.to_string())?;
    Ok(output_path.display().to_string())
}
`;
}

function buildLibRs(): string {
  return `pub mod firmware_db;
pub mod safety;
pub mod script_builder;
pub mod tweak_registry;
pub mod zip_packager;

use firmware_db::{supported_firmwares, FirmwareProfile};
use safety::{validate_profile, SafetyReport};
use script_builder::{build_scripts, GeneratedScripts};
use std::path::PathBuf;
use tweak_registry::BuildProfile;

#[tauri::command]
fn list_firmwares() -> Vec<FirmwareProfile> {
    supported_firmwares()
}

#[tauri::command]
fn validate_profile_cmd(profile: BuildProfile) -> SafetyReport {
    validate_profile(&profile)
}

#[tauri::command]
fn preview_scripts(profile: BuildProfile) -> GeneratedScripts {
    build_scripts(&profile)
}

#[tauri::command]
fn export_usb_bundle(profile: BuildProfile, destination: String) -> Result<String, String> {
    let report = validate_profile(&profile);
    if !report.ok {
        return Err(report.errors.join(" | "));
    }
    zip_packager::write_usb_zip(&profile, &PathBuf::from(destination))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            list_firmwares,
            validate_profile_cmd,
            preview_scripts,
            export_usb_bundle
        ])
        .run(tauri::generate_context!())
        .expect("error while running MZD-AIO Rust Studio");
}
`;
}

function buildTauriBridgeTs(): string {
  return `import { invoke } from '@tauri-apps/api/core';

export interface TauriSafetyReport {
  ok: boolean;
  warnings: string[];
  errors: string[];
}

export interface TauriGeneratedScripts {
  autorun_sh: string;
  tweaks_sh: string;
  config_json: string;
}

export async function listFirmwaresFromRust() {
  return invoke('list_firmwares');
}

export async function validateProfileInRust(profile: unknown): Promise<TauriSafetyReport> {
  return invoke<TauriSafetyReport>('validate_profile_cmd', { profile });
}

export async function previewScriptsFromRust(profile: unknown): Promise<TauriGeneratedScripts> {
  return invoke<TauriGeneratedScripts>('preview_scripts', { profile });
}

export async function exportUsbBundleInRust(profile: unknown, destination: string): Promise<string> {
  return invoke<string>('export_usb_bundle', { profile, destination });
}
`;
}

function buildReadmeMd(state: AioState, crateName: string): string {
  const firmware = getActiveFirmware(state);
  const enabledTweaks = getEnabledTweaks(state);
  const tweakListMd =
    enabledTweaks.length > 0
      ? enabledTweaks
          .map(
            (t) =>
              `- \`${t.code}\` **${t.name}** (*${t.englishName}*) — chế độ \`${
                state.tweaks[t.id].mode
              }\``
          )
          .join('\n')
      : '- *(Chưa bật tweak chức năng nào)*';

  return `# ${crateName} — MZD-AIO (Rust + Tauri v2)

Dự án **Rust + Tauri v2** được sinh trực tiếp từ **MZD-AIO Rust Studio**, thiết kế lại công cụ cấu hình tweak Mazda Connect (CMU) từ Electron sang kiến trúc desktop gọn nhẹ và an toàn kiểu dữ liệu.

## Thông tin cấu hình xuất ra

- **Firmware mục tiêu:** \`${firmware.version}\` (${firmware.region})
- **Trạng thái USB autorun:** ${
    firmware.requiresSerial
      ? '**Đã khóa (>= 59.00.502)** — yêu cầu ID7 Recovery cài sẵn hoặc Serial root'
      : 'Hỗ trợ trực tiếp qua USB FAT32'
  }
- **Chế độ thực thi mặc định:** \`${state.executionMode}\`
- **Sao lưu \`/jci\` trước khi vá:** \`${state.safety.backupJciBeforePatch ? 'Bật' : 'Tắt'}\`
- **Kiểm tra dung lượng trống tối thiểu:** \`${state.safety.verifyFreeSpaceMb} MB\`
- **Kiểm tra SHA-256:** \`${state.safety.requireChecksumVerification ? 'Bật' : 'Tắt'}\`
- **Chế độ mô phỏng (\`DRY_RUN\`):** \`${state.safety.includeDryRunMode ? 'Bật' : 'Tắt'}\`
- **Nhãn ổ USB FAT32:** \`${state.safety.usbVolumeLabel}\`

## Danh sách tweaks đang kích hoạt (${enabledTweaks.length})

${tweakListMd}

## Kiến trúc thư mục

\`\`\`text
${crateName}/
  src/
    tauriBridge.ts            # Tầng gọi invoke() từ frontend sang Rust (@tauri-apps/api/core)
  src-tauri/
    Cargo.toml                # tauri v2, serde, sha2, hex, zip, thiserror
    tauri.conf.json           # Cấu hình cửa sổ, CSP và build pipeline
    capabilities/default.json # Phân quyền IPC tường minh theo Tauri v2
    src/
      main.rs                 # Entrypoint desktop binary
      lib.rs                  # Đăng ký các #[tauri::command]
      firmware_db.rs          # Bảng dữ liệu firmware CMU và cờ khóa USB
      tweak_registry.rs       # Enum typed TweakId và snapshot cấu hình hiện tại
      safety.rs               # Kiểm tra xung đột, verify_elf32_armv7() và sha256_hex()
      script_builder.rs       # Bộ sinh autorun.sh / tweaks.sh chuẩn BusyBox
      zip_packager.rs         # Đóng gói USB ZIP thật kèm checksums.sha256
  templates/usb/              # Kịch bản USB mẫu đi kèm (autorun.sh, tweaks.sh, config/)
\`\`\`

## Các Tauri v2 commands đã đăng ký

- \`list_firmwares()\` — Trả về danh sách firmware CMU hỗ trợ và cờ \`requires_serial\`.
- \`validate_profile_cmd(profile)\` — Kiểm tra xung đột tweak, ngưỡng dung lượng trống và cảnh báo v70.
- \`preview_scripts(profile)\` — Sinh nội dung \`autorun.sh\`, \`tweaks.sh\`, và \`config.json\`.
- \`export_usb_bundle(profile, destination)\` — Đóng gói tệp \`.zip\` kèm \`checksums.sha256\`.

## Yêu cầu môi trường build cục bộ

- **Rust toolchain:** \`rustup\`, \`cargo >= 1.77\`
- **Node.js:** \`>= 20\` và \`npm\`
- **Tauri CLI v2:** \`npm i -D @tauri-apps/cli\` hoặc \`cargo install tauri-cli --version "^2"\`
- Thư viện hệ thống webview theo nền tảng (Linux: \`libwebkit2gtk-4.1-dev\`, \`libssl-dev\`, \`libayatana-appindicator3-dev\`, \`librsvg2-dev\`; Windows: C++ Build Tools & WebView2).

## Chạy thử và đóng gói desktop

\`\`\`bash
npm install
npx tauri dev       # Chạy thử chế độ phát triển
npx tauri build     # Đóng gói bản cài đặt phát hành
\`\`\`

## Lưu ý về Android Auto (\`headunit\` ARMv7)

- Công cụ **không** đóng gói sẵn tệp thực thi của bên thứ ba.
- Nếu sử dụng Android Auto không chính thức trên firmware \`< 70.00\`, hãy dùng tệp \`headunit\` ARMv7 gốc và xác minh bằng hàm \`safety::verify_elf32_armv7(&bytes)\` trước khi đưa vào \`content/headunit/headunit\`.
- Không cài chồng gói không chính thức lên firmware \`70.00.100+\` đã có CarPlay / Android Auto chính hãng.

## An toàn & Khôi phục

- Luôn định dạng USB về **FAT32** (2 GB – 32 GB) và kiểm tra \`sha256sum -c checksums.sha256\`.
- Giữ nguyên thư mục \`backups/\` trên USB sau mỗi lần chạy để có thể hoàn tác bằng \`uninstall.sh\`.
- Không rút USB khi màn hình CMU đang hiển thị thông báo cập nhật.
- Nếu màn hình treo logo, giữ tổ hợp nút **Mute + Nav + Back** trong 10 giây để ép khởi động lại CMU.
- Bản build này cung cấp khung kiến trúc Rust và script mẫu POSIX sh; hãy rà soát kỹ payload JCI trước khi flash trên xe thực tế.
`;
}

function buildUsbReadme(state: AioState): string {
  const firmware = getActiveFirmware(state);
  return `MZD-AIO RUST STUDIO — HUONG DAN USB (${state.safety.usbVolumeLabel})
=================================================================
Firmware muc tieu : ${firmware.version} (${firmware.region})
Che do            : ${state.executionMode}
Dry-Run           : ${state.safety.includeDryRunMode ? 'CO (Chi mo phong)' : 'KHONG (Ghi truc tiep)'}

1. Dinh dang USB Flash Drive (2GB - 32GB) theo chuan FAT32, dat nhan "${state.safety.usbVolumeLabel}".
2. Giai nen toan bo noi dung goi ZIP nay vao thu muc goc cua USB.
3. Kiem tra checksum bang lenh: sha256sum -c checksums.sha256
4. ${firmware.requiresSerial ? 'CANH BAO: Firmware nay da khoa autorun USB. Can ID7 Recovery hoac Serial root.' : 'Cam USB vao cong tren xe (rut bo moi thiet bi USB khac) va bat khoa dien ACC.'}
5. Cho thong bao hoan tat tren man hinh CMU truoc khi rut USB.
`;
}

export function generateAllFiles(state: AioState): GeneratedFile[] {
  const crateName = sanitizeCrateName(state.projectName);
  const configJson = JSON.stringify(
    {
      generator: 'MZD-AIO Rust Studio',
      firmware: state.firmwareId,
      executionMode: state.executionMode,
      theme: {
        enabled: state.theme.enabled,
        schemeId: state.theme.schemeId,
        customAccentHex: state.theme.customAccentHex,
        hideBlankAlbumArt: state.theme.hideBlankAlbumArt,
        transparentStatusbar: state.theme.transparentStatusbar,
        wallpaperPresetId: state.theme.wallpaperPresetId,
      },
      safety: state.safety,
      enabledTweaks: getEnabledTweaks(state).map((t) => ({
        id: t.id,
        code: t.code,
        mode: state.tweaks[t.id].mode,
        params: state.tweaks[t.id].params,
      })),
    },
    null,
    2
  );

  const files: GeneratedFile[] = [
    // Tauri v2 / Rust project files
    {
      path: 'src-tauri/Cargo.toml',
      language: 'toml',
      group: 'tauri',
      description: 'Khai báo dependencies Rust: Tauri v2, serde, sha2, zip, thiserror.',
      content: buildCargoToml(crateName),
    },
    {
      path: 'src-tauri/tauri.conf.json',
      language: 'json',
      group: 'tauri',
      description: 'Cấu hình cửa sổ, bảo mật CSP và build pipeline Tauri v2.',
      content: buildTauriConfJson(crateName),
    },
    {
      path: 'src-tauri/capabilities/default.json',
      language: 'json',
      group: 'tauri',
      description: 'Cấp quyền tường minh cho các Rust command trong Tauri v2.',
      content: buildCapabilitiesJson(),
    },
    {
      path: 'src-tauri/src/main.rs',
      language: 'rust',
      group: 'tauri',
      description: 'Điểm khởi chạy binary desktop gọi lib crate.',
      content: buildMainRs(crateName),
    },
    {
      path: 'src-tauri/src/lib.rs',
      language: 'rust',
      group: 'tauri',
      description: 'Đăng ký các #[tauri::command] IPC bridge kết nối với UI.',
      content: buildLibRs(),
    },
    {
      path: 'src-tauri/src/firmware_db.rs',
      language: 'rust',
      group: 'tauri',
      description: 'Bảng dữ liệu firmware CMU và cờ khóa USB autorun.',
      content: buildFirmwareDbRs(state),
    },
    {
      path: 'src-tauri/src/tweak_registry.rs',
      language: 'rust',
      group: 'tauri',
      description: 'Enum typed TweakId và snapshot cấu hình sinh từ giao diện.',
      content: buildTweakRegistryRs(state),
    },
    {
      path: 'src-tauri/src/safety.rs',
      language: 'rust',
      group: 'tauri',
      description: 'Kiểm tra xung đột tweak, an toàn firmware và hàm băm SHA-256.',
      content: buildSafetyRs(),
    },
    {
      path: 'src-tauri/src/script_builder.rs',
      language: 'rust',
      group: 'tauri',
      description: 'Bộ sinh autorun.sh và tweaks.sh chuẩn BusyBox từ struct Rust.',
      content: buildScriptBuilderRs(),
    },
    {
      path: 'src-tauri/src/zip_packager.rs',
      language: 'rust',
      group: 'tauri',
      description: 'Đóng gói USB ZIP thật kèm checksums.sha256 bằng crate zip.',
      content: buildZipPackagerRs(),
    },
    {
      path: 'src/tauriBridge.ts',
      language: 'typescript',
      group: 'tauri',
      description: 'Tầng gọi invoke() từ frontend React sang Rust backend.',
      content: buildTauriBridgeTs(),
    },
    {
      path: 'README.md',
      language: 'markdown',
      group: 'tauri',
      description: 'Hướng dẫn biên dịch cargo tauri build trên máy cá nhân.',
      content: buildReadmeMd(state, crateName),
    },
    // USB Package files
    {
      path: 'autorun.sh',
      language: 'bash',
      group: 'usb',
      description: 'Script khởi chạy tại thư mục gốc USB FAT32.',
      content: buildAutorunSh(state),
    },
    {
      path: 'tweaks.sh',
      language: 'bash',
      group: 'usb',
      description: 'Script thực thi tuần tự các tweak và giao diện đã chọn.',
      content: buildTweaksSh(state),
    },
    {
      path: 'config/mzd-aio-config.json',
      language: 'json',
      group: 'usb',
      description: 'Tệp cấu hình JSON dùng để lưu vết hoặc nạp lại.',
      content: configJson,
    },
    {
      path: 'config/theme.css',
      language: 'text',
      group: 'usb',
      description: 'CSS tùy chỉnh bảng màu, thanh trạng thái và album art CMU.',
      content: buildThemeCss(state),
    },
    {
      path: 'README_USB.txt',
      language: 'text',
      group: 'usb',
      description: 'Hướng dẫn kiểm tra SHA-256 và chép lên USB FAT32.',
      content: buildUsbReadme(state),
    },
  ];

  if (state.safety.generateUninstallScript) {
    files.splice(14, 0, {
      path: 'uninstall.sh',
      language: 'bash',
      group: 'usb',
      description: 'Kịch bản hoàn tác từ bản sao lưu /jci mới nhất trên USB.',
      content: buildUninstallSh(state),
    });
  }

  return files;
}
