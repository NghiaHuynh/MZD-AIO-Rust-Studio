export type NavSection =
  | 'workflow'
  | 'firmware'
  | 'tweaks'
  | 'appearance'
  | 'safety'
  | 'code';

export type FirmwareRegion = 'EU' | 'NA' | 'JP' | 'ADR' | 'GLOBAL';

export type UsbInstallStatus = 'supported' | 'caution' | 'locked';

export type RiskLevel = 'low' | 'medium' | 'high';

export type TweakCategory = 'safety' | 'media' | 'speedometer' | 'system';

export type TweakMode = 'install' | 'uninstall';

export type ExecutionMode = 'install' | 'uninstall' | 'backup-only';

export interface FirmwareProfile {
  id: string;
  version: string;
  numericOrder: number;
  region: FirmwareRegion;
  releaseYear: string;
  usbStatus: UsbInstallStatus;
  requiresSerial: boolean;
  supportsId7Recovery: boolean;
  summary: string;
  guidance: string;
  jciPath: string;
}

export interface TweakOption {
  value: string;
  label: string;
}

export type TweakParam =
  | {
      key: string;
      label: string;
      type: 'select';
      defaultValue: string;
      options: TweakOption[];
      helper?: string;
    }
  | {
      key: string;
      label: string;
      type: 'number';
      defaultValue: number;
      min: number;
      max: number;
      step: number;
      unit: string;
      helper?: string;
    }
  | {
      key: string;
      label: string;
      type: 'boolean';
      defaultValue: boolean;
      helper?: string;
    };

export interface TweakDefinition {
  id: string;
  code: string;
  name: string;
  englishName: string;
  category: TweakCategory;
  risk: RiskLevel;
  description: string;
  targetFiles: string[];
  minFirmwareOrder: number;
  maxFirmwareOrder?: number;
  conflictsWith: string[];
  recommendedWith?: string[];
  params: TweakParam[];
  rustFeatureKey: string;
  defaultEnabled?: boolean;
}

export interface ColorSchemePreset {
  id: string;
  name: string;
  description: string;
  primaryHex: string;
  accentHex: string;
  surfaceHex: string;
  textHex: string;
  cmuFolder: string;
}

export interface WallpaperPreset {
  id: string;
  name: string;
  subtitle: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  glowHex: string;
  gridAlpha: number;
}

export interface ThemeConfig {
  enabled: boolean;
  schemeId: string;
  customAccentHex: string;
  hideBlankAlbumArt: boolean;
  transparentStatusbar: boolean;
  rotateWallpapers: boolean;
  rotateIntervalSec: number;
  wallpaperPresetId: string;
  customWallpaperDataUrl: string | null;
  customWallpaperName: string | null;
}

export interface SafetyConfig {
  backupJciBeforePatch: boolean;
  generateUninstallScript: boolean;
  verifyFreeSpaceMb: number;
  includeDryRunMode: boolean;
  requireChecksumVerification: boolean;
  enableLoggingToUsb: boolean;
  preserveId7Recovery: boolean;
  usbVolumeLabel: string;
}

export interface TweakSelectionState {
  enabled: boolean;
  mode: TweakMode;
  params: Record<string, string | number | boolean>;
}

export interface AioState {
  projectName: string;
  firmwareId: string;
  executionMode: ExecutionMode;
  tweaks: Record<string, TweakSelectionState>;
  theme: ThemeConfig;
  safety: SafetyConfig;
}

export interface SavedPreset {
  id: string;
  name: string;
  savedAt: string;
  firmwareId: string;
  enabledCount: number;
  state: AioState;
}

export interface ConflictIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  title: string;
  detail: string;
  relatedIds: string[];
}

export interface GeneratedFile {
  path: string;
  language: 'rust' | 'toml' | 'json' | 'bash' | 'markdown' | 'typescript' | 'text';
  group: 'tauri' | 'usb';
  description: string;
  content: string;
}

export interface AttachedBinaryMeta {
  name: string;
  sizeBytes: number;
  sha256: string;
  isElf: boolean;
  isArm32: boolean;
  architectureLabel: string;
}

